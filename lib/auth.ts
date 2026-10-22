import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;
export const PASSWORD_MIN_LENGTH = 8;
// bcrypt silently ignores bytes past 72.
export const PASSWORD_MAX_BYTES = 72;

/** Returns an error message, or null when the password is acceptable. */
export function validatePassword(password: unknown): string | null {
  if (typeof password !== "string" || password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  }
  if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    return `Password must be at most ${PASSWORD_MAX_BYTES} bytes`;
  }
  return null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function comparePassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

// JWT_SECRET check - required for security
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error(
    "JWT_SECRET environment variable is required. " +
    "Please set it in your .env file with at least 32 characters."
  );
}

if (JWT_SECRET.length < 32) {
  throw new Error(
    `JWT_SECRET must be at least 32 characters long. ` +
    `Current length: ${JWT_SECRET.length}. ` +
    "Please use a stronger secret key."
  );
}

// Type assertion - safe after runtime check
const SECRET: string = JWT_SECRET;

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  /** User.tokenVersion at issue time; bumping it revokes older tokens. */
  tv?: number;
}

export function generateToken(payload: JWTPayload): string {
  const { userId, email, role, tv } = payload;
  return jwt.sign({ userId, email, role, tv: tv ?? 0 }, SECRET, {
    expiresIn: "7d",
  });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}

export function tokenVersionMatches(
  payload: JWTPayload,
  current: number | null | undefined
) {
  return (payload.tv ?? 0) === (current ?? 0);
}
