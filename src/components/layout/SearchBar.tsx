"use client";
import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";

/**
 * Global search entry point. Submits to /vendors, which owns all the filtering,
 * sorting and pagination — this is just the way in.
 */
export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = React.useState("");

  // On the browse page itself, reflect the active query instead of an empty box.
  React.useEffect(() => {
    setValue(pathname === "/vendors" ? (searchParams.get("q") ?? "") : "");
  }, [pathname, searchParams]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    router.push(q ? `/vendors?q=${encodeURIComponent(q)}` : "/vendors");
  }

  return (
    <form onSubmit={submit} role="search" className={cn("relative", className)}>
      <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-ink-400">
        <Icon name="search" className="size-[18px]" />
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="جستجو در جاها…"
        aria-label="جستجو در جاها"
        className="input-base h-10 rounded-full bg-surface-warm py-0 ps-10 text-sm focus:bg-surface"
      />
    </form>
  );
}
