import { useQueryClient } from "@tanstack/react-query";
import { passwordProblem } from "@workspace/shared/password";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { StyledSafeAreaView } from "@/components/styled";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Text } from "@/components/ui/text";
import { supabase } from "@/lib/supabase";

import { saveOfflineUnlock } from "./device-settings";
import { mustChangePasswordKey } from "./use-must-change-password";

/**
 * Choose a new password: required at first sign-in with a temporary one, and
 * available any time from Settings (coach spec §4.3).
 */
export const ChangePasswordForm = ({ onDone }: { onDone?: () => void }) => {
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const problem =
      passwordProblem(password) ??
      (password === confirmation ? undefined : "The passwords don't match.");
    if (problem) {
      setError(problem);
      return;
    }
    if (!supabase) {
      return;
    }
    setSaving(true);
    setError(undefined);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    // The offline unlock must match the new password.
    await saveOfflineUnlock(password);
    // The database clears the flag when the password changes.
    await queryClient.invalidateQueries({ queryKey: mustChangePasswordKey });
    onDone?.();
  };

  return (
    <StyledSafeAreaView className="bg-background flex-1">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center gap-5 px-6"
      >
        <Text variant="h1">Choose a new password</Text>
        <Text variant="muted">
          Your admin gave you a temporary password. Set your own to continue.
        </Text>
        <View className="gap-2">
          <Label nativeID="new-password-label">New password</Label>
          <Input
            accessibilityLabelledBy="new-password-label"
            autoCapitalize="none"
            autoCorrect={false}
            className="h-12"
            onChangeText={setPassword}
            secureTextEntry
            textContentType="newPassword"
            value={password}
          />
        </View>
        <View className="gap-2">
          <Label nativeID="confirm-password-label">Confirm password</Label>
          <Input
            accessibilityLabelledBy="confirm-password-label"
            autoCapitalize="none"
            autoCorrect={false}
            className="h-12"
            onChangeText={setConfirmation}
            onSubmitEditing={save}
            secureTextEntry
            textContentType="newPassword"
            value={confirmation}
          />
        </View>
        {error ? (
          <Text role="alert" variant="error">
            {error}
          </Text>
        ) : null}
        <Button
          aria-busy={saving}
          className="h-14"
          disabled={saving}
          onPress={save}
          size="lg"
        >
          <Text variant="large">{saving ? "Saving…" : "Save password"}</Text>
        </Button>
      </KeyboardAvoidingView>
    </StyledSafeAreaView>
  );
};
