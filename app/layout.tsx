import "./globals.css";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getCachedSiteSettings } from "@/lib/site-settings.server";
import Script from "next/script";
import { SiteSettingsProvider } from "@/components/site-settings-provider";
import { PublicPathTracker } from "@/components/public-path-tracker";
import { Toaster } from "@/components/ui/toaster";
import { AppDialogHost } from "@/components/ui/app-dialog";
import FetchAuthGuard from "@/components/fetch-auth-guard";
import { OG_IMAGE, SITE_NAME, siteOrigin } from "@/lib/seo";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  adjustFontFallback: true,
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  adjustFontFallback: true,
});

export async function generateMetadata(): Promise<Metadata> {
  let settings;
  try {
    settings = await getCachedSiteSettings();
  } catch {
    // Fallback if settings fetch fails
  }

  const customFavicon = settings?.faviconUrl;

  const origin = siteOrigin();

  return {
    metadataBase: new URL(origin),
    title: {
      default: SITE_NAME,
      template: `%s | ${SITE_NAME}`,
    },
    description: "AI chatbot for your website, trained on your own content, with a shared inbox, human handoff, and lead capture.",
    applicationName: SITE_NAME,
    // Search Console / Bing Webmaster ownership tags, set per deployment.
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_IN",
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
    icons: customFavicon
      ? { icon: customFavicon }
      : {
        icon: [
          { url: "/favicon/favicon-96x96.png", sizes: "96x96", type: "image/png" },
          { url: "/favicon/favicon.svg", type: "image/svg+xml" },
          { url: "/favicon/favicon.ico" },
        ],
        shortcut: "/favicon/favicon.ico",
        apple: [
          { url: "/favicon/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
        ],
      },
    manifest: "/favicon/site.webmanifest",
    appleWebApp: {
      title: "ICS",
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let settings;
  try {
    settings = await getCachedSiteSettings();
  } catch {
    settings = {
      siteName: "ICS",
      siteDescription: "AI-powered customer support platform",
      keywords: "",
      googleAnalyticsId: null,
      logoUrl: null,
      faviconUrl: null,
      copyright: null,
      contactEmail: null,
      contactPhone: null,
      contactAddress: null,
      contactWebsite: null,
      socialMedia: null,
    };
  }

  return (
    <html lang="en-IN" suppressHydrationWarning data-scroll-behavior="smooth" className={`${geist.variable} ${geistMono.variable}`}>
      <head>
        {(() => {
          const raw = process.env.NEXT_PUBLIC_GA_ID || settings.googleAnalyticsId || "";
          const gaId = /^G-[A-Z0-9]+$/i.test(raw) ? raw : "";
          if (!gaId) return null;
          return (
            <>
              <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
              <Script id="google-analytics" strategy="afterInteractive">
                {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}');
              `}
              </Script>
            </>
          );
        })()}
      </head>
      <body
        className={`${geist.className} bg-background`}
        suppressHydrationWarning
      >
        <SiteSettingsProvider initialSettings={settings}>
          <FetchAuthGuard />
          <PublicPathTracker />
          {children}
          <Toaster />
          <AppDialogHost />
        </SiteSettingsProvider>
      </body>
    </html>
  );
}
