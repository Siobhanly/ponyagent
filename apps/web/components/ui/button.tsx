import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "ghost" | "warn";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex h-10 items-center justify-center rounded-md border-2 border-black px-4 py-2 font-display text-lg uppercase tracking-[0.08em] transition",
          "card-shadow-hard text-outline-heavy",
          "disabled:cursor-not-allowed disabled:opacity-50",
          variant === "default" &&
            "bg-gold text-white hover:bg-[#ffc83d] hover:-translate-y-0.5",
          variant === "ghost" &&
            "bg-panel2 text-text hover:border-data hover:text-data",
          variant === "warn" &&
            "bg-alpha text-white hover:bg-[#ff7d72]",
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
