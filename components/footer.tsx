"use client";

import Link from "next/link";
import Image from "next/image";
import {
  MessageSquare,
  Facebook,
  Instagram,
  Linkedin,
} from "lucide-react";
import { siteConfig } from "@/lib/site-settings";

const sitemapLinks = [
  { href: "/", label: "Home" },
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];

const socialLinks = [
  {
    key: "facebook" as const,
    label: "Facebook",
    icon: Facebook,
    className: "footer-social footer-social-facebook",
  },
  {
    key: "twitter" as const,
    label: "X",
    icon: (props: any) => (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={props.className || "h-4 w-4"} fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
    className: "footer-social footer-social-twitter",
  },
  {
    key: "instagram" as const,
    label: "Instagram",
    icon: Instagram,
    className: "footer-social footer-social-instagram",
  },
  {
    key: "linkedin" as const,
    label: "LinkedIn",
    icon: Linkedin,
    className: "footer-social footer-social-linkedin",
  },
];

export default function Footer() {
  const socialMedia = siteConfig.socialMedia || {};
  const siteName = process.env.NEXT_PUBLIC_FOOTER_NAME || siteConfig.siteName;
  const logoUrl = siteConfig.logoUrl;
  const year = new Date().getFullYear();
  const visibleSocial = socialLinks.filter((link) => socialMedia[link.key]);

  return (
    <footer className="footer-bg relative z-10 py-8 px-4 border-t border-white/10">
      <div className="container mx-auto max-w-7xl">
        {/* Brand + nav row */}
        <div className="flex flex-col md:flex-row md:items-center gap-6 md:gap-8 mb-6 justify-between">
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            {logoUrl ? (
              <>
                <div className="relative h-7 w-auto flex-shrink-0">
                  <Image
                    src={logoUrl}
                    alt={siteName}
                    width={120}
                    height={28}
                    className="h-7 w-auto object-contain brightness-0 invert"
                  />
                </div>
                <span className="text-base font-bold text-white tracking-tight">
                  ICS - Instant Chat Support
                </span>
              </>
            ) : (
              <>
                <Image
                  src="/icon.svg"
                  alt={siteName}
                  width={28}
                  height={28}
                  className="h-7 w-7 object-contain rounded-md transition-transform duration-300 group-hover:scale-105 invert"
                />
                <span className="text-base font-bold text-white tracking-tight">
                  ICS - Instant Chat Support
                </span>
              </>
            )}
          </Link>

          <div className="flex-1">
            <nav className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
              {sitemapLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm font-medium text-blue-100/80 hover:text-white transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Social icons */}
          {visibleSocial.length > 0 && (
            <div className="flex gap-3 shrink-0">
              {visibleSocial.map(({ key, label, icon: Icon, className }) => (
                <a
                  key={key}
                  href={socialMedia[key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${className} rounded-md`}
                  aria-label={label}
                >
                  <Icon />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 pt-5">
          <div className="flex flex-col md:flex-row justify-between items-center gap-3">
            <p className="text-xs text-blue-200/70">
              {siteConfig.copyright ||
                `© ${year} ${siteName || "ICS"}. All rights reserved.`}
            </p>
            <div className="flex flex-wrap gap-4 text-xs">
              <Link
                href="/privacy-policy"
                className="text-blue-200/70 hover:text-white transition-colors"
              >
                Privacy Policy
              </Link>
              <span className="text-blue-300/40">•</span>
              <Link
                href="/terms-of-service"
                className="text-blue-200/70 hover:text-white transition-colors"
              >
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
