import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { MotionProvider } from "@/components/MotionPrimitives";
import { getSiteUrl } from "@/lib/env";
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

const siteUrl = getSiteUrl();
const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const gscCode = process.env.NEXT_PUBLIC_GSC_VERIFICATION;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A1628",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "USA Pharma | Verified Medicinal Preparations",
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
    "V41-BOSTR Sugar Free Syrup",
    "IDN PLUS Multi Digestive Enzyme Tablets",
    "IDN PLUS LT Liver Tonic",
    "LTOP-MAX Tablet",
    "LTOP-MAX Fever Syrup",
    "CACJO-GOLD Women Syrup",
  ],
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  alternates: {
    canonical: `${siteUrl}/`,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: `${siteUrl}/`,
    siteName: "USA Pharma",
    title: "USA Pharma | Verified Medicinal Preparations",
    description:
      "Verified pharmaceutical and nutraceutical products by USA Pharma (Dehradun & Bangalore).",
    images: [
      {
        url: `${siteUrl}/images/brand/usa-pharma-og.png`,
        secureUrl: `${siteUrl}/images/brand/usa-pharma-og.png`,
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "USA Pharma — Verified Medicinal Preparations",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "USA Pharma | Verified Medicinal Preparations",
    description:
      "Verified pharmaceutical and nutraceutical products by USA Pharma (Dehradun & Bangalore).",
    images: [`${siteUrl}/images/brand/usa-pharma-og.png`],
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
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}', { anonymize_ip: true });`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
