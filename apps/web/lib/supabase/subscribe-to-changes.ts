import { createClient } from "@/lib/supabase/client";

export type LiveStatus = "connecting" | "live" | "paused";

export interface ChangeSource {
  filter?: string;
  table: "arrows" | "ends" | "sessions";
}

/**
 * Subscribes to table changes and refreshes once per burst: the first change
 * starts the wait, later ones join it. Reconnecting also refreshes, because
 * nothing that changed while disconnected was pushed. Returns the cleanup.
 */
export const subscribeToChanges = ({
  channelName,
  delayMs,
  onStatus,
  refresh,
  sources,
}: {
  channelName: string;
  delayMs: number;
  onStatus: (status: LiveStatus) => void;
  refresh: () => void;
  sources: readonly ChangeSource[];
}) => {
  const supabase = createClient();
  let pending: ReturnType<typeof setTimeout> | undefined;
  const scheduleRefresh = () => {
    pending ??= setTimeout(() => {
      pending = undefined;
      refresh();
    }, delayMs);
  };

  const channel = supabase.channel(channelName);
  for (const source of sources) {
    // An absent filter must stay absent, so the source is spread as it is.
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", ...source },
      scheduleRefresh
    );
  }
  let wasLive = false;
  channel.subscribe((state) => {
    if (state === "SUBSCRIBED") {
      onStatus("live");
      if (wasLive) {
        refresh();
      }
      wasLive = true;
    } else if (
      state === "CHANNEL_ERROR" ||
      state === "TIMED_OUT" ||
      state === "CLOSED"
    ) {
      onStatus("paused");
    }
  });

  return function unsubscribeFromChanges() {
    clearTimeout(pending);
    supabase.removeChannel(channel);
  };
};
