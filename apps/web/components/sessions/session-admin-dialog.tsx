"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field";
import { Textarea } from "@workspace/ui/components/textarea";
import { useId, useState } from "react";

import { FilterSelect } from "@/components/filters/filter-select";
import { useAccounts } from "@/components/scorers/use-scorers";
import type { Database } from "@/lib/supabase/database.types";

import {
  useResetSession,
  useSetSessionScorer,
  useSetSessionStatus,
} from "./use-session-admin";

type SessionStatus = Database["public"]["Enums"]["session_status"];

export type SessionAdminKind = "reset" | "scorer" | "status";

/** The session an admin dialog opened with; a refetch never changes it. */
export interface SessionAdminTarget {
  athleteName: string;
  id: string;
  scorerId: string | null;
  status: SessionStatus;
}

const STATUS_OPTIONS = [
  { label: "In progress", value: "in_progress" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
] satisfies { label: string; value: SessionStatus }[];

const isStatus = (value: string): value is SessionStatus =>
  STATUS_OPTIONS.some((option) => option.value === value);

const ReasonField = ({
  onChange,
  value,
}: {
  onChange: (value: string) => void;
  value: string;
}) => {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>Reason</FieldLabel>
      <Textarea
        id={id}
        maxLength={500}
        onChange={(event) => onChange(event.target.value)}
        required
        value={value}
      />
      <FieldDescription>
        Kept in the session history so the change can be traced.
      </FieldDescription>
    </Field>
  );
};

const ResetBody = ({
  onDone,
  target,
}: {
  onDone: () => void;
  target: SessionAdminTarget;
}) => {
  const mutation = useResetSession();
  const [reason, setReason] = useState("");
  const ready = reason.trim().length > 0 && !mutation.isPending;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) {
          mutation.mutate(
            { reason: reason.trim(), sessionId: target.id },
            { onSuccess: onDone }
          );
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>Reset the session of {target.athleteName}?</DialogTitle>
        <DialogDescription>
          Every score is cleared and the session goes back to In progress, so
          the scorer can start again. The removed scores stay in the session
          history.
        </DialogDescription>
      </DialogHeader>
      <ReasonField onChange={setReason} value={reason} />
      {mutation.error ? (
        <FieldError>{mutation.error.message}</FieldError>
      ) : null}
      <DialogFooter>
        <Button disabled={!ready} type="submit" variant="destructive">
          {mutation.isPending ? "Resetting…" : "Reset session"}
        </Button>
      </DialogFooter>
    </form>
  );
};

const StatusBody = ({
  onDone,
  target,
}: {
  onDone: () => void;
  target: SessionAdminTarget;
}) => {
  const mutation = useSetSessionStatus();
  const [chosenStatus, setChosenStatus] = useState<SessionStatus | null>(null);
  const status = chosenStatus ?? target.status;
  const [reason, setReason] = useState("");
  const ready =
    reason.trim().length > 0 && status !== target.status && !mutation.isPending;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) {
          mutation.mutate(
            { reason: reason.trim(), sessionId: target.id, status },
            { onSuccess: onDone }
          );
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>Change status</DialogTitle>
        <DialogDescription>
          Session of {target.athleteName}.
          {status === "cancelled"
            ? " A cancelled session counts nowhere and leaves the results."
            : ""}
        </DialogDescription>
      </DialogHeader>
      <FilterSelect
        className="w-full"
        items={STATUS_OPTIONS}
        label="Status"
        onChange={(next) => {
          if (isStatus(next)) {
            setChosenStatus(next);
          }
        }}
        value={status}
      />
      <ReasonField onChange={setReason} value={reason} />
      {mutation.error ? (
        <FieldError>{mutation.error.message}</FieldError>
      ) : null}
      <DialogFooter>
        <Button disabled={!ready} type="submit">
          {mutation.isPending ? "Saving…" : "Save status"}
        </Button>
      </DialogFooter>
    </form>
  );
};

const ScorerBody = ({
  onDone,
  target,
}: {
  onDone: () => void;
  target: SessionAdminTarget;
}) => {
  const accounts = useAccounts();
  const mutation = useSetSessionScorer();
  const [chosenScorerId, setChosenScorerId] = useState<string | null>(null);
  const scorerId = chosenScorerId ?? target.scorerId ?? "";
  const scorers = (accounts.data ?? []).filter(
    (account) =>
      account.role === "scorer" &&
      (account.is_active || account.id === target.scorerId)
  );
  const ready =
    scorerId !== "" && scorerId !== target.scorerId && !mutation.isPending;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) {
          mutation.mutate(
            { scorerId, sessionId: target.id },
            { onSuccess: onDone }
          );
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>Change scorer</DialogTitle>
        <DialogDescription>
          The session moves to the new scorer phone the next time it syncs.
        </DialogDescription>
      </DialogHeader>
      <FilterSelect
        className="w-full"
        items={scorers.map((account) => ({
          label: `${account.full_name} (${account.login_id})`,
          value: account.id,
        }))}
        label="Scorer"
        onChange={setChosenScorerId}
        value={scorerId}
      />
      {accounts.error ? (
        <FieldError>{accounts.error.message}</FieldError>
      ) : null}
      {mutation.error ? (
        <FieldError>{mutation.error.message}</FieldError>
      ) : null}
      <DialogFooter>
        <Button disabled={!ready} type="submit">
          {mutation.isPending ? "Saving…" : "Save scorer"}
        </Button>
      </DialogFooter>
    </form>
  );
};

/** Reset, status and scorer edits for one session, in one dialog. */
export const SessionAdminDialog = ({
  kind,
  onOpenChange,
  target,
}: {
  kind: SessionAdminKind | null;
  onOpenChange: (open: boolean) => void;
  target: SessionAdminTarget | null;
}) => {
  const close = () => onOpenChange(false);
  return (
    <Dialog onOpenChange={onOpenChange} open={kind !== null && target !== null}>
      <DialogContent>
        {target && kind === "reset" ? (
          <ResetBody onDone={close} target={target} />
        ) : null}
        {target && kind === "status" ? (
          <StatusBody onDone={close} target={target} />
        ) : null}
        {target && kind === "scorer" ? (
          <ScorerBody onDone={close} target={target} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
