import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium cursor-pointer select-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-200",
  {
    variants: {
      variant: {
        default:
          "bb-btn bg-primary text-primary-foreground font-semibold shadow-[var(--shadow-btn)] hover:bg-[#b89863] hover:shadow-[var(--shadow-btn-hover)]",
        destructive:
          "bb-btn bg-destructive text-destructive-foreground font-semibold shadow-sm hover:bg-destructive/92 hover:brightness-105 hover:shadow-md",
        outline:
          "bb-btn border border-border bg-card text-foreground shadow-xs hover:bg-accent/70 hover:border-champagne/60 hover:text-foreground hover:shadow-sm",
        secondary:
          "bb-btn border border-graphite/30 bg-graphite text-ivory shadow-xs hover:bg-[#35363b] hover:shadow-sm",
        ghost: "bb-btn text-foreground/80 hover:bg-accent/70 hover:text-accent-foreground",
        link: "text-champagne-ink underline-offset-4 transition-colors duration-200 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-10 rounded-xl px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
