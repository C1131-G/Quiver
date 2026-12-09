"use client";

import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";

import { fetchTemplateResults } from "@/components/templates/use-template-results";
import { createClient } from "@/lib/supabase/client";
import { supabaseEnv } from "@/lib/supabase/env";
import { loadError } from "@/lib/supabase/load-error";
import { subscribeToChanges } from "@/lib/supabase/subscribe-to-changes";
import type { LiveStatus } from "@/lib/supabase/subscribe-to-changes";
import { parseTableRows } from "@/lib/supabase/table-rows";

// Short enough to feel instant, long enough to join one arrow's row changes.
const REFRESH_DELAY_MS = 300;
// Without pushed changes a projector screen has no focus events to rely on.
const PAUSED_POLL_MS = 10_000;

export const scoreboardKeys = {
  template: (templateId: string) => ["scoreboard", templateId] as const,
};

const LOAD_MESSAGE = "Could not load the scoreboard.";

const liveSessionSchema = z.object({
  athlete_id: z.uuid(),
  category: z.object({ name: z.string() }).nullable(),
  entry_mode: z.string().nullable(),
  id: z.uuid(),
  rounds: z.array(
    z.object({
      distance: z.object({ meters: z.number().int() }).nullable(),
      ends: z.array(
        z.object({
          arrows: z.array(
            z.object({ arrow_no: z.number().int(), value: z.string() })
          ),
          end_no: z.number().int(),
          submitted_at: z.string().nullable(),
        })
      ),
      round_no: z.number().int(),
    })
  ),
  started_at: z.iso.datetime({ offset: true }),
  status: z.string(),
});

const fetchLiveSessions = async (templateId: string) => {
  const { data, error } = await createClient()
    .from("sessions")
    .select(
      "id, athlete_id, started_at, status, entry_mode, category:categories(name), rounds(round_no, distance:distances(meters), ends(end_no, submitted_at, arrows(arrow_no, value)))"
    )
    .eq("template_id", templateId)
    .not("status", "in", "(cancelled,withdrawn)")
    .is("trashed_at", null)
    .order("round_no", { referencedTable: "rounds" });
  if (error) {
    throw loadError(LOAD_MESSAGE, error);
  }
  return parseTableRows(liveSessionSchema, data, LOAD_MESSAGE);
};

const scoreboardScoresQuery = (templateId: string) =>
  queryOptions({
    queryFn: async () => {
      const [sessions, summaries] = await Promise.all([
        fetchLiveSessions(templateId),
        fetchTemplateResults(templateId),
      ]);
      return { sessions, summaries };
    },
    queryKey: scoreboardKeys.template(templateId),
  });

/** Refreshes this board's scores as scorers enter arrows. */
const useScoreboardChannel = (templateId: string) => {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<LiveStatus>(
    supabaseEnv ? "connecting" : "paused"
  );

  useEffect(
    // oxlint-disable-next-line prefer-arrow-callback -- named for stack traces and the effects skill
    function connectToScoreboardChanges() {
      if (!supabaseEnv) {
        return;
      }
      const refresh = () => {
        queryClient.invalidateQueries({
          queryKey: scoreboardKeys.template(templateId),
        });
      };
      return subscribeToChanges({
        channelName: `scoreboard:${templateId}`,
        delayMs: REFRESH_DELAY_MS,
        onStatus: (next) => {
          setStatus(next);
          // Arrows can land between the first load and the subscription.
          if (next === "live") {
            refresh();
          }
        },
        refresh,
        sources: [
          { filter: `template_id=eq.${templateId}`, table: "sessions" },
          { table: "ends" },
          { table: "arrows" },
        ],
      });
    },
    [queryClient, templateId]
  );

  return status;
};

export const useScoreboardScores = (templateId: string) => {
  const status = useScoreboardChannel(templateId);
  const scores = useQuery({
    ...scoreboardScoresQuery(templateId),
    refetchInterval: status === "live" ? false : PAUSED_POLL_MS,
  });
  return { scores, status };
};
