"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getRecoverySession, recoveryCookie } from "@/lib/auth/recovery";

export async function resetPassword(_previous: string, form: FormData): Promise<string> {
  const password = form.get("password");
  const confirmation = form.get("confirmation");
  if (typeof password !== "string" || password.length < 8) {
    return "Use a password with at least 8 characters.";
  }
  if (password !== confirmation) return "Passwords do not match.";

  const recovery = await getRecoverySession();
  if (!recovery) redirect("/forgot-password?error=recovery_failed");

  const { error } = await recovery.supabase.auth.updateUser({ password });
  if (error) {
    return error.code === "weak_password" || error.code === "same_password"
      ? "Choose a different, stronger password."
      : "Unable to update your password. Try again or request a new reset link.";
  }

  (await cookies()).delete(recoveryCookie);
  // Ask the learner to authenticate with the new password. Revoke other refresh tokens too.
  const { error: logoutError } = await recovery.supabase.auth.signOut();
  redirect(logoutError ? "/account?password=updated" : "/login?password=updated");
}
