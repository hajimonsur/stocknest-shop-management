import React, { useEffect, useState } from "react";
import { Modal, Field, Button } from "./UI";
import { today, money, uid } from "../utils/appData";
import { getDraft, saveDraft, deleteDraft } from "../lib/draftStorage";

function AppModal({
  modal,
  products,
  onClose,
  onSaveProduct,
  onSaveSale,
  onSavePurchase,
  onSaveDebtPayment,
  onSaveDebt,
  onSaveExpense,
  onSaveAdjustment,
  onAddTeam,
  onNotice,
  onUpdate,
  data,
  ownerId,
  businessId,
}) {
  const [form, setForm] = useState(() => {
    const p = modal.record;
    if (modal.type === "product" && p)
      return {
        name: p.name,
        sku: p.sku,
        category: p.category,
        unit: p.unit,
        stock: p.stock,
        reorderLevel: p.reorderLevel,
        costPrice: p.costPrice,
        sellingPrice: p.sellingPrice,
        supplier: p.supplier || "",
        expiry: "",
      };
    if (modal.type === "adjustment" && p)
      return {
        productId: p.id,
        kind: "add",
        qty: 1,
        expiry: "",
        reason: "Stock correction",
      };
    return {
      date: today(),
      productId: products[0]?.id || "",
      qty: 1,
      unitPrice: products[0]?.sellingPrice || 0,
      costPrice: products[0]?.costPrice || 0,
      customer: "Walk-in customer",
      phone: "",
      payment: "Cash",
      paid: 0,
      dueDate: "",
      reference: "",
      supplier: "",
      expiry: "",
      purchaseLines: [{ productId: products[0]?.id || "", quantity: "1", unitCost: products[0]?.costPrice || "0", expiryDate: "", batchNumber: "" }],
      notes: "",
      category: "Transport",
      amount: "",
      note: "",
      name: "",
      email: "",
      role: "Staff",
      kind: "add",
      reason: "Stock adjustment",
      description: "",
      lowStock: 10,
    };
  });
  const [draftReady, setDraftReady] = useState(false);
  const [draftStatus, setDraftStatus] = useState("loading");
  const draftScope = `modal:${modal.type}`;
  const draftRecordId = modal.record?.id || "new";

  // Restore before autosave is enabled, so an empty initial form cannot
  // overwrite an existing draft during the first render.
  useEffect(() => {
    let active = true;
    setDraftReady(false);
    setDraftStatus("loading");

    if (!ownerId || !businessId) {
      setDraftReady(true);
      setDraftStatus("unavailable");
      return () => {
        active = false;
      };
    }

    getDraft({
      ownerId,
      businessId,
      scope: draftScope,
      recordId: draftRecordId,
    })
      .then((draft) => {
        if (!active) return;
        if (draft?.data) {
          setForm(draft.data);
          setDraftStatus("restored");
        } else {
          setDraftStatus("saved");
        }
      })
      .catch((error) => {
        if (!active) return;
        console.error("Unable to restore StockNest form draft:", error);
        setDraftStatus("error");
        onNotice?.(
          "Could not load this form's saved draft. Your entries may not be recoverable.",
        );
      })
      .finally(() => {
        if (active) setDraftReady(true);
      });

    return () => {
      active = false;
    };
  }, [ownerId, businessId, draftScope, draftRecordId]);

  useEffect(() => {
    if (!draftReady || !ownerId || !businessId) return;

    const persistDraft = async () => {
      try {
        setDraftStatus("saving");
        await saveDraft({
          ownerId,
          businessId,
          scope: draftScope,
          recordId: draftRecordId,
          data: form,
          metadata: {
            modalType: modal.type,
            recordLabel: modal.record?.name || modal.record?.customer || "",
          },
        });
        setDraftStatus("saved");
      } catch (error) {
        console.error("Unable to autosave StockNest form draft:", error);
        setDraftStatus("error");
        onNotice?.(
          "Draft autosave failed. Keep this window open and check your browser storage.",
        );
      }
    };

    const timeout = window.setTimeout(persistDraft, 600);
    const saveWhenLeaving = () => {
      if (document.visibilityState === "hidden") persistDraft();
    };
    document.addEventListener("visibilitychange", saveWhenLeaving);
    window.addEventListener("pagehide", persistDraft);

    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", saveWhenLeaving);
      window.removeEventListener("pagehide", persistDraft);
    };
  }, [
    form,
    draftReady,
    ownerId,
    businessId,
    draftScope,
    draftRecordId,
    modal.type,
  ]);

  const clearCurrentDraft = async () => {
    if (!ownerId || !businessId) return;
    await deleteDraft({
      ownerId,
      businessId,
      scope: draftScope,
      recordId: draftRecordId,
    });
  };

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const selectedProduct = products.find((p) => p.id === form.productId);
  const todayDate = today();
  const selectedBatches = Array.isArray(selectedProduct?.batches)
    ? selectedProduct.batches
    : [];
  const selectedHasTrackedBatches = selectedBatches.length > 0;
  const selectedSellableStock = selectedHasTrackedBatches
    ? selectedBatches.reduce((sum, batch) => {
        const isExpired = batch.expiry && batch.expiry < todayDate;
        return sum + (!isExpired ? Math.max(0, Number(batch.qty) || 0) : 0);
      }, 0)
    : Number(selectedProduct?.stock) || 0;
  const selectedExpiredStock = selectedHasTrackedBatches
    ? selectedBatches.reduce((sum, batch) => {
        const isExpired = batch.expiry && batch.expiry < todayDate;
        return sum + (isExpired ? Math.max(0, Number(batch.qty) || 0) : 0);
      }, 0)
    : 0;
  const submit = async (e) => {
    e.preventDefault();
    let result;
    switch (modal.type) {
      case "product":
        result = await onSaveProduct({
          ...form,
          stock: Number(form.stock),
          reorderLevel: Number(form.reorderLevel),
          costPrice: Number(form.costPrice),
          sellingPrice: Number(form.sellingPrice),
        });
        break;
      case "sale":
        result = await onSaveSale(form);
        break;
      case "purchase":
        result = await onSavePurchase(form);
        break;
      case "repayment":
        result = await onSaveDebtPayment(form);
        break;
      case "expense":
        result = await onSaveExpense(form);
        break;
      case "adjustment":
        result = await onSaveAdjustment(form);
        break;
      case "debt":
        result = await onSaveDebt(form);
        break;
      case "team":
        result = await onAddTeam(form);
        break;
      default:
        onClose();
        return;
    }

    if (result !== false) {
      try {
        await clearCurrentDraft();
      } catch (error) {
        console.error(
          "The record was submitted but its local draft could not be cleared:",
          error,
        );
        onNotice?.(
          "Record submitted, but the saved local draft could not be cleared. You can discard it manually.",
        );
      }
    }
  };
  const title = {
    product: modal.record ? "Edit product" : "Add a product",
    sale: "Record daily sale",
    purchase: "Record a purchase",
    repayment: "Record debt repayment",
    expense: "Record an expense",
    adjustment: "Adjust inventory",
    debt: "Add customer debt",
    team: "Add team member",
  }[modal.type];
  const subtitle = {
    product: "Add the details used to identify and track this item.",
    sale: "Enter the items sold. Stock will update automatically.",
    purchase: "Record the goods received from your supplier.",
    repayment: `Add a payment against ${modal.record?.customer || "this customer"}’s balance.`,
    expense: "Keep track of the shop’s running costs.",
    adjustment: "Correct the available stock quantity.",
    debt: "Create a customer balance record.",
    team: "Give a team member access to the workspace.",
  }[modal.type];
  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        {modal.type === "product" && (
          <div className="form-grid">
            <Field label="Product name">
              <input
                required
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Paracetamol 500mg or Rice 50kg"
              />
            </Field>
            <Field label="SKU / product code">
              <input
                required
                value={form.sku}
                onChange={(e) => set("sku", e.target.value)}
                placeholder="e.g. MED-001 or RICE-001"
              />
            </Field>
            <Field label="Category">
              <select
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
              >
                {[
                  "Medicines",
                  "Medical Equipment",
                  "Wellness",
                  "Personal Care",
                  "First Aid",
                  "Grains & Cereals",
                  "Rice",
                  "Beans & Legumes",
                  "Tubers & Roots",
                  "Flour & Baking",
                  "Oils & Fats",
                  "Spices & Seasonings",
                  "Fruits & Vegetables",
                  "Meat & Fish",
                  "Dairy & Eggs",
                  "Beverages",
                  "Snacks & Confectionery",
                  "Canned & Packaged Foods",
                  "Other Foodstuffs",
                  "Other",
                ].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Unit">
              <select
                value={form.unit}
                onChange={(e) => set("unit", e.target.value)}
              >
                {[
                  "pcs",
                  "packs",
                  "bottles",
                  "boxes",
                  "cartons",
                  "kits",
                  "units",
                  "tubes",
                  "sachets",
                ].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Opening stock">
              <input
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) => set("stock", e.target.value)}
                disabled={!!modal.record}
              />
            </Field>
            <Field label="Reorder level">
              <input
                type="number"
                min="0"
                required
                value={form.reorderLevel}
                onChange={(e) => set("reorderLevel", e.target.value)}
              />
            </Field>
            <Field label="Cost price (₦)">
              <input
                type="number"
                min="0"
                required
                value={form.costPrice}
                onChange={(e) => set("costPrice", e.target.value)}
              />
            </Field>
            <Field label="Selling price (₦)">
              <input
                type="number"
                min="0"
                required
                value={form.sellingPrice}
                onChange={(e) => set("sellingPrice", e.target.value)}
              />
            </Field>
            <Field label="Supplier" wide>
              <input
                value={form.supplier}
                onChange={(e) => set("supplier", e.target.value)}
                placeholder="Supplier name"
              />
            </Field>
            {!modal.record && (
              <Field label="Expiry date (optional)" wide>
                <input
                  type="date"
                  value={form.expiry}
                  onChange={(e) => set("expiry", e.target.value)}
                />
              </Field>
            )}
          </div>
        )}
        {modal.type === "sale" && (
          <div className="form-grid">
            <Field label="Product" wide>
              <select
                required
                value={form.productId}
                onChange={(e) => {
                  const p = products.find((x) => x.id === e.target.value);
                  setForm((prev) => ({
                    ...prev,
                    productId: e.target.value,
                    unitPrice: p?.sellingPrice || 0,
                  }));
                }}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ·{" "}
                    {(() => {
                      const batches = Array.isArray(p.batches) ? p.batches : [];
                      if (!batches.length) return `${p.stock} available`;
                      const sellable = batches.reduce((sum, batch) => {
                        const expired =
                          batch.expiry && batch.expiry < todayDate;
                        return (
                          sum +
                          (!expired ? Math.max(0, Number(batch.qty) || 0) : 0)
                        );
                      }, 0);
                      return sellable > 0
                        ? `${sellable} available`
                        : "Expired — cannot sell";
                    })()}
                  </option>
                ))}
              </select>
            </Field>
            <div className="field-hint field-wide">
              Available for sale:{" "}
              <b>
                {selectedSellableStock} {selectedProduct?.unit || "units"}
              </b>
              {selectedExpiredStock > 0 && (
                <div
                  role="note"
                  style={{
                    display: "block",
                    marginTop: 8,
                    padding: "10px 12px",
                    borderRadius: 8,
                    background: "#fff4e5",
                    color: "#8a4b08",
                    fontSize: 13,
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Why was this stock excluded?</strong>
                  <br />
                  {selectedExpiredStock} {selectedProduct?.unit || "units"} have
                  passed their expiry date. Expired products are excluded from
                  available stock because they must not be sold.
                </div>
              )}
              {selectedHasTrackedBatches && selectedSellableStock === 0 && (
                <span
                  role="alert"
                  style={{
                    display: "block",
                    color: "#b42318",
                    fontWeight: 700,
                    marginTop: 6,
                  }}
                >
                  This product has expired and cannot be sold.
                </span>
              )}
            </div>
            <Field label="Quantity sold">
              <input
                type="number"
                min="1"
                max={selectedSellableStock || 1}
                required
                value={form.qty}
                onChange={(e) => set("qty", e.target.value)}
              />
            </Field>
            <Field label="Selling price per unit (₦)">
              <input
                type="number"
                min="0"
                required
                value={form.unitPrice}
                onChange={(e) => set("unitPrice", e.target.value)}
              />
            </Field>
            <Field label="Customer name">
              <input
                value={form.customer}
                onChange={(e) => set("customer", e.target.value)}
                placeholder="Walk-in customer"
              />
            </Field>
            <Field label="Phone number">
              <input
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="Optional"
              />
            </Field>
            <Field label="Payment method">
              <select
                value={form.payment}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    payment: e.target.value,
                    paid:
                      e.target.value === "Credit"
                        ? 0
                        : Number(prev.qty) * Number(prev.unitPrice),
                  }))
                }
              >
                <option>Cash</option>
                <option>Transfer</option>
                <option>POS</option>
                <option>Credit</option>
              </select>
            </Field>
            {form.payment === "Credit" && (
              <Field label="Amount paid now (₦)">
                <input
                  type="number"
                  min="0"
                  value={form.paid}
                  onChange={(e) => set("paid", e.target.value)}
                />
              </Field>
            )}
            <Field label="Sale date">
              <input
                type="date"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </Field>
            <div className="total-preview field-wide">
              <span>Sale total</span>
              <b>{money(Number(form.qty) * Number(form.unitPrice))}</b>
            </div>
          </div>
        )}
        {modal.type === "purchase" && (
          <div className="form-grid">
            <Field label="Supplier" wide>
              <input required value={form.supplier} onChange={(e) => set("supplier", e.target.value)} placeholder="Supplier or distributor" />
            </Field>
            <Field label="Purchase date">
              <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
            </Field>
            <Field label="Notes (optional)">
              <input value={form.notes || ""} onChange={(e) => set("notes", e.target.value)} placeholder="Invoice number or notes" />
            </Field>
            <div className="field-wide" style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <strong>Goods received / batches</strong>
                <Button type="button" variant="secondary" onClick={() => setForm((prev) => ({ ...prev, purchaseLines: [...(prev.purchaseLines || []), { productId: products[0]?.id || "", quantity: "1", unitCost: "0", expiryDate: "", batchNumber: "" }] }))}>Add batch / item</Button>
              </div>
              {(form.purchaseLines || []).map((line, index) => {
                const lineTotal = Number(line.quantity || 0) * Number(line.unitCost || 0);
                return (
                  <div key={index} style={{ border: "1px solid var(--border, #e5e7eb)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                    <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>Line {index + 1}</strong>
                      {(form.purchaseLines || []).length > 1 && <button type="button" onClick={() => setForm((prev) => ({ ...prev, purchaseLines: prev.purchaseLines.filter((_, i) => i !== index) }))} style={{ border: 0, background: "transparent", color: "#b42318", cursor: "pointer" }}>Remove</button>}
                    </div>
                    <Field label="Product">
                      <select required value={line.productId} onChange={(e) => setForm((prev) => ({ ...prev, purchaseLines: prev.purchaseLines.map((item, i) => i === index ? { ...item, productId: e.target.value, unitCost: products.find((p) => p.id === e.target.value)?.costPrice ?? item.unitCost } : item) }))}>
                        <option value="" disabled>Select product</option>
                        {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
                      </select>
                    </Field>
                    <Field label="Quantity received">
                      <input type="number" min="0.001" step="0.001" required value={line.quantity} onChange={(e) => setForm((prev) => ({ ...prev, purchaseLines: prev.purchaseLines.map((item, i) => i === index ? { ...item, quantity: e.target.value } : item) }))} />
                    </Field>
                    <Field label="Unit cost price (₦)">
                      <input type="number" min="0" step="0.01" required value={line.unitCost} onChange={(e) => setForm((prev) => ({ ...prev, purchaseLines: prev.purchaseLines.map((item, i) => i === index ? { ...item, unitCost: e.target.value } : item) }))} />
                    </Field>
                    <Field label="Batch number (optional)">
                      <input value={line.batchNumber || ""} onChange={(e) => setForm((prev) => ({ ...prev, purchaseLines: prev.purchaseLines.map((item, i) => i === index ? { ...item, batchNumber: e.target.value } : item) }))} placeholder="Supplier batch / lot" />
                    </Field>
                    <Field label="Expiry date (optional)">
                      <input type="date" value={line.expiryDate || ""} onChange={(e) => setForm((prev) => ({ ...prev, purchaseLines: prev.purchaseLines.map((item, i) => i === index ? { ...item, expiryDate: e.target.value } : item) }))} />
                    </Field>
                    <div style={{ gridColumn: "1 / -1", textAlign: "right", fontSize: 13, color: "var(--muted, #667085)" }}>Line total: <strong>{money(lineTotal)}</strong></div>
                  </div>
                );
              })}
            </div>
            <div className="total-preview field-wide">
              <span>Total purchase cost</span>
              <b>{money((form.purchaseLines || []).reduce((sum, line) => sum + Number(line.quantity || 0) * Number(line.unitCost || 0), 0))}</b>
            </div>
            <p className="field-wide" style={{ margin: 0, fontSize: 12, color: "var(--muted, #667085)" }}>Each line is received as a separate stock batch. Add the same product more than once when its expiry date, batch number or cost differs.</p>
          </div>
        )}
        {modal.type === "adjustment" && (
          <div className="form-grid">
            <Field label="Product" wide>
              <select
                required
                value={form.productId}
                onChange={(e) => set("productId", e.target.value)}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · Current stock: {p.stock}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Adjustment type">
              <select
                value={form.kind}
                onChange={(e) => set("kind", e.target.value)}
              >
                <option value="add">Add stock</option>
                <option value="remove">Remove stock</option>
              </select>
            </Field>
            <Field label="Quantity">
              <input
                type="number"
                min="1"
                required
                value={form.qty}
                onChange={(e) => set("qty", e.target.value)}
              />
            </Field>
            {form.kind === "add" && (
              <Field label="Expiry date (optional)" wide>
                <input
                  type="date"
                  value={form.expiry}
                  onChange={(e) => set("expiry", e.target.value)}
                />
              </Field>
            )}
            <Field label="Reason" wide>
              <select
                value={form.reason}
                onChange={(e) => set("reason", e.target.value)}
              >
                <option>Stock correction</option>
                <option>Damaged goods</option>
                <option>Expired goods</option>
                <option>Found stock</option>
                <option>Internal use</option>
                <option>Other</option>
              </select>
            </Field>
          </div>
        )}
        {modal.type === "repayment" && (
          <div className="form-grid">
            <div className="debt-summary field-wide">
              <span>Outstanding balance</span>
              <b>{money(modal.record.amount - modal.record.paid)}</b>
            </div>
            <Field label="Amount received (₦)" wide>
              <input
                type="number"
                min="1"
                max={modal.record.amount - modal.record.paid}
                required
                value={form.amount}
                onChange={(e) => set("amount", e.target.value)}
                placeholder="Enter amount received"
              />
            </Field>
            <Field label="Payment date">
              <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
            </Field>
            <Field label="Payment method">
              <select value={form.payment || "Cash"} onChange={(e) => set("payment", e.target.value)}>
                <option>Cash</option><option>Transfer</option><option>POS</option><option>Card</option><option>Mobile money</option><option>Other</option>
              </select>
            </Field>
            <Field label="Reference (optional)">
              <input value={form.reference || ""} onChange={(e) => set("reference", e.target.value)} placeholder="Transaction reference" />
            </Field>
          </div>
        )}
        {modal.type === "expense" && (
          <div className="form-grid">
            <Field label="Expense category">
              <select
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
              >
                {[
                  "Transport",
                  "Utilities",
                  "Rent",
                  "Salaries",
                  "Packaging",
                  "Repairs",
                  "Other",
                ].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Amount (₦)">
              <input
                type="number"
                min="1"
                required
                value={form.amount}
                onChange={(e) => set("amount", e.target.value)}
              />
            </Field>
            <Field label="Description" wide>
              <input
                required
                value={form.note}
                onChange={(e) => set("note", e.target.value)}
                placeholder="What was this expense for?"
              />
            </Field>
            <Field label="Date" wide>
              <input
                type="date"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
              />
            </Field>
          </div>
        )}
        {modal.type === "debt" && (
          <div className="form-grid">
            <Field label="Customer name">
              <input
                required
                value={form.customer}
                onChange={(e) => set("customer", e.target.value)}
              />
            </Field>
            <Field label="Phone number">
              <input
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </Field>
            <Field label="Amount owed (₦)">
              <input
                type="number"
                min="1"
                required
                value={form.amount}
                onChange={(e) => set("amount", e.target.value)}
              />
            </Field>
            <Field label="Due date">
              <input
                type="date"
                value={form.dueDate || ""}
                onChange={(e) => set("dueDate", e.target.value)}
              />
            </Field>
            <Field label="Description" wide>
              <input
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Items or reason for credit"
              />
            </Field>
          </div>
        )}
        {modal.type === "team" && (
          <div className="form-grid">
            <Field label="Full name" wide>
              <input
                required
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Team member name"
              />
            </Field>
            <Field label="Email address" wide>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="name@example.com"
              />
            </Field>
            <Field label="Access role" wide>
              <select
                value={form.role}
                onChange={(e) => set("role", e.target.value)}
              >
                <option>Staff</option>
                <option>Trusted manager</option>
              </select>
            </Field>
            <div className="field-hint field-wide">
              Trusted managers can view financial reports. Staff have
              operational access only.
            </div>
          </div>
        )}
        <div className="field-hint field-wide" role="status" aria-live="polite">
          {draftStatus === "saving" && "Saving your unfinished work…"}
          {draftStatus === "saved" && "Draft saved on this device"}
          {draftStatus === "restored" &&
            "Your unfinished work has been restored"}
          {draftStatus === "error" &&
            "Draft saving or recovery needs attention"}
          {draftStatus === "loading" && "Checking for an unfinished draft…"}
          {draftStatus === "unavailable" &&
            "Draft recovery is unavailable until your account and business are loaded"}
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {modal.type === "product"
              ? modal.record
                ? "Save changes"
                : "Add product"
              : modal.type === "sale"
                ? "Save sale"
                : modal.type === "purchase"
                  ? "Save purchase"
                  : modal.type === "repayment"
                    ? "Record payment"
                    : modal.type === "expense"
                      ? "Save expense"
                      : modal.type === "adjustment"
                        ? "Update stock"
                        : modal.type === "team"
                          ? "Add member"
                          : "Save record"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default AppModal;
