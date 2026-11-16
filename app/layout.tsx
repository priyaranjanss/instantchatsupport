import "./globals.css";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getSiteSettings } from "@/lib/site-settings.server";
import Script from "next/script";
import { SiteSettingsProvider } from "@/components/site-settings-provider";
import { AuthBootstrapProvider } from "@/components/auth-bootstrap-provider";
import { getServerAppHomePath } from "@/lib/auth-session.server";
import { PublicPathTracker } from "@/components/public-path-tracker";
import { Toaster } from "@/components/ui/toaster";
import { AppDialogHost } from "@/components/ui/app-dialog";
import FetchAuthGuard from "@/components/fetch-auth-guard";
import { getAppUrl } from "@/lib/app-url";

function metadataOrigin() {
  let raw = "https://instantchatsupport.vercel.app";
  try {
    raw = getAppUrl();
  } catch {
    // Metadata still needs an absolute origin when the env var is missing at build time.
  }
  try {
    const url = new URL(raw);
    const host = url.hostname;
    const local = host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".local");
    if (!local && url.protocol === "http:") url.protocol = "https:";
    return url.origin;
  } catch {
    return "https://instantchatsupport.vercel.app";
  }
}

export const dynamic = "force-dynamic";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export async function generateMetadata(): Promise<Metadata> {
  let settings;
  try {
    settings = await getSiteSettings();
  } catch {
    // Fallback if settings fetch fails
  }

  const customFavicon = settings?.faviconUrl;

  const origin = metadataOrigin();

  return {
    metadataBase: new URL(origin),
    title: {
      default: "Instant Chat Support",
      template: "%s",
    },
    description: "AI chatbots, a shared inbox, and lead capture for customer support teams.",
    alternates: { canonical: "./" },
    openGraph: {
      type: "website",
      siteName: "Instant Chat Support",
      locale: "en_US",
    },
    twitter: { card: "summary" },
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

  const appHome = await getServerAppHomePath();

  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${geist.variable} ${geistMono.variable}`}>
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
      <body
        className={`${geist.className} bg-background`}
        suppressHydrationWarning
      >
        <SiteSettingsProvider initialSettings={settings}>
          <AuthBootstrapProvider initialAppHome={appHome}>
            <FetchAuthGuard />
            <PublicPathTracker />
            {children}
            <Toaster />
            <AppDialogHost />
            <Script
              src="https://instantchatsupport.vercel.app/widget.js"
              strategy="afterInteractive"
              data-chatbot-id="cmw9co3bt0001l907w16x5df4"
              // data-chatbot-id="cmuv3haur0009ih4o02ces9l7"
            />
          </AuthBootstrapProvider>
        </SiteSettingsProvider>
      </body>
    </html>
  );
}
