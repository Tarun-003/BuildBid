import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthField } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/ui/password-input";

describe("PasswordInput visibility toggle", () => {
  it("hides characters by default, reveals on click, hides again, and preserves value", () => {
    render(<PasswordInput aria-label="Password" defaultValue="MySecret#99" />);

    const input = screen.getByLabelText("Password") as HTMLInputElement;
    const toggle = screen.getByRole("button", { name: "Show password" });

    expect(input.type).toBe("password");
    expect(input.value).toBe("MySecret#99");
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(input).toHaveClass("pr-10");

    fireEvent.click(toggle);
    expect(input.type).toBe("text");
    expect(input.value).toBe("MySecret#99");
    const hideBtn = screen.getByRole("button", { name: "Hide password" });
    expect(hideBtn).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(hideBtn);
    expect(input.type).toBe("password");
    expect(input.value).toBe("MySecret#99");
    expect(screen.getByRole("button", { name: "Show password" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("maintains independent visibility states for password and confirm password fields", () => {
    render(
      <div>
        <AuthField id="pwd" name="password" label="Password" type="password" />
        <AuthField id="confirm" name="confirm" label="Confirm password" type="password" />
      </div>,
    );

    const pwdInput = screen.getByLabelText("Password") as HTMLInputElement;
    const confirmInput = screen.getByLabelText("Confirm password") as HTMLInputElement;
    const toggles = screen.getAllByRole("button", { name: "Show password" });
    expect(toggles).toHaveLength(2);

    fireEvent.change(pwdInput, { target: { value: "BuilderPass1" } });
    fireEvent.change(confirmInput, { target: { value: "BuilderPass1" } });

    fireEvent.click(toggles[0]!);
    expect(pwdInput.type).toBe("text");
    expect(confirmInput.type).toBe("password");

    fireEvent.click(toggles[1]!);
    expect(pwdInput.type).toBe("text");
    expect(confirmInput.type).toBe("text");

    const hideButtons = screen.getAllByRole("button", { name: "Hide password" });
    fireEvent.click(hideButtons[0]!);
    expect(pwdInput.type).toBe("password");
    expect(confirmInput.type).toBe("text");
  });

  it("submits form data accurately regardless of visibility state", () => {
    const onSubmit = vi.fn((e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      return fd.get("password");
    });

    render(
      <form
        onSubmit={(e) => {
          onSubmit(e);
        }}
      >
        <AuthField id="login-pass" name="password" label="Password" type="password" />
        <button type="submit">Sign In</button>
      </form>,
    );

    const input = screen.getByLabelText("Password") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "builder123" } });
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input.type).toBe("text");

    fireEvent.submit(input.closest("form")!);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.results[0]?.value).toBe("builder123");
  });
});
