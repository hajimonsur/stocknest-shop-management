import { supabase } from "./supabase";

const n = (value) => Number(value ?? 0);

export async function loadBusinessDebts(businessId, branchId) {
  if (!businessId || !branchId) return [];
  const { data, error } = await supabase
    .from("debts")
    .select("id, customer_id, amount_due, amount_paid, due_date, status, description, created_at, customers(name, phone)")
    .eq("business_id", businessId)
    .eq("branch_id", branchId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.id,
    customerId: row.customer_id,
    customer: row.customers?.name || "Customer",
    phone: row.customers?.phone || "",
    description: row.description || "Customer credit",
    date: String(row.created_at).slice(0, 10),
    dueDate: row.due_date || "",
    amount: n(row.amount_due),
    paid: n(row.amount_paid),
    status: row.status,
  }));
}

export async function createBusinessDebt({ businessId, branchId, form }) {
  const { data, error } = await supabase.rpc("stocknest_create_debt", {
    p_business_id: businessId,
    p_branch_id: branchId,
    p_customer_name: String(form.customer || "").trim(),
    p_customer_phone: String(form.phone || "").trim() || null,
    p_description: String(form.description || "").trim() || null,
    p_amount_due: n(form.amount),
    p_due_date: form.dueDate || null,
  });
  if (error) throw error;
  return data;
}

export async function recordBusinessDebtPayment({ debtId, amount, paymentType, reference, paidAt }) {
  const { data, error } = await supabase.rpc("stocknest_record_debt_payment", {
    p_debt_id: debtId,
    p_amount: n(amount),
    p_payment_type: paymentType || "cash",
    p_reference: String(reference || "").trim() || null,
    p_paid_at: paidAt ? new Date(`${paidAt}T12:00:00`).toISOString() : new Date().toISOString(),
    p_idempotency_key: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
  });
  if (error) throw error;
  return data;
}
