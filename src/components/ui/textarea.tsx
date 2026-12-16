import * as React from "react";

import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "bb-input flex min-h-[72px] w-full rounded-lg border border-input bg-card/75 px-3 py-2 text-base text-foreground shadow-xs backdrop-blur-sm placeholder:text-muted-foreground/75 hover:border-foreground/25 focus-visible:outline-hidden focus-visible:bg-card disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
