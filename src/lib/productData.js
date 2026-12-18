import { supabase } from "./supabase";

const toNumber = (value) => Number(value ?? 0);

export async function loadBusinessProducts(businessId, canViewCosts = false) {
  if (!businessId) return { products: [], branches: [] };

  const [{ data: branches, error: branchError }, { data: rows, error: productError }] =
    await Promise.all([
      supabase
        .from("branches")
        .select("id, name, is_primary")
        .eq("business_id", businessId)
        .eq("is_active", true)
        .order("is_primary", { ascending: false })
        .order("created_at", { ascending: true }),
      supabase
        .from("products")
        .select("id, business_id, category_id, sku, barcode, name, description, unit_of_measure, selling_price, reorder_level, track_expiry, attributes, is_active, created_at, updated_at")
        .eq("business_id", businessId)
        .eq("is_active", true)
        .order("name", { ascending: true }),
    ]);

  if (branchError) throw branchError;
  if (productError) throw productError;

  const productIds = (rows || []).map((product) => product.id);
  if (!productIds.length) return { products: [], branches: branches || [] };

  const { data: batchRows, error: batchError } = await supabase
    .from("product_batches")
    .select("id, product_id, branch_id, batch_number, expiry_date, quantity_received, quantity_remaining, received_at")
    .eq("business_id", businessId)
    .in("product_id", productIds)
    .order("received_at", { ascending: true });

  if (batchError) throw batchError;

  let costByBatch = new Map();
  if (canViewCosts && batchRows?.length) {
    const batchIds = batchRows.map((batch) => batch.id);
    const { data: costRows, error: costError } = await supabase
      .from("product_batch_costs")
      .select("batch_id, unit_cost")
      .eq("business_id", businessId)
      .in("batch_id", batchIds);
    if (costError) throw costError;
    costByBatch = new Map((costRows || []).map((row) => [row.batch_id, toNumber(row.unit_cost)]));
  }

  const batchesByProduct = new Map();
  for (const batch of batchRows || []) {
    const list = batchesByProduct.get(batch.product_id) || [];
    list.push({
      id: batch.id,
      qty: toNumber(batch.quantity_remaining),
      receivedQty: toNumber(batch.quantity_received),
      batchNumber: batch.batch_number || "",
      expiry: batch.expiry_date || "",
      cost: costByBatch.get(batch.id) ?? 0,
      branchId: batch.branch_id,
    });
    batchesByProduct.set(batch.product_id, list);
  }

  const products = (rows || []).map((row) => {
    const productBatches = batchesByProduct.get(row.id) || [];
    const stock = productBatches.reduce((sum, batch) => sum + batch.qty, 0);
    const weightedCostQty = productBatches.reduce((sum, batch) => sum + batch.qty * batch.cost, 0);
    const costQty = productBatches.reduce((sum, batch) => sum + batch.qty, 0);
    return {
      id: row.id,
      name: row.name,
      sku: row.sku || "",
      category: row.attributes?.category_label || "Other",
      unit: row.unit_of_measure || "unit",
      stock,
      reorderLevel: toNumber(row.reorder_level),
      costPrice: canViewCosts && costQty ? weightedCostQty / costQty : 0,
      sellingPrice: toNumber(row.selling_price),
      supplier: row.attributes?.supplier_label || "",
      batches: productBatches,
      description: row.description || "",
      barcode: row.barcode || "",
      trackExpiry: Boolean(row.track_expiry),
    };
  });

  return { products, branches: branches || [] };
}

export async function createBusinessProduct({ businessId, branchId, form }) {
  const { data, error } = await supabase.rpc("stocknest_create_product", {
    p_business_id: businessId,
    p_branch_id: branchId,
    p_name: form.name.trim(),
    p_sku: form.sku?.trim() || null,
    p_category_label: form.category || "Other",
    p_unit: form.unit || "unit",
    p_opening_quantity: toNumber(form.stock),
    p_reorder_level: toNumber(form.reorderLevel),
    p_unit_cost: toNumber(form.costPrice),
    p_selling_price: toNumber(form.sellingPrice),
    p_expiry_date: form.expiry || null,
    p_supplier_label: form.supplier || null,
  });
  if (error) throw error;
  return data;
}

export async function updateBusinessProduct({ businessId, productId, form }) {
  const { error } = await supabase.rpc("stocknest_update_product", {
    p_business_id: businessId,
    p_product_id: productId,
    p_name: form.name.trim(),
    p_sku: form.sku?.trim() || null,
    p_category_label: form.category || "Other",
    p_unit: form.unit || "unit",
    p_reorder_level: toNumber(form.reorderLevel),
    p_unit_cost: toNumber(form.costPrice),
    p_selling_price: toNumber(form.sellingPrice),
    p_supplier_label: form.supplier || null,
  });
  if (error) throw error;
}
