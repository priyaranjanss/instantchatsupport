"use client";

import { Loader2 } from "lucide-react";
import type { ElementType } from "react";

interface LoadingSpinnerProps {
  label?: string;
  className?: string;
  icon?: ElementType;
}

export function LoadingSpinner({
  label,
  className = "",
  icon: Icon,
}: LoadingSpinnerProps) {
  const SpinnerIcon = Icon || Loader2;
  return (
    <div className={`flex flex-col items-center justify-center gap-3 px-4 py-16 ${className}`}>
      <SpinnerIcon className="h-5 w-5 animate-spin text-muted-foreground" />
      {label && <p className="text-sm text-muted-foreground">{label}</p>}
    </div>
  );
}
