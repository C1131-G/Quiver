import { eq, useLiveQuery } from "@tanstack/react-db";
import type { EntryMode } from "@workspace/shared/submission";
import { Ellipsis } from "lucide-react-native";
import { useState } from "react";
import { Alert, View } from "react-native";
import { toast } from "sonner-native";
import { withUniwind } from "uniwind";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useScorerDb } from "@/db/scorer-db-context";

import {
  abandonSession,
  submitSession,
  withdrawAthlete,
} from "./close-session";
import { SubmitSheet, WithdrawSheet } from "./close-sheets";
import { sessionCanBeSubmitted } from "./entry-gate";
import type { RoundCard } from "./use-scorecard";
import { arrowProgress } from "./use-scorecard";

const MoreIcon = withUniwind(Ellipsis);

const SAVE_FAILED = "Could not save on this phone. Try again.";

/** Live form of canDiscard, for the button's label and warning. */
const useCanDiscard = (sessionId: string) => {
  const { db } = useScorerDb();
  const { data: queued } = useLiveQuery({
    query: (query) =>
      query
        .from({ entry: db.outbox })
        .where(({ entry }) => eq(entry.id, `sessions:${sessionId}`))
        .findOne(),
    queryKey: ["scoring", "session-queued", sessionId],
  });
  const { data: sent } = useLiveQuery({
    query: (query) =>
      query
        .from({ sent: db.sentSessions })
        .where(({ sent: row }) => eq(row.id, sessionId))
        .findOne(),
    queryKey: ["scoring", "session-sent", sessionId],
  });
  return queued !== undefined && sent === undefined;
};

/** Why the session cannot be submitted yet, or nothing when it can. */
const submitBlock = (
  cards: readonly RoundCard[],
  mode: EntryMode | undefined
) => {
  if (mode === undefined) {
    return {
      message: "Choose how to enter scores first.",
      title: "Can't submit yet",
    };
  }
  if (sessionCanBeSubmitted(mode, cards)) {
    return;
  }
  const { planned, shot } = arrowProgress(cards);
  return {
    message:
      shot < planned
        ? `${planned - shot} arrows are still missing. Enter them to submit.`
        : "Submit every round first.",
    title: "Can't submit yet",
  };
};

export interface CloseSessionProps {
  cards: readonly RoundCard[];
  mode: EntryMode | undefined;
  onDiscarded: () => void;
  sendBlocked: boolean;
  sessionId: string;
}

const BLOCKED_MESSAGE =
  "Submitting and cancelling wait until the send problem is solved.";

/**
 * Submit, and Cancel or Discard, for a session in progress. Both wait while
 * the server is refusing the session's changes: closing it would hide the
 * scores it never received.
 */
const useCloseSession = ({
  cards,
  mode,
  onDiscarded,
  sendBlocked,
  sessionId,
}: CloseSessionProps) => {
  const { db } = useScorerDb();
  const discardable = useCanDiscard(sessionId);
  const [closing, setClosing] = useState(false);

  const [sheet, setSheet] = useState<"submit" | "withdraw" | null>(null);
  const closeSheet = () => setSheet(null);

  const finish = async (close: () => Promise<void>, done: string) => {
    setClosing(true);
    try {
      await close();
      toast.success(done);
      setSheet(null);
    } catch {
      toast.error(SAVE_FAILED);
    }
    setClosing(false);
  };
  const submit = (note: string) =>
    finish(() => submitSession(db, sessionId, note), "Session submitted.");
  const withdraw = (reason: string) =>
    finish(() => withdrawAthlete(db, sessionId, reason), "Athlete withdrawn.");

  const abandon = async () => {
    setClosing(true);
    try {
      const outcome = await abandonSession(db, sessionId);
      if (outcome === "discarded") {
        toast.success("Session discarded.");
        onDiscarded();
      } else {
        toast.success("Session cancelled.");
      }
    } catch {
      toast.error(SAVE_FAILED);
    }
    setClosing(false);
  };

  const confirmSubmit = () => {
    const blocked = submitBlock(cards, mode);
    if (blocked) {
      Alert.alert(blocked.title, blocked.message);
      return;
    }
    setSheet("submit");
  };
  const confirmWithdraw = () => setSheet("withdraw");

  const sheets = (
    <>
      <SubmitSheet
        busy={closing}
        cards={cards}
        onClose={closeSheet}
        onConfirm={submit}
        open={sheet === "submit"}
      />
      <WithdrawSheet
        busy={closing}
        onClose={closeSheet}
        onConfirm={withdraw}
        open={sheet === "withdraw"}
      />
    </>
  );

  const confirmAbandon = () => {
    if (discardable) {
      Alert.alert(
        "Discard this session?",
        "It was never sent, so it is deleted from this phone with its scores.",
        [
          { style: "cancel", text: "Keep scoring" },
          { onPress: abandon, style: "destructive", text: "Discard" },
        ]
      );
      return;
    }
    Alert.alert(
      "Cancel this session?",
      "SSAIT_Scorekeeper keeps its scores but leaves it out of every statistic. It can't be scored again.",
      [
        { style: "cancel", text: "Keep scoring" },
        { onPress: abandon, style: "destructive", text: "Cancel session" },
      ]
    );
  };

  return {
    closing,
    confirmAbandon,
    confirmSubmit,
    confirmWithdraw,
    disabled: closing || sendBlocked,
    discardable,
    sheets,
  };
};

/** Shown once every arrow is in: submitting is the obvious next step. */
export const CloseSessionButtons = (props: CloseSessionProps) => {
  const {
    closing,
    confirmAbandon,
    confirmSubmit,
    disabled,
    discardable,
    sheets,
  } = useCloseSession(props);
  return (
    <View className="gap-2">
      {sheets}
      {props.sendBlocked ? (
        <Text variant="muted">{BLOCKED_MESSAGE}</Text>
      ) : null}
      <View className="flex-row gap-1.5">
        <Button
          aria-busy={closing}
          className="h-12 flex-1"
          disabled={disabled}
          onPress={confirmAbandon}
          variant="destructive"
        >
          <Text>{discardable ? "Discard" : "Cancel"}</Text>
        </Button>
        <Button
          aria-busy={closing}
          className="h-12 flex-[2]"
          disabled={disabled}
          onPress={confirmSubmit}
        >
          <Text>Submit session</Text>
        </Button>
      </View>
    </View>
  );
};

/**
 * The same choices from the header while scoring, so they take no room
 * from the keypad until the session is finished.
 */
export const SessionMenuButton = (props: CloseSessionProps) => {
  const {
    closing,
    confirmAbandon,
    confirmSubmit,
    confirmWithdraw,
    discardable,
    sheets,
  } = useCloseSession(props);
  const openMenu = () => {
    if (props.sendBlocked) {
      Alert.alert("Can't close yet", BLOCKED_MESSAGE);
      return;
    }
    Alert.alert("Session", undefined, [
      { onPress: confirmSubmit, text: "Submit session" },
      { onPress: confirmWithdraw, text: "Withdraw athlete" },
      {
        onPress: confirmAbandon,
        style: "destructive",
        text: discardable ? "Discard session" : "Cancel session",
      },
      { style: "cancel", text: "Keep scoring" },
    ]);
  };
  return (
    <>
      {sheets}
      <Button
        aria-busy={closing}
        aria-label="Session options"
        disabled={closing}
        onPress={openMenu}
        size="icon"
        variant="ghost"
      >
        <MoreIcon colorClassName="accent-foreground" size={20} />
      </Button>
    </>
  );
};
