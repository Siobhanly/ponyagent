import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-md border border-black/70 bg-[#1a3d2c]/95 px-3 py-2 font-mono text-sm text-text placeholder:text-[#c6c1ad]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric/70",
        className
      )}
      {...props}
    />
  )
);

Input.displayName = "Input";
