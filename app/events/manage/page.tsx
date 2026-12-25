import { Suspense } from "react";
import { EventPlannerSuite } from "@/components/event-planner/event-planner-suite";

export const metadata = {
  title: "Event Management Suite · Gate",
  description: "Comprehensive 2D venue CAD layout, stall bookings, ticketing, P&L, vendor operations and alerts dashboard.",
};

export default async function EventManagePage({
  searchParams,
}: {
  searchParams: Promise<{ org?: string }>;
}) {
  const { org } = await searchParams;
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
          <p className="text-sm font-semibold">Loading Event Management Suite...</p>
        </div>
      }
    >
      <EventPlannerSuite orgSlug={org} />
    </Suspense>
  );
}
