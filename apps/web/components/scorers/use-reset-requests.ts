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
import { parseTableRows } from "@/lib/supabase/table-rows";

const resetRequestSchema = z.object({
  id: z.string(),
  login_id: z.string(),
  requested_at: z.string(),
});

export const resetRequestKeys = { open: ["password-reset-requests"] as const };

/** Coaches who tapped "Forgot password" and are waiting on an admin. */
export const resetRequestsQuery = () =>
  queryOptions({
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("password_reset_requests")
        .select("id, login_id, requested_at")
        .eq("status", "pending")
        .order("requested_at");
      if (error) {
        throw loadError("Could not load password reset requests.", error);
      }
      return parseTableRows(
        resetRequestSchema,
        data,
        "Could not load password reset requests."
      );
    },
    queryKey: resetRequestKeys.open,
  });

export const useResetRequests = () => useQuery(resetRequestsQuery());

/** Marks a request handled once the admin has set a temporary password. */
export const useResolveResetRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await createClient().rpc("resolve_password_reset", {
        p_id: id,
      });
      if (error) {
        throw loadError("Could not close the request.", error);
      }
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: resetRequestKeys.open }),
  });
};

/** Ends every session a coach has; unsent scores stay on their phone. */
export const useSignOutEverywhere = () =>
  useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await createClient().rpc("admin_sign_out_everywhere", {
        p_user_id: userId,
      });
      if (error) {
        throw loadError("Could not sign the account out.", error);
      }
    },
  });

/** Clears a coach's wrong-password lockout straight away. */
export const useUnlockAccount = () =>
  useMutation({
    mutationFn: async (loginId: string) => {
      const { error } = await createClient().rpc("admin_unlock_account", {
        p_login_id: loginId,
      });
      if (error) {
        throw loadError("Could not unlock the account.", error);
      }
    },
  });
