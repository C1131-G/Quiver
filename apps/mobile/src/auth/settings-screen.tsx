import { useSelector } from "@tanstack/react-store";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";

import { StyledSafeAreaView } from "@/components/styled";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { usePendingSync } from "@/sync/use-sync-status";

import { authAtom, signOut } from "./auth-store";
import { readLockMinutes, saveLockMinutes } from "./device-settings";
import { logoutWarning } from "./logout-guard";

const LOCK_CHOICES = [5, 15, 30, 60] as const;

/** Auto-lock time and sign-out, with a warning when scores are unsent. */
export const SettingsScreen = () => {
  const email = useSelector(authAtom, (state) =>
    state.status === "signed-in" ? state.scorer.email : ""
  );
  const { issuesBySession, waitingEnds } = usePendingSync();
  const warning = logoutWarning(waitingEnds + issuesBySession.size);
  const [minutes, setMinutes] = useState<number>(15);
  const [confirming, setConfirming] = useState(false);

  useEffect(
    // oxlint-disable-next-line prefer-arrow-callback -- named for stack traces and the effects skill
    function loadLockSetting() {
      const load = async () => setMinutes(await readLockMinutes());
      load();
    },
    []
  );

  const choose = (value: number) => {
    setMinutes(value);
    saveLockMinutes(value);
  };

  return (
    <StyledSafeAreaView className="bg-background flex-1">
      <ScrollView contentContainerClassName="gap-6 p-6">
        <Text variant="muted">{email}</Text>
        <View className="gap-2">
          <Text variant="large">Lock after</Text>
          <View className="flex-row flex-wrap gap-2">
            {LOCK_CHOICES.map((choice) => (
              <Button
                accessibilityState={{ selected: minutes === choice }}
                key={choice}
                onPress={() => choose(choice)}
                variant={minutes === choice ? "default" : "outline"}
              >
                <Text>{choice} min</Text>
              </Button>
            ))}
          </View>
        </View>
        <Button
          onPress={() => router.push("/change-password")}
          variant="outline"
        >
          <Text>Change password</Text>
        </Button>
        <View className="gap-2">
          {confirming && warning ? (
            <Text role="alert" variant="error">
              {warning}
            </Text>
          ) : null}
          <Button
            onPress={() =>
              warning && !confirming ? setConfirming(true) : signOut()
            }
            variant="outline"
          >
            <Text>
              {warning && confirming ? "Sign out anyway" : "Sign out"}
            </Text>
          </Button>
        </View>
      </ScrollView>
    </StyledSafeAreaView>
  );
};
