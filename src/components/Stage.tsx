import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A full-width section whose content is laid out on a fixed 1440px artboard
 * and scaled to the viewport (`--k` is set on <html> before first paint),
 * exactly like the original design — pixel positions stay true at every width.
 */
export default function Stage({
  h,
  id,
  className,
  artClassName,
  children,
}: {
  h: number;
  id?: string;
  className?: string;
  artClassName?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("stage", className)} style={{ "--h": h } as CSSProperties}>
      <div className={cn("art", artClassName)}>{children}</div>
    </section>
  );
}
