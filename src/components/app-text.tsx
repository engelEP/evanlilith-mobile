import { Text, type TextProps } from "react-native";

import {
  colors,
  typeRoles,
  type ColorToken,
  type TypeRole,
} from "@/theme/tokens";

export interface AppTextProps extends TextProps {
  variant?: TypeRole;
  color?: ColorToken;
}

export function AppText({
  variant = "body",
  color = "ink",
  style,
  ...props
}: AppTextProps) {
  const isHeading = variant === "screenTitle" || variant === "sectionTitle";
  return (
    <Text
      accessibilityRole={isHeading ? "header" : undefined}
      {...props}
      style={[typeRoles[variant], { color: colors[color] }, style]}
    />
  );
}
