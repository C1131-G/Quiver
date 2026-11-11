"use client";

import { DotsThreeIcon } from "@phosphor-icons/react";
import { Button } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { useState } from "react";

import { SessionAdminDialog } from "./session-admin-dialog";
import type {
  SessionAdminKind,
  SessionAdminTarget,
} from "./session-admin-dialog";

/** Reset, status and scorer actions for one session. */
export const SessionAdminMenu = ({
  label,
  target,
}: {
  label?: string;
  target: SessionAdminTarget;
}) => {
  const [kind, setKind] = useState<SessionAdminKind | null>(null);
  // The target at open time stays while the dialog is open.
  const [opened, setOpened] = useState<SessionAdminTarget | null>(null);
  const open = (next: SessionAdminKind) => {
    setOpened(target);
    setKind(next);
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              aria-label={label ?? `Manage ${target.athleteName}'s session`}
              size="icon-sm"
              variant="outline"
            />
          }
        >
          <DotsThreeIcon aria-hidden="true" weight="bold" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => open("status")}>
            Change status
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => open("scorer")}>
            Change scorer
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => open("reset")} variant="destructive">
            Reset session
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SessionAdminDialog
        kind={kind}
        onOpenChange={(next) => {
          if (!next) {
            setKind(null);
          }
        }}
        target={opened}
      />
    </>
  );
};
