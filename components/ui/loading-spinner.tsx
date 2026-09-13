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
    <div className={`flex flex-col items-center justify-center py-16 px-4 bg-card border border-border rounded-xl shadow-2xs ${className}`}>
      <SpinnerIcon className="h-8 w-8 animate-spin text-primary mb-3" />
      {label && <p className="text-xs font-semibold text-muted-foreground tracking-widest uppercase animate-pulse">{label}</p>}
    </div>
  );
}
