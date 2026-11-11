"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { compareKeys } from "@/components/compare/use-compare";
import { performanceKeys } from "@/components/performance/use-performance";
import { templateKeys } from "@/components/templates/use-templates";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

import { sessionKeys } from "./use-sessions";

type SessionStatus = Database["public"]["Enums"]["session_status"];

/** A session's scores and status feed every list, chart and comparison. */
const useRefreshSessions = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
      queryClient.invalidateQueries({ queryKey: templateKeys.all }),
      queryClient.invalidateQueries({ queryKey: performanceKeys.all }),
      queryClient.invalidateQueries({ queryKey: compareKeys.all }),
    ]);
};

/** Clears every score of one session and reopens it. */
export const useResetSession = () => {
  const refresh = useRefreshSessions();
  return useMutation({
    mutationFn: async ({
      reason,
      sessionId,
    }: {
      reason: string;
      sessionId: string;
    }) => {
      const { error } = await createClient().rpc("admin_reset_session", {
        p_reason: reason,
        p_session_id: sessionId,
      });
      if (error) {
        throw new Error("Could not reset this session.");
      }
    },
    onSuccess: refresh,
  });
};

export const useSetSessionStatus = () => {
  const refresh = useRefreshSessions();
  return useMutation({
    mutationFn: async ({
      reason,
      sessionId,
      status,
    }: {
      reason: string;
      sessionId: string;
      status: SessionStatus;
    }) => {
      const { error } = await createClient().rpc("admin_set_session_status", {
        p_reason: reason,
        p_session_id: sessionId,
        p_status: status,
      });
      if (error) {
        throw new Error("Could not change the session status.");
      }
    },
    onSuccess: refresh,
  });
};

export const useSetSessionScorer = () => {
  const refresh = useRefreshSessions();
  return useMutation({
    mutationFn: async ({
      scorerId,
      sessionId,
    }: {
      scorerId: string;
      sessionId: string;
    }) => {
      const { error } = await createClient().rpc("admin_set_session_scorer", {
        p_scorer_id: scorerId,
        p_session_id: sessionId,
      });
      if (error) {
        throw new Error("Could not change the scorer.");
      }
    },
    onSuccess: refresh,
  });
};

/** Moves every session started from a scheduled plan to Trash. */
export const useTrashTemplateSessions = () => {
  const refresh = useRefreshSessions();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (templateId: string) => {
      const { error } = await createClient().rpc(
        "admin_trash_template_sessions",
        { p_template_id: templateId }
      );
      if (error) {
        throw new Error("Could not move these sessions to Trash.");
      }
    },
    onSuccess: async () => {
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ["trash"] });
    },
  });
};
