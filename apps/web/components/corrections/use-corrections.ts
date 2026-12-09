"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { performanceKeys } from "@/components/performance/use-performance";
import { sessionKeys } from "@/components/sessions/use-sessions";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { loadError } from "@/lib/supabase/load-error";

import { requestRowsSchema, toRequests } from "./correction-rows";

export const correctionKeys = { all: ["correction-requests"] as const };

const REQUEST_SELECT = `
  id, proposed_value, reason, status, created_at, decision_note,
  requester:profiles!requested_by(full_name),
  arrow:arrows(value, arrow_no, end:ends(end_no, round:rounds(round_no))),
  session:sessions(session_date, athlete:athletes(full_name))
`;

export const correctionsQuery = () =>
  queryOptions({
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("correction_requests")
        .select(REQUEST_SELECT)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) {
        throw loadError("Could not load correction requests.", error);
      }
      return toRequests(requestRowsSchema.parse(data));
    },
    queryKey: correctionKeys.all,
  });

export const useCorrections = () => useQuery(correctionsQuery());

export const useDecideCorrection = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      approve,
      id,
      note,
    }: {
      approve: boolean;
      id: string;
      note: string;
    }) => {
      const args: Database["public"]["Functions"]["decide_correction_request"]["Args"] =
        { p_approve: approve, p_id: id };
      if (note.trim() !== "") {
        args.p_note = note.trim();
      }
      const { error } = await createClient().rpc(
        "decide_correction_request",
        args
      );
      if (error) {
        throw new Error("Could not save the decision. Try again.");
      }
    },
    // An approved correction changes scores, so every score view refetches.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: correctionKeys.all }),
        queryClient.invalidateQueries({ queryKey: performanceKeys.all }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
      ]),
  });
};
