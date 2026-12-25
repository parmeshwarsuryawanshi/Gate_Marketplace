import { ShopsBoard } from "@/components/shops-board";
import { Suspense } from "react";

export default function ShopsPage() {
  return (
    <Suspense fallback={<p className="px-5 py-10 text-sm text-muted">Loading shops…</p>}>
      <ShopsBoard />
    </Suspense>
  );
}
