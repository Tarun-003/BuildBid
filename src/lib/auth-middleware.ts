import { createMiddleware } from "@tanstack/react-start";
import type { UserDoc } from "./mongo.server";
import {
  PORTAL_SCOPE_HEADER,
  SESSION_TOKEN_HEADER,
  TAB_SESSION_MODE_HEADER,
  getPortalScopeForPath,
  getTabSessionToken,
} from "./tab-session";

export const attachTabSessionHeader = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    const pathname = typeof window !== "undefined" ? window.location.pathname : null;
    const scope = getPortalScopeForPath(pathname);
    const token = getTabSessionToken(pathname, scope);
    const headers: Record<string, string> = {
      [TAB_SESSION_MODE_HEADER]: "1",
    };
    if (token) headers[SESSION_TOKEN_HEADER] = token;
    if (scope) headers[PORTAL_SCOPE_HEADER] = scope;
    return next({ headers });
  },
);

export const requireMongoAuth = createMiddleware({ type: "function" })
  .middleware([attachTabSessionHeader])
  .server(async ({ next }) => {
    const [{ getAuthUserFromCookie }, { getMongoDb }] = await Promise.all([
      import("./auth.server"),
      import("./mongo.server"),
    ]);
    const session = getAuthUserFromCookie();
    if (!session) {
      throw new Error("Unauthorized: Please sign in.");
    }
    const db = await getMongoDb();
    const user = await db
      .collection<UserDoc>("users")
      .findOne({ _id: session.userId }, { projection: { _id: 1, role: 1 } });
    if (!user || user.role !== session.role) {
      throw new Error("Unauthorized: Session is no longer valid.");
    }
    return next({
      context: {
        db,
        userId: user._id,
        role: user.role,
      },
    });
  });
