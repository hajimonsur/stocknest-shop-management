import { supabase } from "./supabase";

export async function loadBusinessTeam(businessId) {
  if (!businessId) return [];
  const { data: memberships, error } = await supabase
    .from("business_memberships")
    .select("id, user_id, role, status, created_at")
    .eq("business_id", businessId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const ids = (memberships || []).map((row) => row.user_id);
  const { data: profiles, error: profileError } = ids.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
    : { data: [], error: null };
  if (profileError) throw profileError;
  const byId = new Map((profiles || []).map((profile) => [profile.id, profile]));
  return (memberships || []).map((row) => {
    const profile = byId.get(row.user_id);
    return {
      id: row.id,
      userId: row.user_id,
      name: profile?.full_name || profile?.email?.split("@")[0] || "Invited member",
      email: profile?.email || "",
      role: row.role === "owner" ? "Owner" : row.role === "manager" ? "Trusted manager" : "Staff",
      status: row.status === "active" ? "Active" : row.status === "invited" ? "Invited" : row.status === "suspended" ? "Suspended" : "Removed",
    };
  });
}

export async function inviteBusinessMember({ businessId, branchId, email, fullName, role }) {
  const { data, error } = await supabase.functions.invoke("invite-business-member", {
    body: { businessId, branchId, email, fullName, role: role === "Trusted manager" ? "manager" : "staff" },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function removeBusinessMember(membershipId) {
  const { data, error } = await supabase.rpc("stocknest_remove_business_member", {
    p_membership_id: membershipId,
  });
  if (error) throw error;
  return data;
}

// export async function inviteBusinessMember({
//   businessId,
//   branchId,
//   email,
//   fullName,
//   role,
// }) {
//   const { data, error } = await supabase.functions.invoke(
//     "invite-business-member",
//     {
//       body: {
//         businessId,
//         branchId,
//         email,
//         fullName,
//         role: role === "Trusted manager" ? "manager" : "staff",
//       },
//     },
//   );

//   if (error) {
//     let message = error.message;

//     try {
//       const response = await error.context.json();
//       message = response.error || response.message || message;
//     } catch {
//       // Keep the original error if no response body is available.
//     }

//     throw new Error(message);
//   }

//   if (data?.error) {
//     throw new Error(data.error);
//   }

//   return data;
// }
