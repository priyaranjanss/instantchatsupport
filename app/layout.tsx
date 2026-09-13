import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getSiteSettings } from "@/lib/site-settings.server";
import { getDefaultSiteName } from "@/lib/brand";
import Script from "next/script";
import { SiteSettingsProvider } from "@/components/site-settings-provider";
import { PublicPathTracker } from "@/components/public-path-tracker";
import { SiteChatWidget } from "@/components/site-chat-widget";
import { Toaster } from "@/components/ui/toaster";
import FetchAuthGuard from "@/components/fetch-auth-guard";
export const dynamic = 'force-dynamic';
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

export async function generateMetadata(): Promise<Metadata> {
  const tabName = process.env.NEXT_PUBLIC_TAB_NAME || getDefaultSiteName();
  let settings;
  try {
    settings = await getSiteSettings();
  } catch (error) {
    // Fallback if settings fetch fails
  }

  const title = settings?.siteName || tabName;
  const description = settings?.siteDescription || "AI-powered customer support chatbot platform";
  const customFavicon = settings?.faviconUrl;

  return {
    title,
    description,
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
          <SiteChatWidget />
        </SiteSettingsProvider>
      </body>
    </html>
  );
}

