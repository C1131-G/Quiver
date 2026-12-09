"use client";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useState } from "react";

import { PageHeader } from "@/components/page-header";
import { formatDateTime } from "@/lib/format";

import type { CorrectionRequest } from "./correction-rows";
import { DecisionDialog } from "./decision-dialog";
import { useCorrections } from "./use-corrections";

const STATUS_LABELS = {
  approved: "Approved",
  pending: "Waiting",
  rejected: "Rejected",
} as const;

const RequestRow = ({
  onDecide,
  request,
}: {
  onDecide: (request: CorrectionRequest, approve: boolean) => void;
  request: CorrectionRequest;
}) => (
  <li className="border-border flex flex-wrap items-center gap-4 border p-4">
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <p className="font-medium">
        {request.athleteName} · {request.place}
      </p>
      <p className="text-muted-foreground text-xs">
        {request.currentValue} → {request.proposedValue} · {request.coachName} ·{" "}
        {formatDateTime(request.createdAt)}
      </p>
      <p className="text-xs">{request.reason}</p>
      {request.decisionNote ? (
        <p className="text-muted-foreground text-xs">
          Decision: {request.decisionNote}
        </p>
      ) : null}
    </div>
    {request.status === "pending" ? (
      <div className="flex gap-2">
        <Button onClick={() => onDecide(request, false)} variant="outline">
          Reject
        </Button>
        <Button onClick={() => onDecide(request, true)}>Approve</Button>
      </div>
    ) : (
      <Badge variant="secondary">{STATUS_LABELS[request.status]}</Badge>
    )}
  </li>
);

export const CorrectionsPage = () => {
  const { data, isLoading, error } = useCorrections();
  const [deciding, setDeciding] = useState<{
    approve: boolean;
    request: CorrectionRequest;
  }>();

  return (
    <>
      <PageHeader
        description="Coaches ask for a change after submitting a session. Approving updates the score and logs it."
        title="Corrections"
      />
      {error ? <p role="alert">{error.message}</p> : null}
      {isLoading ? <Skeleton className="h-24 w-full" /> : null}
      {data?.length === 0 ? (
        <p className="text-muted-foreground text-sm">No correction requests.</p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {data?.map((request) => (
          <RequestRow
            key={request.id}
            onDecide={(row, approve) => setDeciding({ approve, request: row })}
            request={request}
          />
        ))}
      </ul>
      <DecisionDialog
        approve={deciding?.approve ?? true}
        key={deciding?.request.id ?? "none"}
        onOpenChange={(open) => {
          if (!open) {
            setDeciding(undefined);
          }
        }}
        request={deciding?.request}
      />
    </>
  );
};
