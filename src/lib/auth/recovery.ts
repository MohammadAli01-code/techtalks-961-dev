import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export const recoveryCookie = "961dev-password-recovery";

// Bind the reset form to the session created by a verified recovery link.
export async function getRecoverySession() {
  const supabase = await createClient();
  const marker = (await cookies()).get(recoveryCookie)?.value;
  if (!marker) return null;

  const { data, error } = await supabase.auth.getClaims();
  if (error || data?.claims.session_id !== marker) return null;

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;

  return { supabase, user: userData.user };
}
