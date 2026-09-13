"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MessageSquare, ArrowRight, Mail, CheckCircle2, KeyRound, Lock } from "lucide-react";
import { FormError } from "@/components/ui/alert";
import { requestJson } from "@/lib/api-errors";
import { siteConfig } from "@/lib/site-settings";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const siteSettings = {
    siteName: siteConfig.siteName,
    logoUrl: siteConfig.logoUrl,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    const { error: apiError } = await requestJson(
      "/api/auth/forgot-password",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      },
      "Failed to send reset email"
    );

    if (apiError) {
      setError(apiError);
    } else {
      setSuccess(true);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-surface-deep flex flex-col justify-between p-4 sm:p-6 md:p-10 relative overflow-hidden text-white">
      {/* Subtle Wave SVG background graphics matching landing page */}
      <div className="absolute inset-0 pointer-events-none opacity-10" aria-hidden>
        <svg className="w-full h-full" viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M-100 180 C 250 80, 450 380, 950 180" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M-100 480 C 350 380, 550 680, 950 480" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      </div>

      {/* Radial Corner Glow */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#436CF4]/15 rounded-full blur-3xl pointer-events-none" aria-hidden />

      {/* Top Header Bar: Site Name Centered */}
      <div className="relative z-10 flex items-center justify-center pt-2 sm:pt-4">
        <Link href="/" className="flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity text-center">
          <Image
            src="/icon.svg"
            alt={siteSettings.siteName}
            width={28}
            height={28}
            className="h-7 w-7 object-contain rounded-md invert"
          />
          <span>{siteSettings.siteName} - Instant Chat Support</span>
        </Link>
      </div>

      {/* Center Container */}
      <div className="w-full max-w-md mx-auto my-auto relative z-10 space-y-6 py-6 sm:py-8">
        
        {/* Red Pill Badge */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-rose-500/10 border border-rose-400/20 text-rose-400 w-fit mx-auto">
            <KeyRound className="h-3.5 w-3.5" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">PASSWORD RECOVERY</span>
          </div>
        </div>

        {/* Main Card */}
        <div className="rounded-[6px] border border-slate-200/90 bg-white p-7 sm:p-9 shadow-2xl space-y-6 text-slate-900">
          <div className="text-center space-y-2">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-[6px] bg-[#436CF4]/10 text-[#436CF4]">
              <Mail className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Reset your password</h2>
            <p className="text-sm text-slate-600">
              {success 
                ? "Check your inbox for password reset instructions."
                : "Enter your registered email address to receive a password reset link."
              }
            </p>
          </div>

          {success ? (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-[6px] p-5 text-center space-y-2">
                <div className="flex justify-center mb-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Reset link dispatched</h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  We sent instructions to <strong className="text-slate-900">{email}</strong>. The link expires in 60 minutes.
                </p>
              </div>
              <div className="space-y-2 text-center">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSuccess(false);
                    setEmail("");
                  }}
                  className="w-full h-10 rounded-[6px] border-slate-200 text-slate-700 text-sm font-semibold hover:bg-blue-50/80 hover:text-primary hover:border-primary/40 transition-colors"
                >
                  Try another email
                </Button>
                <Link href="/login" className="block">
                  <Button variant="ghost" className="w-full h-10 rounded-[6px] text-[#436CF4] hover:text-[#2D4FD6] text-sm font-semibold hover:bg-slate-100">
                    Back to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <FormError>{error}</FormError>}

              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-10 rounded-[6px] border-slate-200 bg-slate-50/50 px-3.5 text-slate-900 text-sm outline-none focus:outline-none focus-visible:bg-white focus-visible:ring-0 focus-visible:border-primary transition-all"
                />
              </div>

              <Button 
                type="submit" 
                disabled={loading}
                className="w-full h-10 text-sm font-semibold rounded-[6px] bg-primary text-white hover:bg-[#2D4FD6] shadow-sm transition-all flex items-center justify-center gap-2 group mt-2" 
              >
                {loading ? "Sending link..." : "Send Reset Link"}
                {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
              </Button>

              <div className="pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
                Remember your password?{" "}
                <Link href="/login" className="font-semibold text-[#436CF4] hover:text-[#2D4FD6] hover:underline transition-colors">
                  Sign in
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="relative z-10 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/60">
        <span>&copy; {new Date().getFullYear()} {siteSettings.siteName}. All rights reserved.</span>
        <span className="inline-flex items-center gap-1.5 text-white/80">
          <Lock className="h-3.5 w-3.5 text-emerald-400" />
          256-bit Encrypted Session
        </span>
      </div>
    </div>
  );
}
