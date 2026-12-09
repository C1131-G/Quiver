"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { useState } from "react";

import type { CorrectionRequest } from "./correction-rows";
import { useDecideCorrection } from "./use-corrections";

/**
 * Approve or reject one request. It keeps the row it opened with, so a
 * refetch behind it cannot change what the admin is deciding on.
 */
export const DecisionDialog = ({
  approve,
  onOpenChange,
  request,
}: {
  approve: boolean;
  onOpenChange: (open: boolean) => void;
  request: CorrectionRequest | undefined;
}) => {
  const [note, setNote] = useState("");
  const mutation = useDecideCorrection();
  return (
    <Dialog onOpenChange={onOpenChange} open={request !== undefined}>
      <DialogContent>
        {request ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate(
                { approve, id: request.id, note },
                { onSuccess: () => onOpenChange(false) }
              );
            }}
          >
            <DialogHeader>
              <DialogTitle>
                {approve ? "Approve correction" : "Reject correction"}
              </DialogTitle>
              <DialogDescription>
                {request.athleteName}, {request.place}: {request.currentValue} →{" "}
                {request.proposedValue}.
                {approve ? " The score changes and is logged." : ""}
              </DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="decision-note">Note (optional)</FieldLabel>
              <Input
                id="decision-note"
                maxLength={500}
                onChange={(event) => setNote(event.target.value)}
                value={note}
              />
            </Field>
            {mutation.error ? (
              <FieldError>{mutation.error.message}</FieldError>
            ) : null}
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancel
              </DialogClose>
              <Button
                disabled={mutation.isPending}
                type="submit"
                variant={approve ? "default" : "destructive"}
              >
                {approve ? "Approve" : "Reject"}
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
