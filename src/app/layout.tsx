import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { MotionProvider } from "@/components/MotionPrimitives";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://usapharma.co.in";
const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const gscCode = process.env.NEXT_PUBLIC_GSC_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "USA Pharma | Innovative Medicinal Preparations — Dehradun & Bangalore",
    template: "%s | USA Pharma",
  },
  description:
    "USA Pharma — Complementing Your Healing Touch. Verified pharmaceutical and nutraceutical preparations from Dehradun, Uttarakhand and Head Office Bangalore.",
  keywords: [
    "USA Pharma",
    "USA Pharma Dehradun",
    "USA Pharma Products",
    "V41 Multivitamin Tablet",
    "DOLR-PRO Capsule",
    "CACJO-GOLD Tablet",
    "IDN PLUS LT Syrup",
    "IDN PLUS Tablet",
    "V41-BOSTR Syrup",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "USA Pharma",
    title: "USA Pharma | Innovative Medicinal Preparations",
    description:
      "Verified pharmaceutical and nutraceutical products by USA Pharma (Dehradun & Bangalore).",
    images: [{ url: "/images/brand/usa-pharma-logo.png", alt: "USA Pharma Logo" }],
  },
  verification: gscCode ? { google: gscCode } : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-[#FAFBFD] text-[#0A1628] antialiased">
        <MotionProvider>{children}</MotionProvider>
        {gaId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
