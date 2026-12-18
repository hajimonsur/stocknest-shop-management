import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Authentication required");

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });
    const { data: { user }, error: userError } = await callerClient.auth.getUser();
    if (userError || !user) throw new Error("Invalid session");

    const { businessId, branchId, email, fullName, role } = await req.json();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!businessId || !branchId || !normalizedEmail || !["staff", "manager"].includes(role)) {
      throw new Error("Business, branch, email and a valid team role are required");
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
    const { data: membership, error: membershipError } = await admin
      .from("business_memberships")
      .select("role,status")
      .eq("business_id", businessId)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (membership?.role !== "owner") throw new Error("Only the Owner can invite team members");

    const { data: branch, error: branchError } = await admin
      .from("branches").select("id").eq("id", branchId).eq("business_id", businessId).eq("is_active", true).maybeSingle();
    if (branchError) throw branchError;
    if (!branch) throw new Error("Selected branch is not active for this business");

    const { data: existingUser } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const alreadyUser = existingUser?.users?.find((entry) => entry.email?.toLowerCase() === normalizedEmail);
    if (alreadyUser) {
      const { data: existingMembership, error: existingError } = await admin
        .from("business_memberships").select("id,status")
        .eq("business_id", businessId).eq("user_id", alreadyUser.id).maybeSingle();
      if (existingError) throw existingError;
      if (existingMembership && existingMembership.status !== "removed") {
        throw new Error("This email already has access to this business");
      }
      if (existingMembership) {
        const { error } = await admin.from("business_memberships").update({ role, status: "invited", invited_by: user.id }).eq("id", existingMembership.id);
        if (error) throw error;
      }
    }

    const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(normalizedEmail, {
      data: { full_name: String(fullName || "").trim() },
      redirectTo: `${Deno.env.get("SITE_URL") || req.headers.get("origin")}/`,
    });
    if (inviteError && !alreadyUser) throw inviteError;

    const { error: invitationError } = await admin.from("business_invitations").insert({
      business_id: businessId,
      branch_id: branchId,
      email: normalizedEmail,
      role,
      invited_by: user.id,
      status: "pending",
    });
    if (invitationError) throw invitationError;

    return new Response(JSON.stringify({ success: true, message: "Invitation sent" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message || "Unable to invite team member" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400,
    });
  }
});
