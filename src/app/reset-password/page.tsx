import type { Metadata } from "next";
import React, { Suspense } from "react";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <div className="bento-blueprint relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAFBFD] px-4 py-12">
      <div className="relative z-10 w-full max-w-md">
        <Suspense fallback={<div className="glass-panel rounded-3xl p-8 text-center text-sm font-semibold">Loading...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
