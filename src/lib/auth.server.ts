import { createHmac, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";

export type AuthRole = "builder" | "client" | "user";

export interface AuthSessionPayload {
  userId: string;
  role: AuthRole;
  exp: number;
}

const COOKIE_NAME = "buildbid_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function sessionSecret(): string {
  return process.env["AUTH_SECRET"]?.trim() || "buildbid-dev-session-secret-change-in-production";
}

function sign(encodedPayload: string): string {
  return createHmac("sha256", sessionSecret()).update(encodedPayload).digest("base64url");
}

function encodeToken(payload: AuthSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

function decodeToken(token: string): AuthSessionPayload | null {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!encoded || !sig) return null;

  const expectedSig = sign(encoded);
  const actualBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<AuthSessionPayload>;
    if (
      typeof parsed.userId !== "string" ||
      (parsed.role !== "builder" && parsed.role !== "client" && parsed.role !== "user") ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return { userId: parsed.userId, role: parsed.role, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function setAuthSessionCookie(userId: string, role: AuthRole): void {
  const token = encodeToken({
    userId,
    role,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  });
  setCookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: process.env["NODE_ENV"] === "production",
  });
}

export function clearAuthSessionCookie(): void {
  deleteCookie(COOKIE_NAME, { path: "/" });
}

export function getAuthUserFromCookie(): AuthSessionPayload | null {
  const token = getCookie(COOKIE_NAME);
  if (!token) return null;
  return decodeToken(token);
}

export function getAuthUserFromRequest(request: Request): AuthSessionPayload | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    if (key !== COOKIE_NAME) continue;
    const rawVal = part.slice(eq + 1).trim();
    try {
      return decodeToken(decodeURIComponent(rawVal));
    } catch {
      return decodeToken(rawVal);
    }
  }
  return null;
}
