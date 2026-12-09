import { useState } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";

import { StyledSafeAreaView } from "@/components/styled";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { supabase } from "@/lib/supabase";

import { signOut } from "./auth-store";
import { verifyOfflineUnlock } from "./device-settings";

/** Re-checks the password online, or against the stored hash when offline. */
const passwordIsRight = async (email: string, password: string) => {
  if (!supabase) {
    return verifyOfflineUnlock(password);
  }
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (!error) {
      return true;
    }
    // A network failure has no status; a wrong password has one.
    return error.status ? false : verifyOfflineUnlock(password);
  } catch {
    return verifyOfflineUnlock(password);
  }
};

/** Shown after the phone sat idle; scores and the session are untouched. */
export const LockScreen = ({
  email,
  onUnlock,
}: {
  email: string;
  onUnlock: () => void;
}) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [checking, setChecking] = useState(false);

  const unlock = async () => {
    setChecking(true);
    const ok = await passwordIsRight(email, password);
    setChecking(false);
    if (ok) {
      setPassword("");
      setError(undefined);
      onUnlock();
      return;
    }
    setError("That password is not right.");
  };

  return (
    <StyledSafeAreaView className="bg-background flex-1">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center gap-5 px-6"
      >
        <Text variant="h1">Locked</Text>
        <Text variant="muted">
          SSAIT_Scorekeeper locked after a while idle. Enter your password to
          carry on.
        </Text>
        <Input
          accessibilityLabel="Password"
          autoCapitalize="none"
          autoCorrect={false}
          className="h-12"
          onChangeText={setPassword}
          onSubmitEditing={unlock}
          secureTextEntry
          textContentType="password"
          value={password}
        />
        {error ? (
          <Text role="alert" variant="error">
            {error}
          </Text>
        ) : null}
        <Button
          aria-busy={checking}
          className="h-14"
          disabled={checking || password.length === 0}
          onPress={unlock}
          size="lg"
        >
          <Text variant="large">{checking ? "Checking…" : "Unlock"}</Text>
        </Button>
        <Button onPress={signOut} variant="ghost">
          <Text>Sign out instead</Text>
        </Button>
      </KeyboardAvoidingView>
    </StyledSafeAreaView>
  );
};
