import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, getRequestHeader, setCookie } from "@tanstack/react-start/server";
import {
  PORTAL_SCOPE_HEADER,
  SESSION_TOKEN_HEADER,
  TAB_SESSION_MODE_HEADER,
  type AuthRole,
} from "./tab-session";

export type { AuthRole };
export { PORTAL_SCOPE_HEADER, SESSION_TOKEN_HEADER };

export interface AuthSessionPayload {
  userId: string;
  role: AuthRole;
  exp: number;
  jti?: string;
}

const LEGACY_COOKIE_NAME = "buildbid_session";
const ROLE_COOKIE_NAMES: Record<AuthRole, string> = {
  builder: "buildbid_session_builder",
  client: "buildbid_session_client",
  user: "buildbid_session_user",
};
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function sessionSecret(): string {
  return process.env["AUTH_SECRET"]?.trim() || "buildbid-dev-session-secret-change-in-production";
}

function sign(encodedPayload: string): string {
  return createHmac("sha256", sessionSecret()).update(encodedPayload).digest("base64url");
}

export function encodeToken(payload: AuthSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function decodeToken(token: string): AuthSessionPayload | null {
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
    return {
      userId: parsed.userId,
      role: parsed.role,
      exp: parsed.exp,
      ...(typeof parsed.jti === "string" ? { jti: parsed.jti } : {}),
    };
  } catch {
    return null;
  }
}

export function issueAuthSessionToken(userId: string, role: AuthRole): string {
  return encodeToken({
    userId,
    role,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
    jti: randomUUID(),
  });
}

export function setAuthSessionCookie(userId: string, role: AuthRole): string {
  const token = issueAuthSessionToken(userId, role);
  setCookie(ROLE_COOKIE_NAMES[role], token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: process.env["NODE_ENV"] === "production",
  });
  return token;
}

export function clearAuthSessionCookie(role?: AuthRole | null): void {
  if (role) {
    deleteCookie(ROLE_COOKIE_NAMES[role], { path: "/" });
    return;
  }
  for (const r of ["builder", "client", "user"] as const) {
    deleteCookie(ROLE_COOKIE_NAMES[r], { path: "/" });
  }
  deleteCookie(LEGACY_COOKIE_NAME, { path: "/" });
}

export function parseAuthRoleHint(raw?: string | null): AuthRole | null {
  if (raw === "builder" || raw === "client" || raw === "user") return raw;
  return null;
}

function extractBearer(authHeader?: string | null): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match?.[1]?.trim() || null;
}

export function getAuthUserFromCookie(roleHint?: AuthRole | null): AuthSessionPayload | null {
  const portalHint = roleHint ?? parseAuthRoleHint(getRequestHeader(PORTAL_SCOPE_HEADER));
  const headerToken =
    getRequestHeader(SESSION_TOKEN_HEADER)?.trim() ||
    extractBearer(getRequestHeader("authorization"));

  if (headerToken) {
    const decoded = decodeToken(headerToken);
    if (!decoded) return null;
    if (portalHint && decoded.role !== portalHint) return null;
    return decoded;
  }

  // Browser tab-scoped server functions set TAB_SESSION_MODE_HEADER so tabs
  // without their own tab-scoped token never hijack another tab's cookie.
  if (getRequestHeader(TAB_SESSION_MODE_HEADER) === "1") {
    return null;
  }

  if (portalHint) {
    const roleToken = getCookie(ROLE_COOKIE_NAMES[portalHint]);
    if (roleToken) {
      const decoded = decodeToken(roleToken);
      return decoded?.role === portalHint ? decoded : null;
    }
    return null;
  }

  // Fallback for legacy single-cookie callers without an explicit portal hint
  const legacyToken = getCookie(LEGACY_COOKIE_NAME);
  if (legacyToken) {
    return decodeToken(legacyToken);
  }
  return null;
}

function parseCookieHeader(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const rawVal = part.slice(eq + 1).trim();
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

export function getAuthUserFromRequest(
  request: Request,
  roleHint?: AuthRole | null,
): AuthSessionPayload | null {
  const headerToken =
    request.headers.get(SESSION_TOKEN_HEADER)?.trim() ||
    extractBearer(request.headers.get("authorization"));
  if (headerToken) {
    const decoded = decodeToken(headerToken);
    if (!decoded) return null;
    if (roleHint && decoded.role !== roleHint) return null;
    return decoded;
  }

  const cookies = parseCookieHeader(request.headers.get("cookie"));
  if (roleHint) {
    const token = cookies[ROLE_COOKIE_NAMES[roleHint]];
    if (!token) return null;
    const decoded = decodeToken(token);
    return decoded?.role === roleHint ? decoded : null;
  }

  for (const r of ["builder", "client", "user"] as const) {
    const token = cookies[ROLE_COOKIE_NAMES[r]];
    if (!token) continue;
    const decoded = decodeToken(token);
    if (decoded?.role === r) return decoded;
  }

  const legacy = cookies[LEGACY_COOKIE_NAME];
  return legacy ? decodeToken(legacy) : null;
}
