import { quote } from "./money";
import type { MarketEvent } from "./types";

export function hostEstimate(event: MarketEvent, stallPrice: number) {
  const buyers = Number.isFinite(event.expectedBuyers) && (event.expectedBuyers ?? 0) > 0 ? Math.round(event.expectedBuyers as number) : 0;
  const priced = quote(stallPrice);
  return {
    buyers,
    stated: buyers > 0,
    stallPrice,
    gateFee: priced.platformFee,
    stallerPays: priced.total,
    hostReceives: stallPrice,
  };
}

export type HostOutlook = {
  hostId: string;
  hostName: string;
  event: MarketEvent;
  stallPrice: number;
  outlook: ReturnType<typeof hostEstimate>;
};

export function outlookByHost(events: MarketEvent[], today: string) {
  const upcoming = events.filter((event) => event.date >= today);
  const best = new Map<string, HostOutlook>();
  for (const event of upcoming) {
    const stallPrice = Math.min(...event.stallTypes.map((stall) => stall.price));
    const outlook = hostEstimate(event, stallPrice);
    const current = best.get(event.host.id);
    const better = !current || outlook.buyers > current.outlook.buyers;
    if (better) best.set(event.host.id, { hostId: event.host.id, hostName: event.host.name, event, stallPrice, outlook });
  }
  return [...best.values()].sort((left, right) => right.outlook.buyers - left.outlook.buyers);
}

export const OUTLOOK_NOTE =
  "The host typed how many people they think will buy at one stall. Gate does not turn that into a sales figure. The stall fee is paid to the host. Gate’s 8 percent is extra, and the staller pays it.";
