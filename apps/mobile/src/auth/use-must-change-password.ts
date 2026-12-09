import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";

export const mustChangePasswordKey = ["my-account-state"] as const;

/**
 * Whether this coach still has the temporary password an admin set. Offline
 * the answer is "no", so a coach is never locked out at the range.
 */
export const useMustChangePassword = (signedIn: boolean) =>
  useQuery({
    enabled: signedIn,
    queryFn: async () => {
      if (!supabase) {
        return false;
      }
      const { data, error } = await supabase.rpc("my_account_state");
      return error ? false : Boolean(data?.[0]?.must_change_password);
    },
    queryKey: mustChangePasswordKey,
    staleTime: Number.POSITIVE_INFINITY,
  });
