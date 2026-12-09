"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import { createClient } from "@/lib/supabase/client";
import { loadError } from "@/lib/supabase/load-error";

const conflictSchema = z.object({
  detected_at: z.string(),
  dropped_device: z.string().nullable(),
  dropped_value: z.string(),
  id: z.number(),
  kept_device: z.string().nullable(),
  kept_value: z.string(),
});

export type SyncConflict = z.output<typeof conflictSchema>;

export const conflictKeys = { open: ["sync-conflicts", "open"] as const };

export const conflictsQuery = () =>
  queryOptions({
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("sync_conflicts")
        .select(
          "id, detected_at, kept_value, dropped_value, kept_device, dropped_device"
        )
        .is("resolved_at", null)
        .order("detected_at", { ascending: false })
        .limit(50);
      if (error) {
        throw loadError("Could not load sync conflicts.", error);
      }
      return conflictSchema.array().parse(data);
    },
    queryKey: conflictKeys.open,
  });

export const useConflicts = () => useQuery(conflictsQuery());

export const useResolveConflict = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { error } = await createClient().rpc("resolve_sync_conflict", {
        p_id: id,
      });
      if (error) {
        throw loadError("Could not mark the conflict reviewed.", error);
      }
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: conflictKeys.open }),
  });
};
