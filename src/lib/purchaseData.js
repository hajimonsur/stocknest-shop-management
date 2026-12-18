import { supabase } from "./supabase";

const num = (value) => Number(value ?? 0);

export async function receiveBusinessPurchase({ businessId, branchId, form }) {
  const items = (form.purchaseLines || []).map((line) => ({
    productId: line.productId,
    quantity: num(line.quantity),
    unitCost: num(line.unitCost),
    expiryDate: line.expiryDate || null,
    batchNumber: line.batchNumber?.trim() || null,
  }));

  const { data, error } = await supabase.rpc("stocknest_receive_purchase", {
    p_business_id: businessId,
    p_branch_id: branchId,
    p_supplier_name: form.supplier?.trim() || null,
    p_purchase_date: form.date || null,
    p_notes: form.notes?.trim() || null,
    p_items: items,
  });
  if (error) throw error;
  return data;
}

export async function loadBusinessPurchases(businessId, branchId) {
  if (!businessId || !branchId) return [];
  const { data: purchases, error } = await supabase
    .from("purchases")
    .select("id, purchase_number, purchased_at, status, supplier_id, notes, created_by, suppliers(name)")
    .eq("business_id", businessId)
    .eq("branch_id", branchId)
    .order("purchased_at", { ascending: false });
  if (error) throw error;
  if (!purchases?.length) return [];

  const ids = purchases.map((p) => p.id);
  const creatorIds = [...new Set(purchases.map((purchase) => purchase.created_by).filter(Boolean))];
  const profileResult = creatorIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", creatorIds)
    : { data: [], error: null };
  if (profileResult.error) throw profileResult.error;
  const profileById = new Map((profileResult.data || []).map((profile) => [profile.id, profile]));
  const { data: lines, error: lineError } = await supabase
    .from("purchase_items")
    .select("id, purchase_id, product_id, batch_id, quantity")
    .eq("business_id", businessId)
    .in("purchase_id", ids);
  if (lineError) throw lineError;

  const lineIds = (lines || []).map((line) => line.id);
  const productIds = [...new Set((lines || []).map((line) => line.product_id))];
  const batchIds = [...new Set((lines || []).map((line) => line.batch_id).filter(Boolean))];
  const [costResult, productResult, batchResult] = await Promise.all([
    lineIds.length ? supabase.from("purchase_item_costs").select("purchase_item_id, unit_cost, line_total").eq("business_id", businessId).in("purchase_item_id", lineIds) : Promise.resolve({ data: [], error: null }),
    productIds.length ? supabase.from("products").select("id, name, unit_of_measure").eq("business_id", businessId).in("id", productIds) : Promise.resolve({ data: [], error: null }),
    batchIds.length ? supabase.from("product_batches").select("id, batch_number, expiry_date").eq("business_id", businessId).in("id", batchIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (costResult.error) throw costResult.error;
  if (productResult.error) throw productResult.error;
  if (batchResult.error) throw batchResult.error;

  const costs = new Map((costResult.data || []).map((x) => [x.purchase_item_id, x]));
  const products = new Map((productResult.data || []).map((x) => [x.id, x]));
  const batches = new Map((batchResult.data || []).map((x) => [x.id, x]));
  const linesByPurchase = new Map();
  for (const line of lines || []) {
    const product = products.get(line.product_id);
    const cost = costs.get(line.id);
    const batch = batches.get(line.batch_id);
    const entry = {
      productId: line.product_id,
      product: product?.name || "Product",
      qty: num(line.quantity),
      unit: product?.unit_of_measure || "units",
      costPrice: num(cost?.unit_cost),
      total: num(cost?.line_total),
      expiry: batch?.expiry_date || "",
      batchNumber: batch?.batch_number || "",
    };
    const list = linesByPurchase.get(line.purchase_id) || [];
    list.push(entry);
    linesByPurchase.set(line.purchase_id, list);
  }

  return purchases.map((purchase) => {
    const items = linesByPurchase.get(purchase.id) || [];
    return {
      id: purchase.id,
      date: purchase.purchased_at,
      purchaseNumber: purchase.purchase_number,
      supplier: purchase.suppliers?.name || "Unspecified supplier",
      product: items.length === 1 ? items[0].product : `${new Set(items.map((item) => item.productId)).size} products`,
      items,
      qty: items.reduce((sum, item) => sum + item.qty, 0),
      total: items.reduce((sum, item) => sum + item.total, 0),
      status: purchase.status,
      notes: purchase.notes || "",
      by: profileById.get(purchase.created_by)?.full_name || profileById.get(purchase.created_by)?.email || "—",
    };
  });
}
