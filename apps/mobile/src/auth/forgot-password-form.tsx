import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { StyledSafeAreaView } from "@/components/styled";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Text } from "@/components/ui/text";

import { requestPasswordReset } from "./login-gate";

/** Sends the admin a reset request; the admin sets a temporary password. */
export const ForgotPasswordForm = () => {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  const send = async () => {
    const loginId = username.trim().toLowerCase();
    if (loginId.length < 3) {
      setMessage("Enter your username.");
      return;
    }
    setSending(true);
    const sent = await requestPasswordReset(loginId);
    setSending(false);
    // The same wording either way, so usernames can't be guessed.
    setMessage(
      sent
        ? "If that username exists, your admin has been asked to reset the password."
        : "Could not send the request. Check your connection and try again."
    );
  };

  return (
    <StyledSafeAreaView className="bg-background flex-1">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center gap-5 px-6"
      >
        <Text variant="h1">Forgot password</Text>
        <Text variant="muted">
          Your admin will set a temporary password for you.
        </Text>
        <View className="gap-2">
          <Label nativeID="reset-username-label">Username</Label>
          <Input
            accessibilityLabelledBy="reset-username-label"
            autoCapitalize="none"
            autoCorrect={false}
            className="h-12"
            onChangeText={setUsername}
            onSubmitEditing={send}
            value={username}
          />
        </View>
        {message ? <Text role="alert">{message}</Text> : null}
        <Button
          aria-busy={sending}
          className="h-14"
          disabled={sending}
          onPress={send}
          size="lg"
        >
          <Text variant="large">{sending ? "Sending…" : "Request reset"}</Text>
        </Button>
        <Button onPress={() => router.back()} variant="ghost">
          <Text>Back to sign in</Text>
        </Button>
      </KeyboardAvoidingView>
    </StyledSafeAreaView>
  );
};
