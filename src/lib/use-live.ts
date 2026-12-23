"use client";

import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

export type LiveStatus = "connecting" | "live" | "reconnecting";

/**
 * Where to listen. Staff join their restaurant's private channel (the database
 * checks membership); a guest joins their table's public channel, whose name
 * is as secret as the QR code.
 */
export type LiveTopic = { kind: "restaurant"; restaurantId: string } | { kind: "table"; token: string };

export type LiveEvent = { type: string };

/**
 * Calls `refresh` whenever the database broadcasts a change and every time the
 * channel (re)connects, so a screen that missed events while offline catches up
 * instead of silently drifting.
 */
export const useLive = (topic: LiveTopic | null, refresh: () => void | Promise<void>, onEvent?: (event: LiveEvent) => void) => {
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const refreshRef = useRef(refresh);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    refreshRef.current = refresh;
    onEventRef.current = onEvent;
  });

  const name = topic ? (topic.kind === "restaurant" ? `restaurant:${topic.restaurantId}` : `table:${topic.token}`) : null;
  const isPrivate = topic?.kind === "restaurant";

  useEffect(() => {
    if (!name) return;
    const supabase = supabaseBrowser();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    // Coalesce bursts (a table settling five orders) into one fetch.
    const scheduleRefresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void refreshRef.current(), 150);
    };

    const channel = supabase.channel(name, { config: { private: isPrivate } }).on("broadcast", { event: "change" }, ({ payload }) => {
      const event = payload as LiveEvent;
      if (event && typeof event.type === "string") onEventRef.current?.(event);
      scheduleRefresh();
    });

    const join = async () => {
      // Private channels are authorised with the user's access token.
      if (isPrivate) await supabase.realtime.setAuth();
      if (cancelled) return;
      channel.subscribe((state) => {
        if (state === "SUBSCRIBED") {
          setStatus("live");
          scheduleRefresh();
        } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT" || state === "CLOSED") {
          if (!cancelled) setStatus("reconnecting");
        }
      });
    };
    void join();

    // Phones suspend tabs; catch up as soon as the guest looks again.
    const onVisible = () => {
      if (document.visibilityState === "visible") scheduleRefresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [name, isPrivate]);

  return status;
};
