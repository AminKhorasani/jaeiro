"use client";
import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * Fade-up on first scroll into view. Content is server-rendered and fully visible to
 * crawlers / no-JS (the hidden state is only applied once JS hydrates and confirms the
 * element is still below the fold), and reduced-motion users get no motion (globals.css).
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "li";
}) {
  const ref = React.useRef<HTMLElement>(null);
  const [state, setState] = React.useState<"idle" | "hidden" | "visible">("idle");

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Already on screen at hydration → leave it alone (no flash).
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) return;
    setState("hidden");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("visible");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as never}
      className={cn(state !== "idle" && "reveal", state === "visible" && "is-visible", className)}
      style={delay ? ({ ["--reveal-delay" as string]: `${delay}s` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
