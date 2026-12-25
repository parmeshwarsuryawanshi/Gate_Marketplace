import React from "react";

/**
 * Concept A (Refined): Doorway G Mark
 * Rounded Gate Crimson squircle containing an architectural doorway arch fused
 * with a clean geometric 'G' crossbar so it reads crisply at 16px and 64px.
 */
export function DoorwayGMark({
  className = "w-8 h-8",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="#E23744" />
      <path
        d="M27.2 15.2C25.9 11.9 23.1 10 19.6 10C14.7 10 11.2 13.7 11.2 19.3V26.2C11.2 28.4 12.9 30 15.1 30H24.6C26.7 30 28.2 28.5 28.2 26.4V20.5H20.4"
        stroke="#FFFFFF"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="28.2" cy="14.2" r="2.1" fill="#F59E0B" />
    </svg>
  );
}

/**
 * Concept C: Ticket Gate Mark
 * Side-notched ticket silhouette with a central doorway arch, reserved for
 * Visitor Passes, Turnstile QR Check-In, Crew Badges & Standees.
 */
export function TicketGateMark({
  className = "w-9 h-7",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <path
        d="M6 2C3.79086 2 2 3.79086 2 6V12.2C4.55 12.2 6.6 14.25 6.6 16.8C6.6 19.35 4.55 21.4 2 21.4V28C2 30.2091 3.79086 32 6 32H42C44.2091 32 46 30.2091 46 28V21.4C43.45 21.4 41.4 19.35 41.4 16.8C41.4 14.25 43.45 12.2 46 12.2V6C46 3.79086 44.2091 2 42 2H6Z"
        fill="#E23744"
      />
      <path
        d="M17.5 24.5V16C17.5 12.4101 20.4101 9.5 24 9.5C27.5899 9.5 30.5 12.4101 30.5 16V24.5"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="35.5" cy="9.5" r="2.2" fill="#F59E0B" />
    </svg>
  );
}

/**
 * Gate Brand Lockup (Concepts A + B + C unified system)
 */
export function BrandLogo({
  variant = "lockup",
  size = "md",
  tone = "ink",
  className = "",
}: {
  variant?: "lockup" | "wordmark" | "mark" | "ticket";
  size?: "sm" | "md" | "lg";
  tone?: "ink" | "crimson";
  className?: string;
}) {
  const markSize =
    size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-8 h-8";
  const textSize =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-2xl sm:text-[26px]"
      : "text-xl";
  const wordColor = tone === "crimson" ? "text-[#E23744]" : "text-[#0F172A]";

  if (variant === "mark") {
    return <DoorwayGMark className={`${markSize} ${className}`} />;
  }

  if (variant === "ticket") {
    const tSize =
      size === "sm" ? "w-8 h-6" : size === "lg" ? "w-12 h-9" : "w-10 h-7";
    return <TicketGateMark className={`${tSize} ${className}`} />;
  }

  if (variant === "wordmark") {
    return (
      <span
        className={`inline-flex items-baseline font-black tracking-tight ${textSize} ${wordColor} ${className}`}
      >
        <span>gate</span>
        <span className="inline-block w-[0.26em] h-[0.26em] rounded-full bg-[#F59E0B] ml-[0.06em]" />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <DoorwayGMark className={`${markSize} shrink-0`} />
      <span
        className={`inline-flex items-baseline font-black tracking-tight leading-none ${textSize} ${wordColor}`}
      >
        <span>gate</span>
        <span className="inline-block w-[0.26em] h-[0.26em] rounded-full bg-[#F59E0B] ml-[0.06em]" />
      </span>
    </span>
  );
}
