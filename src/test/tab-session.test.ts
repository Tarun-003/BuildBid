import { beforeEach, describe, expect, it } from "vitest";
import {
  decodeToken,
  encodeToken,
  getAuthUserFromRequest,
  issueAuthSessionToken,
} from "@/lib/auth.server";
import {
  clearTabSessionToken,
  getActiveTabRole,
  getPortalScopeForPath,
  getTabSessionToken,
  setTabSessionToken,
} from "@/lib/tab-session";

describe("Tab-specific sessionStorage isolation", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("stores tokens in sessionStorage (never localStorage) scoped per portal role", () => {
    setTabSessionToken("builder", "tok-builder");
    setTabSessionToken("client", "tok-client");
    setTabSessionToken("user", "tok-user");

    expect(window.localStorage.length).toBe(0);
    expect(getTabSessionToken("/builder/dashboard")).toBe("tok-builder");
    expect(getTabSessionToken("/client/dashboard")).toBe("tok-client");
    expect(getTabSessionToken("/user/dashboard")).toBe("tok-user");
    expect(getActiveTabRole("/builder/clients")).toBe("builder");
    expect(getActiveTabRole("/client/payments")).toBe("client");
    expect(getActiveTabRole("/user/auctions")).toBe("user");
    expect(getPortalScopeForPath("/login")).toBeNull();
  });

  it("clears only the signed-out role without affecting other role tokens", () => {
    setTabSessionToken("builder", "tok-builder");
    setTabSessionToken("client", "tok-client");

    clearTabSessionToken("client");

    expect(getTabSessionToken("/client/dashboard")).toBeNull();
    expect(getTabSessionToken("/builder/dashboard")).toBe("tok-builder");
    expect(getActiveTabRole("/")).toBe("builder");
  });
});

describe("Signed backend tokens and role-scoped request cookies", () => {
  it("validates HMAC-signed tokens and rejects tampered or expired tokens", () => {
    const token = issueAuthSessionToken("usr-123", "builder");
    const decoded = decodeToken(token);
    expect(decoded?.userId).toBe("usr-123");
    expect(decoded?.role).toBe("builder");

    const tampered = `${token.slice(0, -4)}zzzz`;
    expect(decodeToken(tampered)).toBeNull();

    const expired = encodeToken({
      userId: "usr-123",
      role: "builder",
      exp: Date.now() - 1000,
    });
    expect(decodeToken(expired)).toBeNull();
  });

  it("supports simultaneous builder, client, and user cookies plus header precedence", () => {
    const builderTok = issueAuthSessionToken("bld-1", "builder");
    const clientTok = issueAuthSessionToken("clt-2", "client");
    const userTok = issueAuthSessionToken("usr-3", "user");

    const cookieHeader = [
      `buildbid_session_builder=${encodeURIComponent(builderTok)}`,
      `buildbid_session_client=${encodeURIComponent(clientTok)}`,
      `buildbid_session_user=${encodeURIComponent(userTok)}`,
    ].join("; ");

    const req = new Request("http://localhost:8083/api/payments/receipt?id=1", {
      headers: { cookie: cookieHeader },
    });

    expect(getAuthUserFromRequest(req, "builder")?.userId).toBe("bld-1");
    expect(getAuthUserFromRequest(req, "client")?.userId).toBe("clt-2");
    expect(getAuthUserFromRequest(req, "user")?.userId).toBe("usr-3");

    // X-BuildBid-Session header from tab sessionStorage overrides cookies and cannot be forged
    const reqWithHeader = new Request("http://localhost:8083/api/payments/receipt?id=1", {
      headers: {
        cookie: cookieHeader,
        "x-buildbid-session": clientTok,
      },
    });
    expect(getAuthUserFromRequest(reqWithHeader)?.userId).toBe("clt-2");
    expect(getAuthUserFromRequest(reqWithHeader, "builder")).toBeNull();

    const forgedHeaderReq = new Request("http://localhost:8083/api/payments/receipt?id=1", {
      headers: {
        cookie: cookieHeader,
        "x-buildbid-session": "forged.token",
      },
    });
    expect(getAuthUserFromRequest(forgedHeaderReq)).toBeNull();
  });
});
