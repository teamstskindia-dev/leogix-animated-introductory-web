import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A full-width section whose content is laid out on a fixed artboard and scaled
 * to the viewport, so pixel positions stay true at every width: 1440px wide on
 * desktop (`h` tall, scaled by `--k`), 390px wide on phones up to 767px (`mh`
 * tall, scaled by `--km`). Both factors are set on <html> before first paint.
 */
export default function Stage({
  h,
  mh,
  id,
  className,
  artClassName,
  children,
}: {
  h: number;
  /** artboard height of the 390px-wide mobile layout */
  mh: number;
  id?: string;
  className?: string;
  artClassName?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("stage", className)} style={{ "--h": h, "--mh": mh } as CSSProperties}>
      <div className={cn("art", artClassName)}>{children}</div>
    </section>
  );
}
