import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getSiteSettings } from "@/lib/site-settings.server";
import { getDefaultSiteName } from "@/lib/brand";
import Script from "next/script";
import { SiteSettingsProvider } from "@/components/site-settings-provider";
import { PublicPathTracker } from "@/components/public-path-tracker";
import { Toaster } from "@/components/ui/toaster";
import FetchAuthGuard from "@/components/fetch-auth-guard";
export const dynamic = 'force-dynamic';
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = await getSiteSettings();

    return {
      title: settings.siteName || getDefaultSiteName(),
      description: settings.siteDescription || "AI-powered customer support chatbot platform",
      keywords: settings.keywords ? settings.keywords.split(',').map(k => k.trim()) : undefined,
      icons: settings.faviconUrl ? {
        icon: settings.faviconUrl,
        shortcut: settings.faviconUrl,
        apple: settings.faviconUrl,
      } : undefined,
    };
  } catch (error) {
    console.error("Error generating metadata:", error);
    return {
      title: getDefaultSiteName(),
      description: "AI-powered customer support chatbot platform",
    };
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let settings;
  try {
    settings = await getSiteSettings();
  } catch (error) {
    console.error("Error fetching site settings in layout:", error);
    // Fallback settings
    settings = {
      siteName: getDefaultSiteName(),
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
      appBaseUrl: null,
      socialMedia: null,
    };
  }

  return (
    <html lang="en" className={plusJakarta.variable}>
      <head>
        {settings.googleAnalyticsId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${settings.googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${settings.googleAnalyticsId}');
              `}
            </Script>
          </>
        )}
      </head>
      <body className={`${plusJakarta.className} bg-background bg-brand-mesh`} suppressHydrationWarning>
        <SiteSettingsProvider initialSettings={settings}>
          <FetchAuthGuard />
          <PublicPathTracker />
          {children}
          <Toaster />
        </SiteSettingsProvider>
      </body>
    </html>
  );
}

