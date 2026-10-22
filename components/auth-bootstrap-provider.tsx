"use client";

import { createContext, useContext, ReactNode } from "react";

const AuthBootstrapContext = createContext<{ appHome: string | null }>({
  appHome: null,
});

/** App home resolved from the auth cookie during the server render. */
export function useAuthBootstrap() {
  return useContext(AuthBootstrapContext);
}

export function AuthBootstrapProvider({
  children,
  initialAppHome,
}: {
  children: ReactNode;
  initialAppHome: string | null;
}) {
  return (
    <AuthBootstrapContext.Provider value={{ appHome: initialAppHome }}>
      {children}
    </AuthBootstrapContext.Provider>
  );
}
