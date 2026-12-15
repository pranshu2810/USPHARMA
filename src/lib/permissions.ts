export const ALL_PERMISSIONS = [
  "products:read",
  "products:write",
  "products:approve",
  "products:publish",
  "products:archive",
  "products:delete",
  "employees:read",
  "employees:write",
  "employees:delete",
  "doctors:read",
  "doctors:write",
  "doctors:delete",
  "territories:read",
  "territories:write",
  "visits:assign",
  "visits:review",
  "visits:self",
  "attendance:read",
  "attendance:write",
  "attendance:self",
  "targets:read",
  "targets:write",
  "enquiries:read",
  "enquiries:write",
  "content:read",
  "content:write",
  "analytics:read",
  "roles:manage",
  "audit:read",
  "backups:manage",
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

export const PERMISSION_GROUPS: { group: string; items: { key: Permission; label: string }[] }[] = [
  {
    group: "Pharmaceutical Products & Governance",
    items: [
      { key: "products:read", label: "View all products & drafts" },
      { key: "products:write", label: "Create & edit products / upload images" },
      { key: "products:approve", label: "Approve or reject product submissions" },
      { key: "products:publish", label: "Publish & unpublish approved products" },
      { key: "products:archive", label: "Archive products" },
      { key: "products:delete", label: "Permanently delete products" },
    ],
  },
  {
    group: "Field Operations & CRM",
    items: [
      { key: "employees:read", label: "View employees & profiles" },
      { key: "employees:write", label: "Create & edit employees" },
      { key: "employees:delete", label: "Remove employees and their data" },
      { key: "doctors:read", label: "View doctors, chemists & stockists" },
      { key: "doctors:write", label: "Add & edit doctors, chemists & stockists" },
      { key: "doctors:delete", label: "Remove doctors, chemists & stockists" },
      { key: "territories:read", label: "View territories" },
      { key: "territories:write", label: "Manage & delete territories" },
      { key: "visits:assign", label: "Assign & remove territory visits" },
      { key: "visits:review", label: "Approve, reject, or delete visit reports" },
      { key: "attendance:read", label: "View employee attendance" },
      { key: "attendance:write", label: "Manage & remove attendance logs" },
      { key: "targets:read", label: "View employee targets" },
      { key: "targets:write", label: "Set & update employee targets" },
    ],
  },
  {
    group: "Website, Enquiries & System Security",
    items: [
      { key: "enquiries:read", label: "View customer enquiries" },
      { key: "enquiries:write", label: "Respond, update, or remove enquiries" },
      { key: "content:read", label: "View CMS content" },
      { key: "content:write", label: "Edit public website content" },
      { key: "analytics:read", label: "View reports & analytics" },
      { key: "roles:manage", label: "Manage roles & permissions" },
      { key: "audit:read", label: "Inspect security & product audit logs" },
      { key: "backups:manage", label: "Create & download database backups" },
    ],
  },
  {
    group: "Employee Self-Service Portal",
    items: [
      { key: "visits:self", label: "View assigned visits & submit reports" },
      { key: "attendance:self", label: "Mark own daily check-in/out" },
    ],
  },
];

// Three-party architecture:
// 1. Public Viewer (unauthenticated) -> public pages & enquiry submission
// 2. EMPLOYEE -> field officer / staff portal (/employee)
// 3. ADMIN -> full website, product, employee, doctor & operations portal (/admin)
export const DEFAULT_ROLE_PERMISSIONS: Record<string, Permission[]> = {
  ADMIN: [...ALL_PERMISSIONS],
  EMPLOYEE: ["visits:self", "attendance:self"],
};

export function parsePermissions(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function hasPermission(userPermissions: string[], required: Permission | string): boolean {
  return userPermissions.includes(required);
}

export function hasAnyPermission(userPermissions: string[], required: (Permission | string)[]): boolean {
  return required.some((perm) => userPermissions.includes(perm));
}

export function canAccessAdminPortal(userPermissions: string[]): boolean {
  const adminPerms: Permission[] = [
    "products:read",
    "employees:read",
    "doctors:read",
    "territories:read",
    "visits:assign",
    "visits:review",
    "enquiries:read",
    "content:read",
    "analytics:read",
    "roles:manage",
    "audit:read",
    "backups:manage",
  ];
  return hasAnyPermission(userPermissions, adminPerms);
}
