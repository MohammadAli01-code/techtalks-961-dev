import { Suspense } from "react";
import PasswordRecoveryForm from "@/components/auth/PasswordRecoveryForm";

export default function ForgotPasswordPage() {
  return (
    <main>
      <Suspense fallback={<p className="p-6">Loading password recovery…</p>}>
        <PasswordRecoveryForm />
      </Suspense>
    </main>
  );
}
