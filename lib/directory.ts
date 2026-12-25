import type { HostKind, HostProfile, MarketEvent, Place, Venue } from "./types";

export type HostListing = {
  id: string;
  name: string;
  kind: HostKind;
  rating: number;
  eventsHosted: number;
  verified: boolean;
  city: string;
  bio: string;
  areas: string[];
  placeNames: string[];
  eventIds: string[];
};

export type PlaceListing = {
  id: string;
  name: string;
  kind: Venue["kind"];
  area: string;
  city: string;
  address: string;
  about: string;
  hostNames: string[];
  from: number | null;
  eventIds: string[];
};

const BIOS: Record<string, string> = {
  host_amanora: "Weekend courtyard markets at Amanora Mall. Saturday, Sunday, and festival dates.",
  host_nyati: "The society committee opens the lawn for residents and a short row of stalls.",
  host_eon: "Office melas in the campus lobby. Employees walk the stalls on a workday.",
  host_seasons: "Festival markets and night events on lawns around Pune.",
};

export function listHosts(events: MarketEvent[], profile: HostProfile): HostListing[] {
  const map = new Map<string, HostListing>();
  for (const event of events) {
    const current = map.get(event.host.id);
    if (!current) {
      map.set(event.host.id, {
        id: event.host.id,
        name: event.host.name,
        kind: event.host.kind,
        rating: event.host.rating,
        eventsHosted: event.host.eventsHosted,
        verified: event.host.verified,
        city: event.venue.city,
        bio: BIOS[event.host.id] ?? "",
        areas: [event.venue.area],
        placeNames: [event.venue.name],
        eventIds: [event.id],
      });
      continue;
    }
    current.eventIds.push(event.id);
    if (!current.areas.includes(event.venue.area)) current.areas.push(event.venue.area);
    if (!current.placeNames.includes(event.venue.name)) current.placeNames.push(event.venue.name);
    if (event.host.eventsHosted > current.eventsHosted) current.eventsHosted = event.host.eventsHosted;
  }

  const name = profile.name.trim();
  if (name) {
    const you = map.get("host_you");
    if (you) {
      you.name = name;
      you.kind = profile.kind;
      you.city = profile.city.trim() || you.city;
      you.bio = profile.bio.trim() || you.bio;
    } else {
      map.set("host_you", {
        id: "host_you",
        name,
        kind: profile.kind,
        rating: 0,
        eventsHosted: 0,
        verified: false,
        city: profile.city.trim() || "Pune",
        bio: profile.bio.trim(),
        areas: [],
        placeNames: [],
        eventIds: [],
      });
    }
  }

  return [...map.values()].sort(
    (a, b) => b.eventIds.length - a.eventIds.length || a.name.localeCompare(b.name),
  );
}

export function listPlaces(events: MarketEvent[], places: Place[]): PlaceListing[] {
  const map = new Map<string, PlaceListing>();
  for (const event of events) {
    const from = event.stallTypes.length ? Math.min(...event.stallTypes.map((stall) => stall.price)) : null;
    const current = map.get(event.venue.id);
    if (!current) {
      map.set(event.venue.id, {
        id: event.venue.id,
        name: event.venue.name,
        kind: event.venue.kind,
        area: event.venue.area,
        city: event.venue.city,
        address: event.venue.address,
        about: "",
        hostNames: [event.host.name],
        from,
        eventIds: [event.id],
      });
      continue;
    }
    current.eventIds.push(event.id);
    if (!current.hostNames.includes(event.host.name)) current.hostNames.push(event.host.name);
    if (from !== null && (current.from === null || from < current.from)) current.from = from;
  }

  for (const place of places) {
    const current = map.get(place.id);
    if (!current) {
      map.set(place.id, {
        id: place.id,
        name: place.name,
        kind: place.kind,
        area: place.area,
        city: place.city,
        address: place.address,
        about: place.about,
        hostNames: [],
        from: null,
        eventIds: [],
      });
    } else if (place.about.trim()) {
      current.about = place.about.trim();
    }
  }

  return [...map.values()].sort(
    (a, b) => b.eventIds.length - a.eventIds.length || a.name.localeCompare(b.name),
  );
}
