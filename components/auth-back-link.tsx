"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { getPublicReturnPath } from "@/lib/auth-navigation";
import { cn } from "@/lib/utils";

type AuthBackLinkProps = {
  className?: string;
  label?: string;
};

export function AuthBackLink({
  className,
  label = "Back to website",
}: AuthBackLinkProps) {
  const [returnPath, setReturnPath] = useState("/");

  useEffect(() => {
    setReturnPath(getPublicReturnPath());
  }, []);

  return (
    <Link
      href={returnPath}
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all bg-white/10 text-white hover:bg-white/20 border border-white/15 backdrop-blur-sm shadow-sm group",
        className
      )}
    >
      <ArrowLeft className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-x-0.5" />
      {label}
    </Link>
  );
}
