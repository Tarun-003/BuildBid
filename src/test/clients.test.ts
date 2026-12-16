import { describe, expect, it } from "vitest";
import {
  SEED_CLIENTS,
  activateClient,
  generateActivationCode,
  generateClientId,
  loginClient,
  validateBuilderSignup,
} from "../lib/clients";

describe("client access rules", () => {
  it("client ID follows CLT-YEAR-NNNN and is unique", () => {
    let n = 0;
    const seq = [0.5, 0.5, 0.1];
    const id = generateClientId(["CLT-2026-5500"], 2026, () => seq[n++] ?? 0);
    expect(id).toBe("CLT-2026-1900");
  });
  it("activation code is 6 digits", () => {
    expect(generateActivationCode(() => 0)).toMatch(/^\d{6}$/);
  });
  it("activation needs the right code and makes account active", () => {
    expect(activateClient(SEED_CLIENTS, "CLT-2026-8492", "000000", "password1").ok).toBe(false);
    const r = activateClient(SEED_CLIENTS, "clt-2026-8492", "482913", "password1");
    expect(r.ok && r.client.status).toBe("Active");
  });
  it("pending clients cannot log in; active with correct password can", () => {
    expect(loginClient(SEED_CLIENTS, "CLT-2026-8492", "x").ok).toBe(false);
    expect(loginClient(SEED_CLIENTS, "CLT-2026-3107", "demo1234").ok).toBe(true);
    expect(loginClient(SEED_CLIENTS, "CLT-2026-3107", "wrong").ok).toBe(false);
  });
  it("validates builder signup fields and normalizes name and email", () => {
    expect(validateBuilderSignup("  ", "a@b.com", "password1", "password1").ok).toBe(false);
    expect(validateBuilderSignup("Apex", "not-an-email", "password1", "password1").ok).toBe(false);
    expect(validateBuilderSignup("Apex", "a@b.com", "short", "short").ok).toBe(false);
    expect(validateBuilderSignup("Apex", "a@b.com", "password1", "password2").ok).toBe(false);
    expect(
      validateBuilderSignup("  Apex Homes  ", " Founder@Apex.COM ", "password1", "password1"),
    ).toEqual({
      ok: true,
      name: "Apex Homes",
      email: "founder@apex.com",
      password: "password1",
    });
  });
});
