import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageSelector } from "@/components/app/LanguageSelector";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { GatewayStatusPill, PaymentStatusBadge } from "@/components/payments/PaymentStatusBadge";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme";
import {
  DICTIONARIES,
  I18nProvider,
  LANGUAGES,
  LANGUAGE_INIT_SCRIPT,
  LANGUAGE_STORAGE_KEY,
  useI18n,
} from "@/lib/i18n";

function collectLeafPaths(obj: Record<string, unknown>, prefix = ""): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  for (const [key, val] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof val === "string") {
      entries.push([path, val]);
    } else if (val && typeof val === "object" && !Array.isArray(val)) {
      entries.push(...collectLeafPaths(val as Record<string, unknown>, path));
    }
  }
  return entries;
}

function openLanguageMenu() {
  const trigger = screen.getByTestId("language-selector");
  trigger.focus();
  fireEvent.keyDown(trigger, { key: "ArrowDown", code: "ArrowDown" });
}

function SampleTranslatedPortal() {
  const { dict, language, translateError, translateEnum } = useI18n();
  return (
    <div>
      <LanguageSelector />
      <ThemeToggle />
      <span data-testid="active-lang">{language}</span>
      <h1 data-testid="hero-cta">{dict.hero.exploreProperties}</h1>
      <span data-testid="nav-auctions">{dict.nav.auctions}</span>
      <span data-testid="builder-title">{dict.builder.projectsTitle}</span>
      <span data-testid="client-title">{dict.client.liveAuctions}</span>
      <span data-testid="payments-cta">{dict.payments.createPaymentRequest}</span>
      <span data-testid="err-invalid-login">{translateError("Invalid login credentials")}</span>
      <span data-testid="err-min-bid">{translateError("Bid must be at least 5000000.")}</span>
      <span data-testid="enum-method">{translateEnum("paymentMethods", "UPI")}</span>
      <span data-testid="prop-title">The Aurelia Sky Villa</span>
      <span data-testid="prop-address">Indiranagar, Bengaluru</span>
      <span data-testid="txn-ref">INV-2026-0042</span>
      <PaymentStatusBadge status="Paid" />
      <GatewayStatusPill
        config={{
          configured: false,
          provider: "none",
          mode: "manual",
          publicKey: null,
          upiQrSupported: false,
        }}
      />
    </div>
  );
}

describe("Multilingual i18n system", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.lang = "en";
    document.documentElement.removeAttribute("data-lang");
  });

  it("exposes English, Kannada, and Hindi with native script names", () => {
    expect(LANGUAGES.map((l) => [l.code, l.nativeName])).toEqual([
      ["en", "English"],
      ["kn", "ಕನ್ನಡ"],
      ["hi", "हिन्दी"],
    ]);
  });

  it("has complete translation key parity and non-empty strings across en, kn, and hi", () => {
    const enLeaves = collectLeafPaths(DICTIONARIES.en as unknown as Record<string, unknown>);
    const knLeaves = collectLeafPaths(DICTIONARIES.kn as unknown as Record<string, unknown>);
    const hiLeaves = collectLeafPaths(DICTIONARIES.hi as unknown as Record<string, unknown>);

    const enKeys = new Set(enLeaves.map(([k]) => k));
    const knKeys = new Set(knLeaves.map(([k]) => k));
    const hiKeys = new Set(hiLeaves.map(([k]) => k));

    expect(knKeys.size).toBe(enKeys.size);
    expect(hiKeys.size).toBe(enKeys.size);

    for (const key of enKeys) {
      expect(knKeys.has(key), `Missing Kannada key: ${key}`).toBe(true);
      expect(hiKeys.has(key), `Missing Hindi key: ${key}`).toBe(true);
    }

    for (const [key, val] of knLeaves) {
      expect(val.trim().length, `Empty Kannada key: ${key}`).toBeGreaterThan(0);
    }
    for (const [key, val] of hiLeaves) {
      expect(val.trim().length, `Empty Hindi key: ${key}`).toBeGreaterThan(0);
    }

    // Verify authentic Kannada and Devanagari Unicode scripts are used
    expect(DICTIONARIES.kn.hero.exploreProperties).toMatch(/[\u0C80-\u0CFF]/);
    expect(DICTIONARIES.hi.hero.exploreProperties).toMatch(/[\u0900-\u097F]/);
  });

  it("LANGUAGE_INIT_SCRIPT applies persisted language to <html> before paint", () => {
    new Function(LANGUAGE_INIT_SCRIPT)();
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.getAttribute("data-lang")).toBe("en");

    localStorage.setItem(LANGUAGE_STORAGE_KEY, "kn");
    new Function(LANGUAGE_INIT_SCRIPT)();
    expect(document.documentElement.lang).toBe("kn");
    expect(document.documentElement.getAttribute("data-lang")).toBe("kn");

    localStorage.setItem(LANGUAGE_STORAGE_KEY, "hi");
    new Function(LANGUAGE_INIT_SCRIPT)();
    expect(document.documentElement.lang).toBe("hi");
    expect(document.documentElement.getAttribute("data-lang")).toBe("hi");
  });

  it("switches languages via LanguageSelector, translates UI & errors, and persists across remount", () => {
    const view = render(
      <ThemeProvider>
        <I18nProvider>
          <TooltipProvider>
            <SampleTranslatedPortal />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
    );

    expect(screen.getByTestId("active-lang")).toHaveTextContent("en");
    expect(screen.getByTestId("hero-cta")).toHaveTextContent(
      DICTIONARIES.en.hero.exploreProperties,
    );
    expect(screen.getByTestId("language-selector")).toHaveTextContent("English");

    openLanguageMenu();
    expect(screen.getByTestId("language-option-en")).toHaveTextContent("English");
    expect(screen.getByTestId("language-option-kn")).toHaveTextContent("ಕನ್ನಡ");
    expect(screen.getByTestId("language-option-hi")).toHaveTextContent("हिन्दी");

    // Select Kannada
    fireEvent.click(screen.getByTestId("language-option-kn"));

    expect(screen.getByTestId("active-lang")).toHaveTextContent("kn");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("kn");
    expect(document.documentElement.lang).toBe("kn");
    expect(screen.getByTestId("language-selector")).toHaveTextContent("ಕನ್ನಡ");
    expect(screen.getByTestId("hero-cta")).toHaveTextContent(
      DICTIONARIES.kn.hero.exploreProperties,
    );
    expect(screen.getByTestId("nav-auctions")).toHaveTextContent(DICTIONARIES.kn.nav.auctions);
    expect(screen.getByTestId("builder-title")).toHaveTextContent(
      DICTIONARIES.kn.builder.projectsTitle,
    );
    expect(screen.getByTestId("client-title")).toHaveTextContent(
      DICTIONARIES.kn.client.liveAuctions,
    );
    expect(screen.getByTestId("payments-cta")).toHaveTextContent(
      DICTIONARIES.kn.payments.createPaymentRequest,
    );
    expect(screen.getByTestId("err-invalid-login")).toHaveTextContent(
      DICTIONARIES.kn.errors["Invalid login credentials"]!,
    );
    expect(screen.getByTestId("err-min-bid")).toHaveTextContent("5000000");
    expect(screen.getByTestId("err-min-bid").textContent).toMatch(/[\u0C80-\u0CFF]/);
    expect(screen.getByText(DICTIONARIES.kn.enums.paymentStatuses["Paid"]!)).toBeInTheDocument();
    expect(screen.getByText(DICTIONARIES.kn.payments.manualOfflineMode)).toBeInTheDocument();
    // Property names, addresses, and transaction references stay unchanged
    expect(screen.getByTestId("prop-title")).toHaveTextContent("The Aurelia Sky Villa");
    expect(screen.getByTestId("prop-address")).toHaveTextContent("Indiranagar, Bengaluru");
    expect(screen.getByTestId("txn-ref")).toHaveTextContent("INV-2026-0042");

    // Switch to Hindi
    openLanguageMenu();
    fireEvent.click(screen.getByTestId("language-option-hi"));

    expect(screen.getByTestId("active-lang")).toHaveTextContent("hi");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("hi");
    expect(document.documentElement.lang).toBe("hi");
    expect(screen.getByTestId("language-selector")).toHaveTextContent("हिन्दी");
    expect(screen.getByTestId("hero-cta")).toHaveTextContent(
      DICTIONARIES.hi.hero.exploreProperties,
    );
    expect(screen.getByTestId("payments-cta")).toHaveTextContent(
      DICTIONARIES.hi.payments.createPaymentRequest,
    );
    expect(screen.getByTestId("err-invalid-login")).toHaveTextContent(
      DICTIONARIES.hi.errors["Invalid login credentials"]!,
    );
    expect(screen.getByTestId("err-min-bid").textContent).toMatch(/[\u0900-\u097F]/);
    expect(screen.getByText(DICTIONARIES.hi.enums.paymentStatuses["Paid"]!)).toBeInTheDocument();
    expect(screen.getByText(DICTIONARIES.hi.payments.manualOfflineMode)).toBeInTheDocument();

    // Simulate browser refresh / unmount + remount
    view.unmount();
    render(
      <ThemeProvider>
        <I18nProvider>
          <TooltipProvider>
            <SampleTranslatedPortal />
          </TooltipProvider>
        </I18nProvider>
      </ThemeProvider>,
    );

    expect(screen.getByTestId("active-lang")).toHaveTextContent("hi");
    expect(screen.getByTestId("language-selector")).toHaveTextContent("हिन्दी");
    expect(screen.getByTestId("hero-cta")).toHaveTextContent(
      DICTIONARIES.hi.hero.exploreProperties,
    );
  });

  it("supports compact LanguageSelector variant for mobile/collapsed sidebars", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "kn");
    render(
      <I18nProvider>
        <LanguageSelector compact />
      </I18nProvider>,
    );

    const trigger = screen.getByTestId("language-selector");
    expect(trigger).toHaveAttribute("aria-label", `${DICTIONARIES.kn.common.selectLanguage}: ಕನ್ನಡ`);
  });
});
