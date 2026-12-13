import * as React from "react";
import { cn } from "@/lib/cn";

export type Column<T> = {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  className?: string;
};

/** Generic admin data table. Server-renderable (no client hooks). */
export function AdminTable<T>({
  columns,
  rows,
  rowKey,
  actions,
  emptyLabel = "موردی پیدا نشد.",
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  actions?: (row: T) => React.ReactNode;
  emptyLabel?: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-ink-200 bg-surface px-6 py-10 text-center text-sm text-ink-500">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-ink-100 bg-surface">
      <table className="w-full min-w-[640px] border-collapse text-right text-sm">
        <thead>
          <tr className="border-b border-ink-100 bg-ink-50/60 text-xs text-ink-500">
            {columns.map((c) => (
              <th key={c.key} className={cn("px-3 py-2.5 font-semibold", c.className)}>
                {c.header}
              </th>
            ))}
            {actions && <th className="px-3 py-2.5 font-semibold">اقدامات</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-ink-50 last:border-0 hover:bg-ink-50/40">
              {columns.map((c) => (
                <td key={c.key} className={cn("px-3 py-3 align-middle text-ink-800", c.className)}>
                  {c.render(row)}
                </td>
              ))}
              {actions && <td className="px-3 py-3 align-middle">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
