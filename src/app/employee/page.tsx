import type { Metadata } from "next";
import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { EmployeePortalClient } from "@/components/EmployeePortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Employee Field Portal",
  robots: { index: false, follow: false },
};

export default async function EmployeePortalPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  if (!session.user.employeeProfileId) {
    redirect("/admin");
  }

  return <EmployeePortalClient />;
}
