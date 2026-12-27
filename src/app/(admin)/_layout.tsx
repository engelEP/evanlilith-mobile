import { Stack } from "expo-router";

import { PendingPhotoRecovery } from "@/features/photos/pending-photo-recovery";
import { colors } from "@/theme/tokens";

export default function AdminLayout() {
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.white },
        }}
      />
      <PendingPhotoRecovery />
    </>
  );
}
