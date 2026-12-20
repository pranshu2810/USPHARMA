# Performance Optimization Report — USA Pharma

## 1. Observed Production Bundle Metrics (`npm run build`)

| Route | Route JS Size | First Load JS | Optimization Notes |
| :--- | :--- | :--- | :--- |
| `/` (Homepage) | **3.55 kB** | **174 kB** | Reduced from `144 kB` / `314 kB` (**-44.6% First Load JS**) via lazy `next/dynamic` loading of Three.js in `HomeMolecularStage.tsx` |
| `/about` | 2.38 kB | 173 kB | Server-rendered HTML + shared Framer Motion chunk |
| `/products` | 4.66 kB | 175 kB | Server-fetched catalog + client-side filtering/sorting |
| `/products/[slug]` | 2.38 kB | 173 kB | Server-rendered composition tables |
| `/quality-assurance` | 2.38 kB | 173 kB | Server-rendered public governance page |
| `/contact` | 4.96 kB | 176 kB | Server-rendered offices + client `EnquiryForm` |
| `/privacy-policy` | 2.38 kB | 173 kB | Server-rendered DPDP policy |
| Shared Core Chunk | — | 103 kB | Shared React 19 / Next.js runtime across routes |

## 2. Implemented Performance Techniques
- **Lazy Three.js Loading (`ssr: false`)**: Keeps `three` out of the critical initial homepage JS payload and pauses WebGL rendering automatically via `IntersectionObserver` when scrolled off-screen.
- **Image Optimization (`next.config.ts`)**: Enabled modern `["image/avif", "image/webp"]` output via `next/image` with explicit dimensions and `priority` only on above-the-fold hero/detail images.
- **Font Optimization (`layout.tsx`)**: `next/font/google` (`Inter`, `Plus_Jakarta_Sans`, `JetBrains_Mono`) with `display: "swap"`.
- **Compression & Asset Caching**: `Caddyfile` configures `encode gzip zstd`; `/api/files/[filename]` sets immutable `max-age=31536000`.

## 3. Core Web Vitals Verification Status
- **Bundle & SSR Response Time:** **PASS** (Next.js production build & live local responses verified).
- **Field / Lab Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`):** **NOT TESTED** (run Google PageSpeed Insights / Lighthouse against the deployed HTTPS URL after hosting).
