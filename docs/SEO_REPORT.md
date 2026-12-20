# Technical SEO & Google Indexing Readiness Report — USA Pharma

## 1. Implemented Technical SEO Checklist

| Check | Status | Details |
| :--- | :--- | :--- |
| Unique page `<title>` & `<meta name="description">` | **PASS** | Configured on `/`, `/about`, `/products`, `/products/[slug]`, `/quality-assurance`, `/contact`, `/privacy-policy` via `buildPageMetadata` |
| Canonical URLs (`<link rel="canonical">`) | **PASS** | Relative canonical paths anchored to `metadataBase` (`NEXT_PUBLIC_SITE_URL`) |
| Open Graph & Twitter/X Cards | **PASS** | `openGraph` (`locale: "en_IN"`) and `twitter` (`summary_large_image`) verified in HTML |
| Favicon & Web App Manifest | **PASS** | `/icon.png` + `/manifest.webmanifest` (`theme_color: "#0A1628"`) |
| `sitemap.xml` | **PASS** | Dynamically lists public static routes + only `APPROVED` & `isPublished` products; excludes private portals |
| `robots.txt` & `X-Robots-Tag` | **PASS** | Disallows `/admin`, `/employee`, `/login`, `/forgot-password`, `/reset-password`, `/activate`, `/health`, `/api/` |
| Schema.org JSON-LD | **PASS** | `Organization` + `WebSite` on `/`; `BreadcrumbList` on all subpages; `Product` on `/products/[slug]` (no fabricated ratings/claims) |
| Server-Side Discoverability | **PASS** | All public pages are Next.js Server Components rendered to full HTML on request (`curl`/Googlebot receives complete copy without JS dependency) |
| Google Search Console & GA4 Hooks | **ACTION REQUIRED** | Ready in `src/app/layout.tsx` (`anonymize_ip: true`); requires real `NEXT_PUBLIC_GSC_VERIFICATION` and `NEXT_PUBLIC_GA_MEASUREMENT_ID` |

## 2. Google Search Console, GA4 & Business Profile Setup Guide
1. **Domain Ownership Verification (GSC):**
   - Prefer **DNS TXT verification** at your domain registrar (`usapharma.co.in` or `usapharma.org`) or HTML tag verification (`NEXT_PUBLIC_GSC_VERIFICATION`).
2. **Sitemap Submission & Coverage Check:**
   - Submit `https://<canonical-domain>/sitemap.xml` in Search Console → **Sitemaps**.
   - Use **URL Inspection** on `/`, `/products`, and `/products/v41-multivitamin-tablet`; confirm `/admin` and `/login` report excluded (`noindex`).
3. **Google Analytics 4 (Privacy-Conscious):**
   - Set `NEXT_PUBLIC_GA_MEASUREMENT_ID="G-..."`; GA4 initializes with `anonymize_ip: true` only when set.
   - Track enquiry conversions on `/contact` (success UI or form submission event).
4. **Google Business Profile:**
   - Eligible for physical Dehradun operations office (`Sahastradhara Road, Dehradun - 248001, Uttarakhand`) and Bangalore head office if staffed and verified via Google postcard/video verification.
5. **Important SEO Caveat:** Technical readiness improves crawlability and eligibility; Google indexing speed and rankings are never guaranteed.
