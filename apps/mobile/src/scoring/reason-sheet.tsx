import { useState } from "react";
import { View } from "react-native";

import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";

const REASON_MAX = 500;

/** Asks for a written reason before a change that is kept on the record. */
export const ReasonSheet = ({
  busy,
  confirmLabel,
  description,
  destructive = false,
  onClose,
  onConfirm,
  open,
  placeholder,
  title,
}: {
  busy: boolean;
  confirmLabel: string;
  description: string;
  destructive?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  open: boolean;
  placeholder: string;
  title: string;
}) => {
  const [reason, setReason] = useState("");
  return (
    <Sheet onClose={onClose} open={open} title={title}>
      <View className="gap-4 p-4">
        <Text variant="muted">{description}</Text>
        <Input
          aria-label={placeholder}
          maxLength={REASON_MAX}
          onChangeText={setReason}
          placeholder={placeholder}
          value={reason}
        />
        <Button
          aria-busy={busy}
          className="h-12"
          disabled={busy || reason.trim() === ""}
          onPress={() => onConfirm(reason)}
          variant={destructive ? "destructive" : "default"}
        >
          <Text>{confirmLabel}</Text>
        </Button>
      </View>
    </Sheet>
  );
};
