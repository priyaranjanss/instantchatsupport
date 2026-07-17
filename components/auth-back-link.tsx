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
        "inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-brand-blue",
        className
      )}
    >
      <ArrowLeft className="h-4 w-4 shrink-0" />
      {label}
    </Link>
  );
}
