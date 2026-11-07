import { getPostLoginPath, type PlatformRole } from "@/lib/roles";

export type ClientSession = {
  userId: string;
  email: string;
  name: string | null;
  role: PlatformRole;
};

let sessionPromise: Promise<ClientSession | null> | null = null;

/** Session snapshot from the httpOnly cookie — contains no secrets. */
export function fetchSession(): Promise<ClientSession | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!sessionPromise) {
    sessionPromise = fetch("/api/auth/me", { credentials: "same-origin" })
      .then((res) => {
        if (!res.ok) {
          // A guest check must not stick. Sign-in and email confirmation set the
          // cookie later in the same page, and the next read has to see it.
          sessionPromise = null;
          return null;
        }
        return res.json() as Promise<ClientSession>;
      })
      .catch(() => {
        sessionPromise = null;
        return null;
      });
  }
  return sessionPromise;
}

export function clearSessionCache() {
  sessionPromise = null;
}

export async function getClientPostLoginPath(): Promise<string | null> {
  const session = await fetchSession();
  if (!session) return null;
  return getPostLoginPath(session.role);
}
