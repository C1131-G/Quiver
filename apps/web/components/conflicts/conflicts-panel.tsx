"use client";

import { Button } from "@workspace/ui/components/button";
import { toast } from "sonner";

import { formatDateTime } from "@/lib/format";

import { useConflicts, useResolveConflict } from "./use-conflicts";

/** Shown only when two phones changed the same arrow and one change lost. */
export const ConflictsPanel = () => {
  const { data: conflicts } = useConflicts();
  const resolve = useResolveConflict();
  if (!conflicts?.length) {
    return null;
  }
  return (
    <section
      aria-label="Sync conflicts"
      className="border-destructive/50 mb-4 rounded-lg border p-4"
    >
      <h2 className="mb-2 text-sm font-medium">
        Two phones changed the same arrow ({conflicts.length})
      </h2>
      <ul className="flex flex-col gap-2">
        {conflicts.map((conflict) => (
          <li
            className="flex items-center justify-between gap-2 text-sm"
            key={conflict.id}
          >
            <span>
              Kept <strong>{conflict.kept_value}</strong> (
              {conflict.kept_device ?? "unknown device"}), dropped{" "}
              <strong>{conflict.dropped_value}</strong> (
              {conflict.dropped_device ?? "unknown device"}){" "}
              <span className="text-muted-foreground">
                {formatDateTime(conflict.detected_at)}
              </span>
            </span>
            <Button
              disabled={resolve.isPending}
              onClick={() =>
                resolve.mutate(conflict.id, {
                  onError: (error) => toast.error(error.message),
                })
              }
              size="sm"
              variant="outline"
            >
              Mark reviewed
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground mt-2 text-xs">
        The latest change was kept. Check the scorecard if the dropped value
        looks right.
      </p>
    </section>
  );
};
