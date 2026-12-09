import { useNetInfo } from "@react-native-community/netinfo";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/**
 * The connection at sign-in (coach spec §4.5). Scores waiting to send belong
 * to a signed-in coach, so only the connection can be shown here.
 */
export const ConnectionLine = () => {
  // Unknown counts as online; a failed sign-in says otherwise soon enough.
  const offline = useNetInfo().isConnected === false;
  return (
    <View className="flex-row items-center justify-center gap-2">
      <View
        aria-hidden
        className={cn("size-2", offline ? "bg-primary" : "bg-muted-foreground")}
      />
      <Text aria-live="polite" variant="muted">
        {offline
          ? "Offline · scores on this phone send when you reconnect"
          : "Online"}
      </Text>
    </View>
  );
};
