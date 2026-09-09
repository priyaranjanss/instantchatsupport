"use client";

import { Loader2 } from "lucide-react";

interface LoadingSpinnerProps {
  label?: string;
  className?: string;
}

export function LoadingSpinner({
  label,
  className = "",
}: LoadingSpinnerProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-16 px-4 bg-card border border-border rounded-xl shadow-2xs ${className}`}>
      <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
      {label && <p className="text-xs font-semibold text-muted-foreground tracking-widest uppercase animate-pulse">{label}</p>}
    </div>
  );
}
