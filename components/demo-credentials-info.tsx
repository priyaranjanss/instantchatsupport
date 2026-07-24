"use client";

import Link from "next/link";
import { Info } from "lucide-react";
import { DEMO_ACCOUNT, type DemoAccount } from "@/lib/demo-credentials";

type DemoCredentialsInfoProps = {
  className?: string;
  showLoginLink?: boolean;
  onUseAccount?: (account: DemoAccount) => void;
};

export function DemoCredentialsInfo({
  className = "",
  showLoginLink = false,
  onUseAccount,
}: DemoCredentialsInfoProps) {
  const account: DemoAccount = DEMO_ACCOUNT ?? {
    label: "Admin Demo",
    email: "admin@demo.com",
    password: "admin123",
    plan: "ENTERPRISE",
  };

  return (
    <div
      className={`rounded-xl border border-brand-blue/20 bg-gradient-to-br from-brand-blue/[0.04] to-brand-cyan/[0.06] p-3.5 space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-blue/10 text-brand-blue">
            <Info className="h-3.5 w-3.5" />
          </span>
          <p className="text-sm font-semibold text-gray-900">Demo Admin Dashboard</p>
        </div>
        {onUseAccount && (
          <button
            type="button"
            onClick={() => onUseAccount(account)}
            className="shrink-0 text-xs font-semibold text-brand-blue hover:text-brand-blue-dark transition-colors"
          >
            Use account
          </button>
        )}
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
