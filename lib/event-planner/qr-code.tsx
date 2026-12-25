"use client";

import React, { useMemo } from "react";
import { generateQrMatrix } from "./qr-encoder";

interface QrCodeProps {
  value: string;
  size?: number;
  className?: string;
  fgColor?: string;
  bgColor?: string;
}

/**
 * ISO/IEC 18004 compliant Vector SVG QR Code renderer (Byte mode, EC Level M, 2-module quiet zone)
 * for scannable Gate visitor passes, turnstile check-in, UPI standees, and GST invoices.
 */
export function QrCodeSvg({
  value,
  size = 160,
  className = "",
  fgColor = "#0F172A",
  bgColor = "#FFFFFF",
}: QrCodeProps) {
  const matrix = useMemo(() => generateQrMatrix(value || "https://gate.market"), [value]);
  const quietModules = 2;
  const totalModules = matrix.length + quietModules * 2;
  const cellSize = size / totalModules;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={`rounded-xl shadow-xs ${className}`}
      style={{ backgroundColor: bgColor }}
      role="img"
      aria-label={`QR code for ${value}`}
    >
      <rect width={size} height={size} fill={bgColor} />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect
              key={`cell-${r}-${c}`}
              x={(c + quietModules) * cellSize}
              y={(r + quietModules) * cellSize}
              width={cellSize + 0.15}
              height={cellSize + 0.15}
              fill={fgColor}
            />
          ) : null
        )
      )}
    </svg>
  );
}
