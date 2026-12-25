import { EventsBoard } from "@/components/events-board";
import { Suspense } from "react";

export default function EventsPage() {
  return (
    <Suspense fallback={<p className="px-5 py-10 text-sm text-muted">Loading markets…</p>}>
      <EventsBoard />
    </Suspense>
  );
}
