import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";

/** "Remember this device": stay signed in for 30 days instead of 12 hours. */
export const RememberDeviceToggle = ({
  onChange,
  value,
}: {
  onChange: (value: boolean) => void;
  value: boolean;
}) => (
  <Pressable
    accessibilityLabel="Remember this device for 30 days"
    accessibilityRole="checkbox"
    accessibilityState={{ checked: value }}
    className="min-h-12 flex-row items-center gap-3"
    onPress={() => onChange(!value)}
  >
    <View className="border-border size-6 items-center justify-center rounded-md border">
      {value ? <Text>✓</Text> : null}
    </View>
    <Text>Remember this device</Text>
  </Pressable>
);
