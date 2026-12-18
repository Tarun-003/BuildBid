import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SampleDemoBox } from "@/components/auth/SampleDemoBox";
import { DEMO_BUILDER, SEED_CLIENTS } from "@/lib/clients";
import { SAMPLE_DEMO_PERSONAS, SAMPLE_PENDING_CLIENT } from "@/lib/demo";
import { I18nProvider } from "@/lib/i18n";
import { DEMO_USER } from "@/lib/marketplace";

const mockNavigate = vi.fn();
const mockSignIn = vi.fn();

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...props}>{children}</a>
  ),
  useNavigate: () => mockNavigate,
}));

vi.mock("@/lib/store", () => ({
  useStore: () => ({
    signIn: mockSignIn,
  }),
}));

describe("Sample demo personas and one-click launcher", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    mockNavigate.mockReset();
    mockSignIn.mockReset();
    mockSignIn.mockResolvedValue({ userId: "u1", role: "builder" });
  });

  it("maps demo personas to seeded builder, client, bidder, user, and pending client", () => {
    expect(SAMPLE_DEMO_PERSONAS.builder.email).toBe(DEMO_BUILDER.email);
    expect(SAMPLE_DEMO_PERSONAS.builder.password).toBe(DEMO_BUILDER.password);
    expect(SAMPLE_DEMO_PERSONAS["client-build"].refCode).toBe(SEED_CLIENTS[1]?.clientId);
    expect(SAMPLE_DEMO_PERSONAS["client-bidder"].refCode).toBe(SEED_CLIENTS[2]?.clientId);
    expect(SAMPLE_DEMO_PERSONAS.user.email).toBe(DEMO_USER.email);
    expect(SAMPLE_PENDING_CLIENT.clientId).toBe(SEED_CLIENTS[0]?.clientId);
    expect(SAMPLE_PENDING_CLIENT.activationCode).toBe(SEED_CLIENTS[0]?.activationCode);
  });

  it("renders Builder sample demo and signs in on click", async () => {
    render(
      <I18nProvider>
        <SampleDemoBox mode="builder" />
      </I18nProvider>,
    );

    const btn = screen.getByRole("button", { name: /Sign in as Demo Builder/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith(DEMO_BUILDER.email, DEMO_BUILDER.password, {
        disallowRole: "user",
      });
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/builder/dashboard" });
    });
  });

  it("renders both Client build and Auction bidder sample demos", async () => {
    render(
      <I18nProvider>
        <SampleDemoBox mode="client" />
      </I18nProvider>,
    );

    const buildBtn = screen.getByRole("button", { name: /Demo Build Client/i });
    const bidderBtn = screen.getByRole("button", { name: /Demo Auction Bidder/i });

    expect(buildBtn).toBeInTheDocument();
    expect(bidderBtn).toBeInTheDocument();

    fireEvent.click(bidderBtn);
    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith(
        SAMPLE_DEMO_PERSONAS["client-bidder"].email,
        SAMPLE_DEMO_PERSONAS["client-bidder"].password,
        { disallowRole: "user" },
      );
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/client/auctions" });
    });
  });

  it("renders User Portal sample demo and enforces expectedRole user", async () => {
    render(
      <I18nProvider>
        <SampleDemoBox mode="user" />
      </I18nProvider>,
    );

    const btn = screen.getByRole("button", { name: /Sign in as Demo User/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith(DEMO_USER.email, DEMO_USER.password, {
        expectedRole: "user",
      });
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/user/dashboard" });
    });
  });
});
