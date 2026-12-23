"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { StaffSnapshot } from "@/app/api/staff/live/route";
import { useLive, type LiveEvent } from "@/lib/use-live";

/** Live snapshot of orders, requests and sold-out items for staff screens. */
export const useStaffLive = (initial: StaffSnapshot, onEvent?: (event: LiveEvent) => void) => {
  const [snapshot, setSnapshot] = useState(initial);
  const router = useRouter();

  const refresh = useCallback(async () => {
    const response = await fetch("/api/staff/live", { cache: "no-store" });
    if (response.status === 401) {
      router.push("/login");
      return;
    }
    if (response.ok) setSnapshot((await response.json()) as StaffSnapshot);
  }, [router]);

  const status = useLive({ kind: "restaurant", restaurantId: initial.restaurantId }, refresh, onEvent);
  return { snapshot, setSnapshot, refresh, status };
};

/** Re-renders every `intervalMs` so elapsed-time labels stay current. */
export const useNow = (intervalMs = 15_000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
};

/** Two soft notes from WebAudio: no audio file to load, works offline. */
export const playChime = (context: AudioContext) => {
  const start = context.currentTime;
  [880, 1320].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    const at = start + index * 0.16;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.25, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.55);
  });
};
