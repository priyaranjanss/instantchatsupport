import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

// JWT_SECRET kontrolü - güvenlik için zorunlu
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

// Type assertion - runtime'da kontrol ettikten sonra güvenli
const SECRET: string = JWT_SECRET;

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}





