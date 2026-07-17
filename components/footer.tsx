"use client";

import Link from "next/link";
import Image from "next/image";
import { 
  MessageSquare, 
  Mail, 
  Phone, 
  MapPin,
  Facebook,
  Twitter,
  Instagram,
  Linkedin
} from "lucide-react";
import { useSiteSettings } from "@/components/site-settings-provider";

export default function Footer() {
  const { settings: siteSettings } = useSiteSettings();
  const socialMedia = siteSettings.socialMedia || {};
  const siteName = siteSettings.siteName || "ChatFlow";
  const logoUrl = siteSettings.logoUrl;

  return (
    <footer className="footer-dark py-16 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* Brand & Contact */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-6 group">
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
                  <span className="text-2xl font-bold text-white">
                    {siteName}
                  </span>
                </>
              ) : (
                <>
                  <MessageSquare className="h-7 w-7 text-brand-cyan transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" />
                  <span className="text-2xl font-bold text-white">{siteName}</span>
                </>
              )}
            </Link>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
              {siteSettings.siteDescription || "AI-powered customer support platform that helps businesses grow and succeed."}
            </p>
            <div className="space-y-3">
              {siteSettings.contactAddress && (
                <div className="flex items-start gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-brand-cyan" />
                  <p className="whitespace-pre-line">{siteSettings.contactAddress}</p>
                </div>
              )}
              {siteSettings.contactPhone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-brand-cyan shrink-0" />
                  <a href={`tel:${siteSettings.contactPhone}`} className="text-muted-foreground hover:text-brand-cyan transition-colors">
                    {siteSettings.contactPhone}
                  </a>
                </div>
              )}
              {siteSettings.contactEmail && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-brand-cyan shrink-0" />
                  <a href={`mailto:${siteSettings.contactEmail}`} className="text-muted-foreground hover:text-brand-cyan transition-colors">
                    {siteSettings.contactEmail}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Sitemap */}
          <div>
            <h4 className="font-semibold mb-4 text-base text-white">Sitemap</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/" className="text-muted-foreground hover:text-brand-cyan transition-colors flex items-center gap-2 group">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-green">›</span>
                  <span>Home</span>
                </Link>
              </li>
              <li>
                <Link href="/features" className="text-muted-foreground hover:text-brand-cyan transition-colors flex items-center gap-2 group">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-green">›</span>
                  <span>Features</span>
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-muted-foreground hover:text-brand-cyan transition-colors flex items-center gap-2 group">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-green">›</span>
                  <span>Pricing</span>
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-muted-foreground hover:text-brand-cyan transition-colors flex items-center gap-2 group">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-green">›</span>
                  <span>Contact</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold mb-4 text-base text-white">Company</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/privacy-policy" className="text-muted-foreground hover:text-brand-cyan transition-colors flex items-center gap-2 group">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-green">›</span>
                  <span>Privacy Policy</span>
                </Link>
              </li>
              <li>
                <Link href="/terms-of-service" className="text-muted-foreground hover:text-brand-cyan transition-colors flex items-center gap-2 group">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-green">›</span>
                  <span>Terms of Service</span>
                </Link>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-brand-cyan transition-colors flex items-center gap-2 group">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-green">›</span>
                  <span>Support</span>
                </a>
              </li>
              <li>
                <a href="#" className="text-muted-foreground hover:text-brand-cyan transition-colors flex items-center gap-2 group">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-green">›</span>
                  <span>Documentation</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h4 className="font-semibold mb-4 text-base text-white">Connect With Us</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Follow us on social media for updates, news, and insights.
            </p>
            <div className="flex flex-wrap gap-3">
              {socialMedia.facebook && (
                <a
                  href={socialMedia.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-blue/90 hover:bg-brand-blue text-white transition-all hover:scale-105 shadow-md group"
                  aria-label="Facebook"
                >
                  <Facebook className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">Facebook</span>
                </a>
              )}
              {socialMedia.twitter && (
                <a
                  href={socialMedia.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-cyan/90 hover:bg-brand-cyan text-white transition-all hover:scale-105 shadow-md group"
                  aria-label="Twitter"
                >
                  <Twitter className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">Twitter</span>
                </a>
              )}
              {socialMedia.instagram && (
                <a
                  href={socialMedia.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-br from-brand-purple to-brand-orange hover:opacity-90 text-white transition-all hover:scale-105 shadow-md group"
                  aria-label="Instagram"
                >
                  <Instagram className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">Instagram</span>
                </a>
              )}
              {socialMedia.linkedin && (
                <a
                  href={socialMedia.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-teal hover:bg-brand-teal/90 text-white transition-all hover:scale-105 shadow-md group"
                  aria-label="LinkedIn"
                >
                  <Linkedin className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">LinkedIn</span>
                </a>
              )}
            </div>
            {(!socialMedia.facebook && !socialMedia.twitter && !socialMedia.instagram && !socialMedia.linkedin) && (
              <p className="text-xs text-muted-foreground mt-4">
                Social media links will appear here once configured in admin settings.
              </p>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-sm text-muted-foreground">
              <p>{siteSettings.copyright || `© ${new Date().getFullYear()} ${siteSettings.siteName || "ChatFlow"}. All rights reserved.`}</p>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <Link href="/privacy-policy" className="text-muted-foreground hover:text-brand-cyan transition-colors">
                Privacy Policy
              </Link>
              <span className="text-white/30">•</span>
              <Link href="/terms-of-service" className="text-muted-foreground hover:text-brand-cyan transition-colors">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
