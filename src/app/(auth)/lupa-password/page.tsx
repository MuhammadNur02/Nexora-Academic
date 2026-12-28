import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/features/auth";

export const metadata: Metadata = { title: "Lupa Kata Sandi" };

export default function ForgotPasswordPage() {
  return (
    <div className="w-full animate-fade-up">
      <ForgotPasswordForm />
    </div>
  );
}
