import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function Badge({
  className,
  children
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border border-black bg-black/45 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-mute",
        className
      )}
    >
      {children}
    </span>
  );
}
