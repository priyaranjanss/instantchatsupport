import { cookies } from "next/headers";
import { verifyHs256Jwt } from "@/lib/edge-jwt";
import { AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import { getPostLoginPath } from "@/lib/roles";

/**
 * Same verification the middleware does (signature + exp, no DB read), so the
 * server render and the route guard agree on who is signed in.
 */
export async function getServerAppHomePath(): Promise<string | null> {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return null;

  const session = await verifyHs256Jwt(token, secret);
  return session?.role ? getPostLoginPath(session.role) : null;
}
