import { redirect } from "next/navigation";
import { getRecoverySession } from "@/lib/auth/recovery";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export default async function ResetPasswordPage() {
  const recovery = await getRecoverySession();
  if (!recovery) redirect("/forgot-password?error=recovery_failed");

  return <main><ResetPasswordForm email={recovery.user.email ?? "your account"} /></main>;
}
