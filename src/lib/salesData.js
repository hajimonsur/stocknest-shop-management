import { supabase } from "./supabase";

const n = (value) => Number(value ?? 0);

export async function createBusinessSale({ businessId, branchId, form }) {
  const { data, error } = await supabase.rpc("stocknest_record_sale", {
    p_business_id: businessId,
    p_branch_id: branchId,
    p_product_id: form.productId,
    p_quantity: n(form.quantity),
    p_unit_price: n(form.unitPrice),
    p_customer_name: form.customer?.trim() || "Walk-in customer",
    p_customer_phone: form.phone?.trim() || null,
    p_payment_method: form.payment || "Cash",
    p_amount_paid: n(form.amountPaid),
    p_sale_date: form.date || null,
  });
  if (error) throw error;
  return data;
}

export async function loadBusinessSales(businessId, branchId, canViewFinancials = false) {
  if (!businessId || !branchId) return [];
  const { data: sales, error } = await supabase
    .from("sales")
    .select("id, sale_number, sold_at, payment_type, total, customer_id, created_by, customers(name, phone)")
    .eq("business_id", businessId)
    .eq("branch_id", branchId)
    .order("sold_at", { ascending: false });
  if (error) throw error;
  if (!sales?.length) return [];

  const ids = sales.map((sale) => sale.id);
  const [{ data: items, error: itemError }, { data: payments, error: paymentError }, financialResult] = await Promise.all([
    supabase.from("sale_items").select("id, sale_id, product_id, quantity, unit_price, line_total, products(name, unit_of_measure)").eq("business_id", businessId).in("sale_id", ids),
    supabase.from("sale_payments").select("sale_id, amount").eq("business_id", businessId).in("sale_id", ids),
    canViewFinancials
      ? supabase.from("sale_financials").select("sale_id, cost_total, gross_profit").eq("business_id", businessId).in("sale_id", ids)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (itemError) throw itemError;
  if (paymentError) throw paymentError;
  if (financialResult.error) throw financialResult.error;

  const itemsBySale = new Map();
  for (const item of items || []) {
    const list = itemsBySale.get(item.sale_id) || [];
    list.push({ productId: item.product_id, product: item.products?.name || "Product", qty: n(item.quantity), unit: item.products?.unit_of_measure || "units", unitPrice: n(item.unit_price), total: n(item.line_total) });
    itemsBySale.set(item.sale_id, list);
  }
  const paidBySale = new Map();
  for (const payment of payments || []) paidBySale.set(payment.sale_id, (paidBySale.get(payment.sale_id) || 0) + n(payment.amount));
  const financialBySale = new Map((financialResult.data || []).map((row) => [row.sale_id, row]));

  const userIds = [...new Set(sales.map((sale) => sale.created_by).filter(Boolean))];
  const profileResult = userIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", userIds)
    : { data: [], error: null };
  if (profileResult.error) throw profileResult.error;
  const profiles = new Map((profileResult.data || []).map((profile) => [profile.id, profile]));

  return sales.map((sale) => {
    const saleItems = itemsBySale.get(sale.id) || [];
    const financial = financialBySale.get(sale.id);
    const paid = paidBySale.get(sale.id) || 0;
    const first = saleItems[0] || {};
    const date = String(sale.sold_at).slice(0, 10);
    const profile = profiles.get(sale.created_by);
    const paymentLabel = ({ cash: "Cash", bank_transfer: "Transfer", pos: "POS", card: "Card", mobile_money: "Mobile money", credit: "Credit", mixed: "Mixed", other: "Other" })[sale.payment_type] || sale.payment_type;
    return {
      id: sale.id,
      saleNumber: sale.sale_number,
      date,
      product: saleItems.length === 1 ? first.product : `${saleItems.length} products`,
      items: saleItems,
      productId: first.productId,
      qty: saleItems.reduce((sum, item) => sum + item.qty, 0),
      unitPrice: first.unitPrice || 0,
      total: n(sale.total),
      customer: sale.customers?.name || "Walk-in customer",
      phone: sale.customers?.phone || "",
      payment: paymentLabel,
      paid,
      cost: canViewFinancials ? n(financial?.cost_total) : 0,
      profit: canViewFinancials ? n(financial?.gross_profit) : 0,
      by: profile?.full_name || profile?.email || "—",
    };
  });
}
