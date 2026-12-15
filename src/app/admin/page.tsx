import type { Metadata } from "next";
import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { canAccessAdminPortal } from "@/lib/permissions";
import { AdminPortalClient } from "@/components/admin/AdminPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  if (!canAccessAdminPortal(session.user.permissions)) {
    redirect("/employee");
  }

  return (
    <AdminPortalClient
      user={{
        name: session.user.name,
        email: session.user.email,
        roleName: session.user.roleName,
        roleCode: session.user.roleCode,
        permissions: session.user.permissions,
      }}
    />
  );
}
