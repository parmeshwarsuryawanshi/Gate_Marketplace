"use client";

import { defaultPreview } from "@/lib/state";
import type { ActionResult, PreviewState } from "@/lib/types";

let current = defaultPreview();
const serverSnapshot = defaultPreview();
let booted = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() {
  return current;
}

export function getServerSnapshot() {
  return serverSnapshot;
}

export function getBooted() {
  return booted;
}

export function getServerBooted() {
  return false;
}

export async function refresh() {
  try {
    const response = await fetch("/api/boot", { cache: "no-store" });
    if (!response.ok) return;
    const data = (await response.json()) as { state: PreviewState };
    current = data.state;
    booted = true;
    emit();
  } catch {
    // Silently ignore transient network or connection errors during background refresh
  }
}

export const refreshBoot = refresh;

export async function postJson(url: string, body: unknown) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as { result: ActionResult; state?: PreviewState };
    if (data.state) {
      current = data.state;
      booted = true;
      emit();
    }
    return data.result ?? { ok: false as const, message: "The server did not answer." };
  } catch {
    return { ok: false as const, message: "Could not reach the server." };
  }
}

export function newId(prefix: string) {
  const token =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${token}`;
}
