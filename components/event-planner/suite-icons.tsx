import React from "react";

export type SuiteIconName =
  | "wizard"
  | "cad"
  | "sparkles"
  | "bookings"
  | "scanner"
  | "audit"
  | "blueprint"
  | "globe"
  | "download"
  | "upload"
  | "printer"
  | "overview"
  | "stalls"
  | "tickets"
  | "finance"
  | "team"
  | "alert"
  | "users"
  | "gate"
  | "festival"
  | "camera"
  | "volumeOn"
  | "volumeOff"
  | "flash"
  | "flip"
  | "keyboard"
  | "check"
  | "ban"
  | "target"
  | "plus"
  | "close"
  | "arrowUpRight"
  | "save"
  | "rocket"
  | "clipboard"
  | "building"
  | "utensils"
  | "music"
  | "pin"
  | "tag"
  | "gift"
  | "search"
  | "clock";

interface SuiteIconProps {
  name: SuiteIconName;
  className?: string;
  strokeWidth?: number;
}

/**
 * Crisp Heroicons/Lucide-style 24x24 outline SVG icons used across Gate Host Studio & Event Suite.
 */
export function SuiteIcon({ name, className = "w-4 h-4", strokeWidth = 1.85 }: SuiteIconProps) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: `shrink-0 ${className}`,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "wizard":
    case "clipboard":
      return (
        <svg {...common}>
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 12h6M9 16h4" />
        </svg>
      );
    case "cad":
    case "blueprint":
      return (
        <svg {...common}>
          <path d="M3 17 17 3l4 4L7 21H3v-4Z" />
          <path d="m14 6 4 4M10 10l2 2M6 14l2 2" />
        </svg>
      );
    case "sparkles":
      return (
        <svg {...common}>
          <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z" />
          <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
        </svg>
      );
    case "bookings":
    case "stalls":
      return (
        <svg {...common}>
          <path d="M3 9l1.5-5h15L21 9v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0V9Z" />
          <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
          <path d="M9 21v-5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v5" />
        </svg>
      );
    case "scanner":
      return (
        <svg {...common}>
          <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M4 17v2a1 1 0 0 0 1 1h2M17 20h2a1 1 0 0 0 1-1v-2" />
          <rect x="7" y="7" width="3" height="3" rx="0.5" />
          <rect x="14" y="7" width="3" height="3" rx="0.5" />
          <rect x="7" y="14" width="3" height="3" rx="0.5" />
          <path d="M14 14h3v3M14 17h1" />
        </svg>
      );
    case "audit":
    case "finance":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 15v-3M12 15V9M17 15v-5" />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8" />
          <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z" />
        </svg>
      );
    case "download":
      return (
        <svg {...common}>
          <path d="M12 3v12m0 0-4-4m4 4 4-4" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
      );
    case "upload":
      return (
        <svg {...common}>
          <path d="M12 15V3m0 0-4 4m4-4 4 4" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
      );
    case "printer":
      return (
        <svg {...common}>
          <path d="M6 9V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v5" />
          <rect x="6" y="14" width="12" height="7" rx="1" />
          <path d="M6 17H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" />
        </svg>
      );
    case "overview":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "tickets":
      return (
        <svg {...common}>
          <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
          <path d="M10 6v12" strokeDasharray="2 2" />
        </svg>
      );
    case "team":
      return (
        <svg {...common}>
          <path d="M12 3 4 6.5v5c0 4.6 3.4 8.6 8 9.5 4.6-.9 8-4.9 8-9.5v-5L12 3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "alert":
      return (
        <svg {...common}>
          <path d="M10.3 3.9 2.3 18a2 2 0 0 0 1.7 3h16a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 19a6.5 6.5 0 0 1 13 0" />
          <circle cx="17" cy="9" r="2.5" />
          <path d="M18.5 13.5a5 5 0 0 1 3 4.5" />
        </svg>
      );
    case "gate":
      return (
        <svg {...common}>
          <path d="M4 21V11a8 8 0 0 1 16 0v10" />
          <path d="M8 21v-9a4 4 0 0 1 8 0v9" />
          <path d="M2 21h20" />
        </svg>
      );
    case "festival":
      return (
        <svg {...common}>
          <path d="M3 20h18M4 20 12 5l8 15" />
          <path d="M12 5v15M8.5 20 12 12l3.5 8" />
        </svg>
      );
    case "camera":
      return (
        <svg {...common}>
          <path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      );
    case "volumeOn":
      return (
        <svg {...common}>
          <path d="M11 5 6 9H3v6h3l5 4V5Z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
        </svg>
      );
    case "volumeOff":
      return (
        <svg {...common}>
          <path d="M11 5 6 9H3v6h3l5 4V5Z" />
          <path d="m21 9-5 6M16 9l5 6" />
        </svg>
      );
    case "flash":
      return (
        <svg {...common}>
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        </svg>
      );
    case "flip":
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-15.5 6.3L3 16" />
          <path d="M3 21v-5h5" />
        </svg>
      );
    case "keyboard":
      return (
        <svg {...common}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M9 13h6" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12.5 2.5 2.5 4.5-5" />
        </svg>
      );
    case "ban":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m5.6 5.6 12.8 12.8" />
        </svg>
      );
    case "target":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "close":
      return (
        <svg {...common}>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      );
    case "arrowUpRight":
      return (
        <svg {...common}>
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      );
    case "save":
      return (
        <svg {...common}>
          <path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
          <path d="M8 4v5h7V4M8 21v-6h8v6" />
        </svg>
      );
    case "rocket":
      return (
        <svg {...common}>
          <path d="M5 13c0-4.5 3.5-8 9.5-9.5-.5 6-4 9.5-8.5 9.5H5Z" />
          <path d="M9 17l-4 2 2-4" />
          <circle cx="14.5" cy="9.5" r="1.5" />
        </svg>
      );
    case "building":
      return (
        <svg {...common}>
          <path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 10h2a2 2 0 0 1 2 2v9M2 21h20" />
          <path d="M8 7h4M8 11h4M8 15h4" />
        </svg>
      );
    case "utensils":
      return (
        <svg {...common}>
          <path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 3v18M17 3c2 0 3 2.5 3 6s-1 5-3 5" />
        </svg>
      );
    case "music":
      return (
        <svg {...common}>
          <path d="M9 18V5l10-2v13" />
          <circle cx="6.5" cy="18.5" r="2.5" />
          <circle cx="16.5" cy="16.5" r="2.5" />
        </svg>
      );
    case "pin":
      return (
        <svg {...common}>
          <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2" />
        </svg>
      );
    case "tag":
      return (
        <svg {...common}>
          <path d="M3 7V3h4l11 11a2.1 2.1 0 0 1 0 3l-1 1a2.1 2.1 0 0 1-3 0L3 7Z" />
          <circle cx="7.5" cy="7.5" r="1" />
        </svg>
      );
    case "gift":
      return (
        <svg {...common}>
          <rect x="3" y="8" width="18" height="4" rx="1" />
          <path d="M12 8v13M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
          <path d="M12 8c-1.5-3-5-3-5-1s3.5 1 5 1Zm0 0c1.5-3 5-3 5-1s-3.5 1-5 1Z" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
  }
}
