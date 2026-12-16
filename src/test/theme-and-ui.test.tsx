import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DemoSwitcher } from "@/components/app/DemoSwitcher";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { THEME_INIT_SCRIPT, THEME_STORAGE_KEY, ThemeProvider } from "@/lib/theme";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...props}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
}));

vi.mock("@/lib/store", () => ({
  useStore: () => ({
    session: null,
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
}));

describe("Theme persistence and anti-FOUC", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark", "theme-switching");
    document.documentElement.style.colorScheme = "";
  });

  it("THEME_INIT_SCRIPT applies persisted dark theme synchronously before first paint", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");

    new Function(THEME_INIT_SCRIPT)();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("THEME_INIT_SCRIPT respects persisted light theme even if previously dark", () => {
    document.documentElement.classList.add("dark");
    localStorage.setItem(THEME_STORAGE_KEY, "light");

    new Function(THEME_INIT_SCRIPT)();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("ThemeToggle toggles and persists light/dark mode cleanly", () => {
    render(
      <ThemeProvider>
        <TooltipProvider>
          <ThemeToggle />
        </TooltipProvider>
      </ThemeProvider>,
    );

    const btn = screen.getByRole("button", { name: /switch to dark theme/i });
    fireEvent.click(btn);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    const lightBtn = screen.getByRole("button", { name: /switch to light theme/i });
    fireEvent.click(lightBtn);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});

describe("Interactive UI primitives", () => {
  it("renders Button variants with micro-interaction classes and disabled state", () => {
    render(
      <div>
        <Button>Primary</Button>
        <Button variant="outline" disabled>
          Disabled
        </Button>
      </div>,
    );
    expect(screen.getByRole("button", { name: "Primary" })).toHaveClass("bb-btn");
    expect(screen.getByRole("button", { name: "Disabled" })).toBeDisabled();
  });

  it("renders Input with bb-input focus transition class", () => {
    render(<Input aria-label="Test field" placeholder="Enter value" />);
    expect(screen.getByLabelText("Test field")).toHaveClass("bb-input");
  });

  it("switches Tabs cleanly", () => {
    render(
      <Tabs defaultValue="builder">
        <TabsList>
          <TabsTrigger value="builder">Builder</TabsTrigger>
          <TabsTrigger value="client">Client</TabsTrigger>
        </TabsList>
        <TabsContent value="builder">Builder panel</TabsContent>
        <TabsContent value="client">Client panel</TabsContent>
      </Tabs>,
    );
    expect(screen.getByText("Builder panel")).toBeVisible();
    const clientTab = screen.getByRole("tab", { name: "Client" });
    fireEvent.mouseDown(clientTab);
    fireEvent.click(clientTab);
    expect(clientTab).toHaveAttribute("aria-selected", "true");
  });

  it("hides DemoSwitcher toolbar from the public interface by default", () => {
    localStorage.clear();
    const { container } = render(<DemoSwitcher />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText(/Quick Demo Switcher/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Builder View/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Client View/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bidder View/i })).not.toBeInTheDocument();
  });
});
