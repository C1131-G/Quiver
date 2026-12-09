import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import type { SessionTemplate } from "@/db/rows";
import { useScorerDb } from "@/db/scorer-db-context";
import { openScoring } from "@/scoring/active-session";
import { setEntryMode } from "@/scoring/submission-actions";

export interface HomeSession {
  athlete_id: string;
  entry_mode?: string | null | undefined;
  id: string;
  status: string;
}

const MODES = [
  { label: "Round-wise", mode: "round_wise" },
  { label: "Session-wise", mode: "session_wise" },
] as const;

/**
 * The buttons on Session Home (coach spec §8.3): pick how the started
 * sessions are entered, or jump to rankings, scorecards and notes. Scoring
 * for a session is where its scorecard and notes live, so those open it.
 */
export const SessionHomeActions = ({
  sessions,
  template,
}: {
  sessions: readonly HomeSession[];
  template: Pick<SessionTemplate, "submission_mode">;
}) => {
  const { db } = useScorerDb();
  const [error, setError] = useState<string | null>(null);
  const live = sessions.filter((session) => session.status === "in_progress");
  const [first] = live;
  const allowed = template.submission_mode ?? "coach_chooses";

  const enterAs = async (mode: (typeof MODES)[number]["mode"]) => {
    setError(null);
    try {
      // The first choice sticks, so only sessions without one are set.
      await Promise.all(
        live.flatMap((session) =>
          session.entry_mode ? [] : [setEntryMode(db, session.id, mode)]
        )
      );
      if (first) {
        openScoring(first.id);
      }
    } catch {
      setError("Could not save the entry mode on this phone. Try again.");
    }
  };

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap gap-2">
        {MODES.map(({ label, mode }) => (
          <Button
            disabled={
              live.length === 0 ||
              (allowed !== "coach_chooses" && allowed !== mode)
            }
            key={mode}
            onPress={() => enterAs(mode)}
            variant="outline"
          >
            <Text>{label}</Text>
          </Button>
        ))}
        <Button onPress={() => router.push("/rankings")} variant="outline">
          <Text>Rankings</Text>
        </Button>
        <Button
          disabled={!first}
          onPress={() => first && openScoring(first.id)}
          variant="outline"
        >
          <Text>Scorecards</Text>
        </Button>
        <Button
          disabled={!first}
          onPress={() => first && openScoring(first.id)}
          variant="outline"
        >
          <Text>Notes</Text>
        </Button>
      </View>
      {error ? (
        <Text role="alert" variant="error">
          {error}
        </Text>
      ) : null}
    </View>
  );
};
