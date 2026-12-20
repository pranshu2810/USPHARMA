# Accessibility & Responsive Design Report — USA Pharma

Target standard: **WCAG 2.2 AA** across mobile, tablet, and desktop viewports.

| Check | Status | Details |
| :--- | :--- | :--- |
| Skip-to-Main Navigation Link | **PASS** | Added accessible `"Skip to main content"` link in `PublicHeader.tsx` targeting `#main-content` across all public pages |
| Visible Keyboard Focus Indicators | **PASS** | Global `:focus-visible` `2px solid #1d4ed8` (`outline-offset: 2px`) rule added in `src/app/globals.css` |
| Explicit Form Labels & Error Alerts | **PASS** | Paired `htmlFor` + `id` attributes and `role="alert"` error banners in `EnquiryForm.tsx`; labeled inputs in auth forms |
| Semantic Heading Hierarchy & Landmarks | **PASS** | `<header>`, `<nav aria-label>`, `<main id="main-content">`, `<footer>`, single `<h1>` per page |
| Image `alt` Attributes | **PASS** | Descriptive `alt` text on brand logos and every product image |
| Reduced Motion Preference (`prefers-reduced-motion`) | **PASS** | Global `<MotionConfig reducedMotion="user">` + Three.js `matchMedia("(prefers-reduced-motion: reduce)")` static render |
| Automated Screen-Reader / Browser Contrast Audit (axe / Lighthouse) | **NOT TESTED** | Code structure verified; run browser Lighthouse / axe DevTools pass on deployed URL before launch |
