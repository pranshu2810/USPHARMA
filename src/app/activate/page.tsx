import type { Metadata } from "next";
import React, { Suspense } from "react";
import { ActivateAccountForm } from "@/components/ActivateAccountForm";

export const metadata: Metadata = {
  title: "Activate Account",
  robots: { index: false, follow: false },
};

export default function ActivateAccountPage() {
  return (
    <div className="bento-blueprint relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAFBFD] px-4 py-12">
      <div className="relative z-10 w-full max-w-md">
        <Suspense fallback={<div className="glass-panel rounded-3xl p-8 text-center text-sm font-semibold">Loading...</div>}>
          <ActivateAccountForm />
        </Suspense>
      </div>
    </div>
  );
}
