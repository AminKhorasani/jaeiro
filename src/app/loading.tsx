import { BrandLoading } from "@/components/ui/states";

/** Route-level loading: shown instantly on navigation while the server renders the next page. */
export default function Loading() {
  return (
    <div className="container-app flex min-h-[60vh] items-center justify-center">
      <BrandLoading label="داریم جاها رو می‌چینیم…" />
    </div>
  );
}
