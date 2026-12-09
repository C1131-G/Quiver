"use client";

import { Button } from "@workspace/ui/components/button";
import { toast } from "sonner";

import { formatDateTime } from "@/lib/format";

import { useResetRequests, useResolveResetRequest } from "./use-reset-requests";

/** Shown only while a coach is waiting; resolve after resetting their password. */
export const ResetRequestsPanel = () => {
  const { data: requests } = useResetRequests();
  const resolve = useResolveResetRequest();
  if (!requests?.length) {
    return null;
  }
  return (
    <section
      aria-label="Password reset requests"
      className="mb-4 rounded-lg border p-4"
    >
      <h2 className="mb-2 text-sm font-medium">
        Password reset requests ({requests.length})
      </h2>
      <ul className="flex flex-col gap-2">
        {requests.map((request) => (
          <li
            className="flex items-center justify-between gap-2 text-sm"
            key={request.id}
          >
            <span>
              <span className="font-mono">{request.login_id}</span>{" "}
              <span className="text-muted-foreground">
                asked {formatDateTime(request.requested_at)}
              </span>
            </span>
            <Button
              disabled={resolve.isPending}
              onClick={() =>
                resolve.mutate(request.id, {
                  onError: (error) => toast.error(error.message),
                })
              }
              size="sm"
              variant="outline"
            >
              Mark done
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground mt-2 text-xs">
        Use Reset password on the coach, share the temporary password, then mark
        the request done.
      </p>
    </section>
  );
};
