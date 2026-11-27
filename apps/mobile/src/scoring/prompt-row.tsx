import { View } from "react-native";

import { Text } from "@/components/ui/text";

import type { CloseSessionProps } from "./close-session-buttons";
import { SessionMenuButton } from "./close-session-buttons";
import { EntryModeToggle } from "./entry-mode-toggle";

/** What to do next, with the entry-mode switch and the session menu. */
export const PromptRow = ({
  canScore,
  close,
  prompt,
  readOnly,
}: {
  canScore: boolean;
  close: CloseSessionProps;
  prompt: string;
  readOnly: boolean;
}) => (
  <View className="min-h-9 flex-row items-center justify-between gap-2">
    <Text
      aria-live="polite"
      className="flex-1"
      numberOfLines={2}
      variant="small"
    >
      {prompt}
    </Text>
    {canScore ? <EntryModeToggle /> : null}
    {readOnly ? null : <SessionMenuButton {...close} />}
  </View>
);
