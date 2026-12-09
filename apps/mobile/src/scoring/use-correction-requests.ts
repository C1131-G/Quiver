import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

const requestsKey = (sessionId: string) =>
  ["correction-requests", sessionId] as const;

/** The coach's requests for one session, newest first; needs a connection. */
export const useCorrectionRequests = (sessionId: string, enabled: boolean) =>
  useQuery({
    enabled,
    queryFn: async () => {
      if (!supabase) {
        throw new Error("Supabase is not configured");
      }
      const { data, error } = await supabase
        .from("correction_requests")
        .select("id, arrow_id, proposed_value, reason, status, decision_note")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false });
      if (error) {
        throw new Error("Could not load your correction requests.");
      }
      return data;
    },
    queryKey: requestsKey(sessionId),
  });

export const sendCorrectionRequest = async (request: {
  arrowId: string;
  proposedValue: string;
  reason: string;
  sessionId: string;
}) => {
  if (!supabase) {
    throw new Error("Supabase is not configured");
  }
  const { error } = await supabase.from("correction_requests").insert({
    arrow_id: request.arrowId,
    proposed_value: request.proposedValue,
    reason: request.reason,
    session_id: request.sessionId,
  });
  if (!error) {
    return;
  }
  // 23505: the arrow already has an open request.
  throw new Error(
    error.code === "23505"
      ? "This arrow already has a request waiting for an admin."
      : "Could not send the request. Check your connection and try again."
  );
};

export { requestsKey };
