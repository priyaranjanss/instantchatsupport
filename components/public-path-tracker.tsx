"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { recordPublicReturnPath } from "@/lib/auth-navigation";

/** Remembers the last marketing page so auth screens can return there. */
export function PublicPathTracker() {
  const pathname = usePathname();

  useEffect(() => {
    recordPublicReturnPath(pathname);
  }, [pathname]);

  return null;
}
