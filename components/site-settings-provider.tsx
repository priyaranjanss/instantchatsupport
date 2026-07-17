"use client";

import { createContext, useContext, ReactNode } from "react";
import { SiteSettings } from "@/lib/site-settings";

interface SiteSettingsContextType {
  settings: SiteSettings;
}

const SiteSettingsContext = createContext<SiteSettingsContextType | null>(null);

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) {
    throw new Error("useSiteSettings must be used within SiteSettingsProvider");
  }
  return context;
}

interface SiteSettingsProviderProps {
  children: ReactNode;
  initialSettings: SiteSettings;
}

export function SiteSettingsProvider({ 
  children, 
  initialSettings 
}: SiteSettingsProviderProps) {
  return (
    <SiteSettingsContext.Provider value={{ settings: initialSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

