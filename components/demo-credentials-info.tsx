"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Info } from "lucide-react";
import { DEMO_ACCOUNTS, type DemoAccount } from "@/lib/demo-credentials";

type DemoCredentialsInfoProps = {
  className?: string;
  showLoginLink?: boolean;
  /** When provided, shows a "Use" action that fills the login form. */
  onUseAccount?: (account: DemoAccount) => void;
};

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be unavailable in some contexts; ignore.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-brand-blue/70 hover:bg-brand-blue/10 hover:text-brand-blue transition-colors"
      aria-label={copied ? "Copied" : "Copy"}
      title={copied ? "Copied" : "Copy"}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

export function DemoCredentialsInfo({
  className = "",
  showLoginLink = false,
  onUseAccount,
}: DemoCredentialsInfoProps) {
  return (
    <div
      className={`rounded-xl border border-brand-blue/20 bg-gradient-to-br from-brand-blue/[0.04] to-brand-cyan/[0.06] p-3.5 space-y-3 ${className}`}
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue">
          <Info className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold text-gray-900">Explore with Pro demo access</p>
          <p className="text-xs text-gray-500 leading-relaxed">
            //Credentials and billing stay locked.//
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {DEMO_ACCOUNTS.map((account) => (
          <div
            key={account.email}
            className="rounded-lg border border-gray-200/80 bg-white/80 px-3 py-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-gray-900">{account.label}</p>
              {onUseAccount && (
                <button
                  type="button"
                  onClick={() => onUseAccount(account)}
                  className="text-[11px] font-semibold text-brand-blue hover:text-brand-blue-dark transition-colors"
                >
                  Use account
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showLoginLink && (
        <p className="text-xs text-gray-500 pt-0.5">
          <Link
            href="/login"
            className="font-semibold text-brand-blue hover:text-brand-blue-dark transition-colors"
          >
            Go to sign in
          </Link>
        </p>
      )}
    </div>
  );
}
