"use client";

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

import type { AthleteRow } from "./use-athletes";
import { useTrashAthlete } from "./use-athletes";

export const AthleteTrashDialog = ({
  athlete,
  onOpenChange,
  open,
}: {
  athlete: AthleteRow | undefined;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) => {
  const mutation = useTrashAthlete();
  return (
    <AlertDialog
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          mutation.reset();
          onOpenChange(false);
        }
      }}
      open={open}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Move {athlete?.full_name} to Trash?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This hides the athlete from normal lists. An admin can restore them
            from Trash. Session history remains attached, so an athlete with
            history cannot be permanently deleted.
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
            disabled={!athlete || mutation.isPending}
            onClick={(event) => {
              event.preventDefault();
              if (athlete) {
                mutation.mutate(athlete.id, {
                  onSuccess: () => onOpenChange(false),
                });
              }
            }}
          >
            {mutation.isPending ? "Moving…" : "Move to Trash"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
