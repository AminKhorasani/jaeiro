"use client";
import * as React from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { THEME_STORAGE_KEY } from "@/lib/theme";

/**
 * Light / dark theme switch.
 *
 * Until the visitor chooses, the site follows the OS setting (and keeps following it if it
 * changes). A choice is remembered in localStorage. The theme lives on <html data-theme>;
 * THEME_INIT_SCRIPT (lib/theme.ts, inlined by layout.tsx) applies it before first paint, so there is no flash.
 * Switching reveals the new theme in a circle growing from the button (View Transitions),
 * falling back to an instant switch where unsupported or under reduced motion.
 */

type Theme = "light" | "dark";

function applyTheme(next: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", next);
  root.style.colorScheme = next;
}

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = React.useState<Theme | null>(null);

  React.useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    // Follow the OS while the visitor has not chosen explicitly.
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (localStorage.getItem(THEME_STORAGE_KEY)) return;
      const next: Theme = mq.matches ? "dark" : "light";
      applyTheme(next);
      setTheme(next);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      /* private mode: still switch for this page view */
    }
    const run = () => {
      applyTheme(next);
      setTheme(next);
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (doc.startViewTransition && !reduce) {
      const r = e.currentTarget.getBoundingClientRect();
      document.documentElement.style.setProperty("--vt-x", `${r.left + r.width / 2}px`);
      document.documentElement.style.setProperty("--vt-y", `${r.top + r.height / 2}px`);
      doc.startViewTransition(run);
    } else {
      run();
    }
  }

  const dark = theme === "dark";
  const label = dark ? "تم روشن" : "تم تیره";

  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      aria-pressed={dark}
      className={cn(
        "relative flex size-10 items-center justify-center overflow-hidden rounded-xl text-ink-600 transition hover:bg-ink-100 hover:text-ink-900",
        className,
      )}
    >
      {/* both icons stay mounted and cross-rotate, so the swap itself has a little motion */}
      <span className={cn("absolute transition duration-500 ease-brand", dark ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100")}>
        <Icon name="moon" className="size-[20px]" />
      </span>
      <span className={cn("absolute transition duration-500 ease-brand", dark ? "rotate-0 scale-100 opacity-100 text-brand-400" : "-rotate-90 scale-50 opacity-0")}>
        <Icon name="sun" className="size-[20px]" />
      </span>
    </button>
  );
}
