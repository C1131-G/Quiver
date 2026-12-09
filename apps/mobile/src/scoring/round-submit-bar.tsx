import type { EntryMode, AllowedMode } from "@workspace/shared/submission";
import { availableModes } from "@workspace/shared/submission";
import { useState } from "react";
import { View } from "react-native";
import { toast } from "sonner-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useScorerDb } from "@/db/scorer-db-context";

import type { EndRef } from "./actions";
import { reopenEnd, setEntryMode, submitEnd } from "./submission-actions";

const SAVE_FAILED = "Could not save on this phone. Try again.";

const MODE_LABELS = {
  round_wise: "Round-wise",
  session_wise: "Session-wise",
} as const satisfies Record<EntryMode, string>;

const MODE_HINTS = {
  round_wise: "Score and submit one round at a time. Live rankings follow.",
  session_wise: "Fill the whole card in any order, then submit once.",
} as const satisfies Record<EntryMode, string>;

/** Submit Round for a full end, or Reopen for one already submitted. */
export const RoundSubmitBar = ({
  action,
  endRef,
}: {
  action: "reopen" | "submit";
  endRef: EndRef;
}) => {
  const { db } = useScorerDb();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await (action === "submit"
        ? submitEnd(db, endRef)
        : reopenEnd(db, endRef));
    } catch {
      toast.error(SAVE_FAILED);
    }
    setBusy(false);
  };
  return (
    <Button
      aria-busy={busy}
      className="h-12"
      disabled={busy}
      onPress={run}
      variant={action === "submit" ? "default" : "outline"}
    >
      <Text>{action === "submit" ? "Submit round" : "Reopen round"}</Text>
    </Button>
  );
};

/** Shown until the coach picks how this session is entered; it cannot change after. */
export const EntryModePicker = ({
  allowed,
  sessionId,
}: {
  allowed: AllowedMode;
  sessionId: string;
}) => {
  const { db } = useScorerDb();
  const choose = async (mode: EntryMode) => {
    try {
      await setEntryMode(db, sessionId, mode);
    } catch {
      toast.error(SAVE_FAILED);
    }
  };
  return (
    <View className="gap-2">
      <Text variant="large">How will you enter scores?</Text>
      <Text variant="muted">
        You can&apos;t switch once the first arrow is entered.
      </Text>
      {availableModes(allowed).map((mode) => (
        <Button
          size="lg"
          key={mode}
          onPress={() => choose(mode)}
          variant="outline"
        >
          <View className="flex-1 gap-0.5">
            <Text>{MODE_LABELS[mode]}</Text>
            <Text variant="muted">{MODE_HINTS[mode]}</Text>
          </View>
        </Button>
      ))}
    </View>
  );
};
