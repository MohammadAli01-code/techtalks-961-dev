import { Suspense } from "react";
import RegisterForm from "../../components/auth/RegisterForm";

export default function RegisterPage() {
  return <main className="flex justify-center px-4 py-8"><Suspense fallback={<p>Loading registration…</p>}><RegisterForm /></Suspense></main>;
}
