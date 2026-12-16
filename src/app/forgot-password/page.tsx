import type { Metadata } from "next";
import React from "react";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div className="bento-blueprint relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAFBFD] px-4 py-12">
      <div className="relative z-10 w-full max-w-md">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
