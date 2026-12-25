import type { BookingStatus, OrderStatus, VenueKind } from "./types";

export function inr(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTime(hm: string) {
  const [hourRaw, minuteRaw] = hm.split(":").map(Number);
  const suffix = hourRaw >= 12 ? "pm" : "am";
  const hour = hourRaw % 12 || 12;
  if (!minuteRaw) return `${hour}${suffix}`;
  return `${hour}:${String(minuteRaw).padStart(2, "0")}${suffix}`;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function longDate(dateStr: string) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  const monthName = MONTHS[month - 1];
  return `${weekday}, ${day} ${monthName}`;
}

export function whenLabel(date: string, start: string, end: string) {
  return `${longDate(date)} · ${formatTime(start)} to ${formatTime(end)}`;
}

export function placeLabel(kind: VenueKind) {
  switch (kind) {
    case "mall":
      return "Mall";
    case "society":
      return "Society";
    case "corporate":
      return "Corporate office";
    case "lawn":
      return "Lawn";
  }
}

export function statusLabel(status: BookingStatus) {
  switch (status) {
    case "confirmed":
      return "Confirmed";
    case "pending_approval":
      return "Waiting for the host";
    case "payment_due":
      return "Deposit due";
    case "waitlist":
      return "Waitlist";
    case "cancelled":
      return "Cancelled";
    case "declined":
      return "Declined";
  }
}

export function orderLabel(status: OrderStatus) {
  switch (status) {
    case "placed":
      return "Placed";
    case "accepted":
      return "Accepted";
    case "ready":
      return "Ready for Dispatch";
    case "out":
      return "Out for delivery";
    case "delivered":
      return "Delivered";
    case "declined":
      return "Declined";
  }
}
export function slugify(input: string) {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug.slice(0, 60) || "market";
}

export function hostLine(hostName: string, hostKind: "agency" | "venue_team", venueName: string) {
  if (hostKind === "agency") return `Hosted by ${hostName} at ${venueName}`;
  return `${hostName} · ${venueName}`;
}
