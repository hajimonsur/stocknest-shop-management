import { supabase } from "./supabase";

// Sign in an existing user.
export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

// Set the first password for an invited account.
export async function setInitialPassword(password) {
  const { data, error } = await supabase.auth.updateUser({
    password,
    data: {
      stocknest_password_set_at: new Date().toISOString(),
    },
  });

  if (error) throw error;
  return data.user;
}

// Sign out the current user.
export async function signOut() {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}

// Get the currently logged-in user.
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  return data.user;
}

// Listen for authentication changes.
export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });

  return data.subscription;
}

// Existing business onboarding function.
export async function invokeBusinessOnboarding(payload) {
  const { data, error } = await supabase.functions.invoke("onboard-business", {
    body: payload,
  });

  if (error) throw error;
  return data;
}

// Invite an owner to an existing business.
export async function inviteBusinessOwner(payload) {
  const { data, error } = await supabase.functions.invoke(
    "invite-business-owner",
    { body: payload },
  );

  if (error) throw error;

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}
