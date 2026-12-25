"use client";

import { whenLabel } from "@/lib/format";
import type { MarketEvent } from "@/lib/types";
import React, { useState } from "react";
import { CalendarIcon, CheckCircleIcon, ClockIcon } from "./icons";

export function CalendarReminder({ event }: { event: MarketEvent }) {
  const [phone, setPhone] = useState("");
  const [reminderSaved, setReminderSaved] = useState(false);

  // Generate Google Calendar Link
  const googleCalendarUrl = (() => {
    const title = encodeURIComponent(event.title);
    const details = encodeURIComponent(
      `${event.summary}\n\nVenue: ${event.venue.name}, ${event.venue.area}\nSetup/Entry: ${event.setup}\n\nEvent Hub: https://gate.market/events/${event.slug}`
    );
    const location = encodeURIComponent(`${event.venue.name}, ${event.venue.area}, Pune`);

    // Clean dates format YYYYMMDDTHHmmssZ
    const cleanDate = event.date.replace(/-/g, "");
    const [startH, startM] = event.start.split(":");
    const [endH, endM] = event.end.split(":");
    const startIso = `${cleanDate}T${(startH || "11").padStart(2, "0")}${(startM || "00").padStart(2, "0")}00`;
    const endIso = `${cleanDate}T${(endH || "20").padStart(2, "0")}${(endM || "00").padStart(2, "0")}00`;

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startIso}/${endIso}&details=${details}&location=${location}`;
  })();

  // Download .ics file for Apple Calendar / Outlook
  const downloadIcsFile = () => {
    const cleanDate = event.date.replace(/-/g, "");
    const [startH, startM] = event.start.split(":");
    const [endH, endM] = event.end.split(":");
    const startIso = `${cleanDate}T${(startH || "11").padStart(2, "0")}${(startM || "00").padStart(2, "0")}00`;
    const endIso = `${cleanDate}T${(endH || "20").padStart(2, "0")}${(endM || "00").padStart(2, "0")}00`;

    const icsData = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//GATE Market//Events//EN",
      "BEGIN:VEVENT",
      `SUMMARY:${event.title}`,
      `DESCRIPTION:${event.summary} - https://gate.market/events/${event.slug}`,
      `LOCATION:${event.venue.name}, ${event.venue.area}, Pune`,
      `DTSTART:${startIso}`,
      `DTEND:${endIso}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsData], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${event.slug}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleWhatsAppReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setReminderSaved(true);
  };

  return (
    <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[#E23744]" />
            <h3 className="font-extrabold text-lg text-zinc-900">
              Never Miss this Flea Market
            </h3>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Sync to your calendar or schedule an automated 24-hour WhatsApp reminder.
          </p>
        </div>

        {/* Calendar Sync Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold transition shadow-2xs"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-blue-600" />
            <span>Google Calendar</span>
          </a>

          <button
            type="button"
            onClick={downloadIcsFile}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold transition shadow-2xs cursor-pointer"
          >
            <ClockIcon className="w-3.5 h-3.5 text-zinc-700" />
            <span>Apple / iCal (.ics)</span>
          </button>
        </div>
      </div>

      {/* WhatsApp 24-Hour Reminder Box */}
      <div className="p-4 rounded-2xl bg-[#25D366]/5 border border-[#25D366]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-xs">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.974.551 1.968.847 2.796.847 3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.766-5.767-5.766zm3.394 8.204c-.146.411-.741.764-1.026.812-.275.046-.628.077-1.785-.402-1.373-.568-2.276-1.954-2.344-2.046-.068-.092-.56-1.488-.56-2.115 0-.627.327-.935.443-1.054.116-.118.253-.148.338-.148.085 0 .17.001.243.005.078.005.183-.03.285.217.108.261.368.899.401.965.033.066.055.143.011.23-.044.086-.066.14-.131.217-.066.077-.139.172-.198.23-.066.066-.135.138-.058.27.077.133.342.564.733.912.504.448.929.587 1.062.653.133.066.211.055.289-.033.078-.088.334-.388.423-.52.089-.133.177-.111.299-.066.122.044.773.364.906.431.133.066.222.1.255.155.033.055.033.32-.113.731z" />
            </svg>
          </div>
          <div>
            <h4 className="text-xs font-bold text-zinc-900">
              Get Free 24h WhatsApp Reminder with Venue Directions
            </h4>
            <p className="text-[11px] text-zinc-500">
              We'll send you entry directions and stall discounts one day prior.
            </p>
          </div>
        </div>

        {reminderSaved ? (
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
            <CheckCircleIcon className="w-4 h-4 text-emerald-600" />
            <span>Reminder Scheduled on WhatsApp!</span>
          </div>
        ) : (
          <form onSubmit={handleWhatsAppReminder} className="flex items-center gap-2">
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="px-3 py-1.5 text-xs rounded-xl border border-zinc-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#25D366] w-36 sm:w-44"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-[#25D366] hover:brightness-105 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
            >
              Remind Me
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
