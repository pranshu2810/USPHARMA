# USA Pharma — Corporate Website & Business Management System

Production-ready corporate website, pharmaceutical product governance platform, Admin Portal, and Field Employee Portal built for **USA Pharma** (`https://usapharma.co.in/`).

## Key Capabilities

### 1. Public Corporate Website
- **Pages**: Home (`/`), About Us (`/about`), Products Catalogue (`/products`), Product Details (`/products/[slug]`), Quality Assurance (`/quality-assurance`), Contact & Business Enquiry (`/contact`).
- **Dynamic Catalogue**: Search by medicine name or ingredient, filter by dosage form/category, sort by name or MRP.
- **Pharmaceutical Accuracy Governance**:
  - Only displays **approved and published** products (`approvalStatus = "APPROVED"` and `isPublished = true`).
  - Seeded exclusively with the 6 verified formulations found on `https://usapharma.co.in/` (`V41 MULTIVITAMIN TABLET`, `DOLR-PRO CAPSULE`, `CACJO-GOLD TABLET`, `IDN PLUS LT SYRUP`, `IDN PLUS TABLET`, `V41-BOSTR SYRUP`) and their genuine packaging images.
  - Missing clinical/regulatory fields (indications, dosage, side effects, warnings, regulatory numbers) are left blank and automatically omitted on public pages until entered and approved by an administrator.

### 2. Three-Party Access Architecture
1. **Public Viewer (No Login)**: Browses all corporate pages, approved products, and submits enquiries.
2. **Employee / Field Officer (`/employee`)**: Mobile-friendly portal for assigned doctor & chemist visits, attendance check-in/out, visit report submission, and approved performance tracking.
3. **Admin (`/admin`)**: Full control over the public website (CMS & enquiries), product catalog (add, edit, upload images, approve, publish, unpublish, archive, or permanently delete), employees (create, edit, remove), doctors/chemists/stockists (create, edit, remove), territories, visit assignments/approvals, RBAC permissions, audit logs, and database backups.

### 3. Admin Portal (`/admin`)
- Live database-driven KPIs and Employee Performance tracking.
- **Product Governance**: Add, edit, upload verified images (`/api/admin/upload` with magic-byte verification), submit for approval, approve/reject, publish/unpublish, archive, permanently delete, and inspect immutable `ProductAuditLog` revision history.
- **Field Operations & CRM**: Create, edit, and delete employees, doctors/chemists/stockists, territories, visit assignments, attendance logs, and approve/reject/delete employee visit reports.
- **Customer Enquiries, CMS & Security**: Manage or delete business enquiries, edit public `SiteContent` JSON sections, configure `ADMIN` and `EMPLOYEE` permissions, inspect global `AuditLog`, and create/download database backups.

### 4. Employee Portal (`/employee`)
- Mobile-friendly dashboard for Field Officers / Medical Representatives.
- Daily check-in / check-out attendance logging.
- View assigned doctor & chemist visits, submit visit reports with feedback, remarks, products detailed, and follow-up dates.
- **Performance Rule**: Only **Approved** visit reports count toward approved daily and monthly performance metrics.

### 5. Technical SEO
- Unique metadata titles, descriptions, canonical URLs, and OpenGraph tags.
- Dynamic `sitemap.xml` (`/sitemap.xml`) including only approved & published products.
- `robots.txt` (`/robots.txt`) excluding `/admin`, `/employee`, `/login`, and `/api/`.
- `Organization` and `Product` JSON-LD structured data.

---

## Local Development Setup

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Visit:
- Public Website: `http://localhost:3000`
- Staff & Admin Login: `http://localhost:3000/login`

### Seeded Initial Accounts (Rotate Passwords Before Production!)
- **Admin** (`/admin`): `admin@usapharma.co.in` / `Admin@UsaPharma2026!`
- **Employees / Field Officers** (`/employee`):
  - `rahul.verma@usapharma.co.in` (`EMP-DDN-01`) / `Employee@UsaPharma2026!`
  - `priya.sharma@usapharma.co.in` (`EMP-DDN-02`) / `Employee@UsaPharma2026!`
  - `arjun.nair@usapharma.co.in` (`EMP-BLR-01`) / `Employee@UsaPharma2026!`
- **Public Viewers**: No login required.

---

## Verification & Testing

```bash
npm run test
npm run lint
npm run build
```

## Documentation
See [docs/DEPLOYMENT_AND_SEO.md](docs/DEPLOYMENT_AND_SEO.md) for commercial deployment, PostgreSQL migration, backups, Google Search Console, GA4 setup, and Version 2 e-commerce expansion architecture.
