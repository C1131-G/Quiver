import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";

import { ReasonSheet } from "./reason-sheet";
import { summaryRows } from "./session-summary";
import type { RoundCard } from "./use-scorecard";

const NOTE_MAX = 2000;

/** The round totals and a closing note, shown before the session is submitted. */
export const SubmitSheet = ({
  busy,
  cards,
  onClose,
  onConfirm,
  open,
}: {
  busy: boolean;
  cards: readonly RoundCard[];
  onClose: () => void;
  onConfirm: (note: string) => void;
  open: boolean;
}) => {
  const [note, setNote] = useState("");
  const rows = summaryRows(cards);
  return (
    <Sheet onClose={onClose} open={open} title="Submit session">
      <ScrollView contentContainerClassName="gap-4 p-4">
        <View className="gap-1">
          {rows.map((row) => (
            <View
              className="flex-row items-center justify-between"
              key={row.label}
            >
              <Text variant={row.complete ? "small" : "error"}>
                {row.label}
                {row.complete ? "" : " · incomplete"}
              </Text>
              <Text variant="stat">{row.total}</Text>
            </View>
          ))}
        </View>
        <View className="gap-1">
          <Text variant="small">Note (weather, equipment, technical cue)</Text>
          <Input
            aria-label="Session note"
            maxLength={NOTE_MAX}
            multiline
            onChangeText={setNote}
            value={note}
          />
        </View>
        <Text variant="muted">
          After submitting, scores can&apos;t be changed on this phone. An admin
          can still correct them in SSAIT_Scorekeeper.
        </Text>
        <Button
          aria-busy={busy}
          className="h-12"
          disabled={busy}
          onPress={() => onConfirm(note)}
        >
          <Text>Confirm and submit</Text>
        </Button>
      </ScrollView>
    </Sheet>
  );
};

/** Asks why the athlete did not shoot before closing their session. */
export const WithdrawSheet = ({
  busy,
  onClose,
  onConfirm,
  open,
}: {
  busy: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  open: boolean;
}) => (
  <ReasonSheet
    busy={busy}
    confirmLabel="Withdraw athlete"
    description="The session closes and counts in no statistic. SSAIT_Scorekeeper keeps the reason."
    destructive
    onClose={onClose}
    onConfirm={onConfirm}
    open={open}
    placeholder="Reason, for example injury"
    title="Withdraw athlete"
  />
);
