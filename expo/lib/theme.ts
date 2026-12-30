import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f6f5f2",
    foreground: "#111214",
    card: "#ffffff",
    cardForeground: "#111214",
    primary: "#c8472a",
    primaryForeground: "#ffffff",
    secondary: "#ecebe7",
    secondaryForeground: "#111214",
    muted: "#ecebe7",
    mutedForeground: "#626368",
    destructive: "#be1e1e",
    destructiveForeground: "#ffffff",
    border: "#dddcd7",
    input: "#ffffff",
  },
  dark: {
    background: "#111214",
    foreground: "#f6f5f2",
    card: "#1c1d20",
    cardForeground: "#f6f5f2",
    primary: "#d9583a",
    primaryForeground: "#ffffff",
    secondary: "#28292d",
    secondaryForeground: "#f6f5f2",
    muted: "#28292d",
    mutedForeground: "#a8a9ae",
    destructive: "#ff7062",
    destructiveForeground: "#111214",
    border: "#3a3b3f",
    input: "#1c1d20",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
