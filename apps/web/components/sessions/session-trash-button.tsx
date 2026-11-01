"use client";

import { TrashIcon } from "@phosphor-icons/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useTrashSession } from "./use-sessions";

export const SessionTrashButton = ({
  sessionId,
  title,
}: {
  sessionId: string;
  title: string;
}) => {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const mutation = useTrashSession();
  return (
    <>
      <Button onClick={() => setOpen(true)} variant="outline">
        <TrashIcon aria-hidden="true" data-icon="inline-start" />
        Move to Trash
      </Button>
      <AlertDialog
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            mutation.reset();
          }
          setOpen(nextOpen);
        }}
        open={open}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Move this session to Trash?</AlertDialogTitle>
            <AlertDialogDescription>
              {title} and its score history can be restored by an admin from
              Trash.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {mutation.error ? (
            <p className="text-destructive text-sm" role="alert">
              {mutation.error.message}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={mutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                mutation.mutate(sessionId, {
                  onSuccess: () => {
                    setOpen(false);
                    router.replace("/sessions");
                  },
                });
              }}
            >
              {mutation.isPending ? "Moving…" : "Move to Trash"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
