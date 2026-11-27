"use client";

import type { QueryClient } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@workspace/ui/lib/utils";
import { useEffect, useState } from "react";

import { compareKeys } from "@/components/compare/use-compare";
import { performanceKeys } from "@/components/performance/use-performance";
import { sessionKeys } from "@/components/sessions/use-sessions";
import { templateKeys } from "@/components/templates/use-templates";
import { STALE_TIME_MS } from "@/lib/query-defaults";
import { supabaseEnv } from "@/lib/supabase/env";
import { subscribeToChanges } from "@/lib/supabase/subscribe-to-changes";
import type { LiveStatus } from "@/lib/supabase/subscribe-to-changes";

/** Queries built from scores; lookups, athletes and accounts are not. */
const SCORE_QUERY_ROOTS = [
  compareKeys.all,
  performanceKeys.all,
  sessionKeys.all,
  templateKeys.all,
] as const;

// A scorer enters a whole end in a burst; refresh once per burst.
const REFRESH_DELAY_MS = 1500;

const SCORE_SOURCES = [
  { table: "sessions" },
  { table: "ends" },
  { table: "arrows" },
] as const;

const STATUS_LABELS: Record<LiveStatus, string> = {
  connecting: "Connecting to live scores",
  live: "Live scores on",
  paused: "Live scores paused",
};

const refreshScores = (queryClient: QueryClient) =>
  Promise.all(
    SCORE_QUERY_ROOTS.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    )
  );

/**
 * While changes are pushed, score data stays fresh until a push says
 * otherwise, so focus and remounts do not refetch it. When the connection
 * drops, the ordinary 30-second freshness and focus refetch take over.
 */
const setScoreFreshness = (queryClient: QueryClient, live: boolean) => {
  for (const queryKey of SCORE_QUERY_ROOTS) {
    queryClient.setQueryDefaults(queryKey, {
      refetchOnWindowFocus: !live,
      staleTime: live ? Number.POSITIVE_INFINITY : STALE_TIME_MS,
    });
  }
};

/** Refreshes score queries once per burst of changes. Returns the cleanup. */
const subscribeToScores = (
  queryClient: QueryClient,
  onStatus: (status: LiveStatus) => void
) => {
  const unsubscribe = subscribeToChanges({
    channelName: "score-changes",
    delayMs: REFRESH_DELAY_MS,
    onStatus: (status) => {
      setScoreFreshness(queryClient, status === "live");
      onStatus(status);
    },
    refresh: () => {
      refreshScores(queryClient);
    },
    sources: SCORE_SOURCES,
  });

  return function unsubscribeFromScores() {
    setScoreFreshness(queryClient, false);
    unsubscribe();
  };
};

/**
 * Keeps every score view current while scorers work in SSAIT_Scorekeeper.
 * Supabase Realtime applies the same RLS as queries, so this sees exactly
 * the rows the admin can read.
 */
export const LiveUpdates = () => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<LiveStatus>(
    supabaseEnv ? "connecting" : "paused"
  );

  useEffect(
    // oxlint-disable-next-line prefer-arrow-callback -- named for stack traces and the effects skill
    function connectToLiveScores() {
      if (!supabaseEnv) {
        return;
      }
      return subscribeToScores(queryClient, setStatus);
    },
    [queryClient]
  );

  return (
    <output
      aria-live="polite"
      className="text-muted-foreground ml-auto flex items-center gap-2 text-xs"
    >
      {/* Filled when live, hollow otherwise; the text says which. */}
      <span
        aria-hidden="true"
        className={cn(
          "size-2 border",
          status === "live"
            ? "border-foreground bg-foreground"
            : "border-muted-foreground"
        )}
      />
      {STATUS_LABELS[status]}
    </output>
  );
};
