# Production Launch Approval Checklist — USA Pharma

| Item | Status | Owner |
| :--- | :--- | :--- |
| Confirm canonical domain (`usapharma.co.in` vs `usapharma.org`) | **ACTION REQUIRED** | Business Owner |
| Confirm whether `/services` page is required & supply verified copy | **ACTION REQUIRED** | Business Owner |
| Review Privacy Policy & DPDP Act compliance with legal counsel | **ACTION REQUIRED** | Business Owner / Legal |
| Provision PostgreSQL 16 + generate fresh `AUTH_TOKEN_SECRET` (`openssl rand -hex 32`) | **ACTION REQUIRED** | DevOps / Owner |
| Configure `RESEND_API_KEY` (or SMTP) + verify `SPF`, `DKIM`, `DMARC` DNS records | **ACTION REQUIRED** | DevOps / Owner |
| Bootstrap real Admin account & remove/avoid any dev seed credentials | **ACTION REQUIRED** | DevOps / Owner |
| Verify TLS HTTPS (`FORCE_SECURE_COOKIES="true"`, `FORCE_STRICT_SECRETS="true"`) | **ACTION REQUIRED** | DevOps / Owner |
| Submit `sitemap.xml` in Google Search Console & set GA4 ID if needed | **ACTION REQUIRED** | Owner / SEO |
| Run Lighthouse / PageSpeed Insights & PostgreSQL restore drill on live server | **NOT TESTED** | DevOps |
| Automated unit/security tests (`10/10`), `tsc`, `next build` (35 routes), live E2E HTTP audit | **PASS** | Engineering |
