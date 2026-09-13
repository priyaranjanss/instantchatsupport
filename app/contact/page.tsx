"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Mail,
  Phone,
  MapPin,
  Facebook,
  Instagram,
  Linkedin,
  Sparkles,
  Send,
  CheckCircle2,
} from "lucide-react";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { contactPageContent } from "@/lib/contact-page-content";

export default function ContactPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  useEffect(() => {
    setIsVisible(true);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);
  };

  const contactCards = [
    {
      title: "Email Support",
      description: "Get back to you within 24 hours on business days.",
      value: contactPageContent.email,
      href: `mailto:${contactPageContent.email}`,
      icon: Mail,
    },
    {
      title: "Phone Support",
      description: "Speak directly with our team during business hours.",
      value: contactPageContent.phone,
      href: `tel:${contactPageContent.phone}`,
      icon: Phone,
    },
    {
      title: "Office Headquarters",
      description: "Find us at our main location.",
      value: contactPageContent.address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contactPageContent.address)}`,
      icon: MapPin,
    },
  ];

  const socialLinks = [
    { label: "Facebook", href: "https://facebook.com", icon: Facebook },
    {
      label: "X",
      href: "https://x.com",
      icon: (props: any) => (
        <svg viewBox="0 0 24 24" aria-hidden="true" className={props.className} fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    { label: "Instagram", href: "https://instagram.com", icon: Instagram },
    { label: "LinkedIn", href: "https://linkedin.com", icon: Linkedin },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <PublicHeader />

      {/* Hero Section — bg-surface-deep matching Landing Page */}
      <section className="relative bg-surface-deep text-white py-16 lg:py-20 overflow-hidden">
        {/* Subtle Curved Wave SVG Background Lines */}
        <div className="absolute inset-0 pointer-events-none opacity-10" aria-hidden>
          <svg className="w-full h-full" viewBox="0 0 1440 600" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M-100 200 C 300 100, 600 400, 1500 200" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M-100 450 C 400 350, 700 650, 1500 450" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
        </div>

        <div className="container mx-auto px-4 relative z-10 max-w-5xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[6px] bg-white/10 border border-white/15 text-white backdrop-blur-sm mx-auto">
            <Sparkles className="h-3.5 w-3.5 text-[#436CF4]" />
            <span className="text-xs font-semibold uppercase tracking-wider">Get In Touch</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white leading-tight">
            We&apos;re Here to Help You Succeed
          </h1>

          <p className="text-xs text-white/80 max-w-2xl mx-auto leading-relaxed">
            Have questions about our AI chatbot platform, custom pricing, or enterprise features? Drop us a line.
          </p>
        </div>
      </section>

      {/* Contact Cards & Form Container */}
      <section className="relative py-14 px-4 flex-1">
        <div className="container mx-auto max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            {/* Left Column: Contact info & Socials */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Contact Information
                </h2>
                <p className="text-xs text-slate-600">
                  Reach out through any of our channels below or fill out the enquiry form.
                </p>
              </div>

              {/* Info Cards */}
              <div className="space-y-3.5">
                {contactCards.map(({ title, description, value, href, icon: Icon }) => (
                  <a
                    key={value}
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="flex items-center justify-between p-5 rounded-[6px] border border-slate-200/90 bg-white shadow-sm hover:border-[#2D4FD6]/50 transition-all group"
                  >
                    <div className="flex items-start gap-4 min-w-0 pr-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#436CF4]/10 text-[#436CF4] shrink-0 mt-0.5">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</h3>
                        <div className="text-sm font-bold text-slate-900 group-hover:text-[#2D4FD6] transition-colors truncate">
                          {value}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{description}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#2D4FD6] group-hover:translate-x-1 transition-all shrink-0 self-center" />
                  </a>
                ))}
              </div>

              {/* Social Links */}
              <div className="pt-4 border-t border-slate-200/80 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Connect with us</h3>
                <div className="grid grid-cols-2 gap-2">
                  {socialLinks.map(({ label, href, icon: Icon }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-[6px] border border-slate-200/90 bg-white text-xs font-semibold text-slate-700 hover:border-[#2D4FD6]/50 hover:text-[#2D4FD6] transition-all shadow-sm group"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-3.5 w-3.5 text-[#436CF4] shrink-0" />
                        <span className="truncate">{label}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#2D4FD6] group-hover:translate-x-1 transition-all shrink-0 ml-1" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Contact Form */}
            <div className="lg:col-span-7">
              <div className="rounded-[6px] border border-slate-200/90 bg-white p-7 sm:p-9 shadow-sm space-y-6">
                <div className="space-y-1.5">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    Send Us a Message
                  </h2>
                  <p className="text-xs text-slate-600">
                    Fill out the details below and we will get back to you within 24 hours.
                  </p>
                </div>

                {formSubmitted ? (
                  <div className="rounded-[6px] border border-emerald-200 bg-emerald-50/50 p-6 text-center space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">Message Sent Successfully!</h3>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Thank you for reaching out. A member of our team will review your inquiry and get back to you shortly.
                    </p>
                    <Button
                      onClick={() => setFormSubmitted(false)}
                      variant="outline"
                      className="h-9 px-4 rounded-[6px] text-xs font-semibold border-slate-200 text-slate-700 hover:bg-white mt-2"
                    >
                      Send Another Message
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="name" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                          Your Name
                        </Label>
                        <Input
                          id="name"
                          type="text"
                          placeholder="John Doe"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          required
                          className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                          Email Address
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="name@company.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          required
                          className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="subject" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                        Subject
                      </Label>
                      <Input
                        id="subject"
                        type="text"
                        placeholder="How can we help you?"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        required
                        className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="message" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                        Message
                      </Label>
                      <textarea
                        id="message"
                        rows={4}
                        placeholder="Tell us more about your project or question..."
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        required
                        className="w-full rounded-[6px] border border-slate-200 bg-slate-50/50 p-3 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary outline-none transition-all resize-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-sm transition-all flex items-center justify-center gap-2 group mt-2"
                    >
                      <span>Send Message</span>
                      <Send className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
