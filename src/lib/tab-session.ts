export type AuthRole = "builder" | "client" | "user";

export const SESSION_TOKEN_HEADER = "x-buildbid-session";
export const PORTAL_SCOPE_HEADER = "x-buildbid-portal";
export const TAB_SESSION_MODE_HEADER = "x-buildbid-tab-auth";

const TOKEN_KEY_PREFIX = "buildbid.tab.session.";
const ACTIVE_ROLE_KEY = "buildbid.tab.active_role";

function safeSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function getPortalScopeForPath(pathname?: string | null): AuthRole | null {
  if (!pathname) return null;
  if (pathname === "/builder" || pathname.startsWith("/builder/")) return "builder";
  if (pathname === "/client" || pathname.startsWith("/client/")) return "client";
  if (pathname === "/user" || pathname.startsWith("/user/")) return "user";
  return null;
}

export function isAuthEntryPath(pathname?: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/activate" ||
    pathname === "/forgot-password" ||
    pathname === "/user/login" ||
    pathname === "/user/register"
  );
}

export function getActiveTabRole(pathname?: string | null): AuthRole | null {
  const pathScope = getPortalScopeForPath(pathname);
  if (pathScope) return pathScope;
  const storage = safeSessionStorage();
  if (!storage) return null;
  const saved = storage.getItem(ACTIVE_ROLE_KEY);
  if (saved === "builder" || saved === "client" || saved === "user") return saved;
  return null;
}

export function getTabSessionToken(
  pathname?: string | null,
  explicitRole?: AuthRole | null,
): string | null {
  const storage = safeSessionStorage();
  if (!storage) return null;
  const role = explicitRole ?? getActiveTabRole(pathname);
  if (!role) return null;
  const token = storage.getItem(`${TOKEN_KEY_PREFIX}${role}`);
  return token && token.trim() ? token.trim() : null;
}

export function setTabSessionToken(role: AuthRole, token: string): void {
  const storage = safeSessionStorage();
  if (!storage) return;
  storage.setItem(`${TOKEN_KEY_PREFIX}${role}`, token);
  storage.setItem(ACTIVE_ROLE_KEY, role);
}

export function clearTabSessionToken(role?: AuthRole | null): void {
  const storage = safeSessionStorage();
  if (!storage) return;
  if (role) {
    storage.removeItem(`${TOKEN_KEY_PREFIX}${role}`);
    if (storage.getItem(ACTIVE_ROLE_KEY) === role) {
      const remaining = (["builder", "client", "user"] as const).find((r) =>
        Boolean(storage.getItem(`${TOKEN_KEY_PREFIX}${r}`)),
      );
      if (remaining) {
        storage.setItem(ACTIVE_ROLE_KEY, remaining);
      } else {
        storage.removeItem(ACTIVE_ROLE_KEY);
      }
    }
    return;
  }
  for (const r of ["builder", "client", "user"] as const) {
    storage.removeItem(`${TOKEN_KEY_PREFIX}${r}`);
  }
  storage.removeItem(ACTIVE_ROLE_KEY);
}
