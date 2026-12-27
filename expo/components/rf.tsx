import type { ReactNode } from "react";
import { Pressable, View, type ViewStyle } from "react-native";

import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { innerRadius, radius } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** A surface with RightFit's ink edge and hard offset shadow (no blur), the same on every platform. */
export function Block({
  children,
  className,
  shadow = 4,
  corner = radius.card,
}: {
  children: ReactNode;
  className?: string;
  shadow?: number;
  corner?: number;
}) {
  const shadowStyle: ViewStyle = {
    position: "absolute",
    left: shadow,
    top: shadow,
    right: 0,
    bottom: 0,
    borderRadius: corner,
    pointerEvents: "none",
  };
  return (
    <View style={{ paddingRight: shadow, paddingBottom: shadow }}>
      {shadow > 0 ? <View style={shadowStyle} className="bg-foreground" /> : null}
      <View style={{ borderRadius: corner }} className={cn("border-2 border-foreground bg-card", className)}>
        {children}
      </View>
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text className="mb-stack font-body-semi text-[13px] leading-[18px] text-muted-foreground">{children}</Text>;
}

export function Chip({
  label,
  selected,
  onPress,
  accessibilityLabel,
  className,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  className?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={() => {
        tick();
        onPress();
      }}
      className={cn(
        "min-h-[44px] min-w-[44px] items-center justify-center rounded-control border-2 border-foreground px-4 active:opacity-70",
        selected ? "bg-foreground" : "bg-card",
        className,
      )}
    >
      <Text className={cn("font-display text-[15px] leading-[20px]", selected ? "text-background" : "text-foreground")}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      className="flex-row gap-inline rounded-control border-2 border-foreground bg-secondary p-inline"
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              tick();
              onChange(o.value);
            }}
            style={{ borderRadius: innerRadius(radius.control, 6) }}
            className={cn("min-h-[44px] flex-1 items-center justify-center px-stack active:opacity-70", selected && "bg-foreground")}
          >
            <Text
              numberOfLines={1}
              className={cn("font-display text-[15px] leading-[20px]", selected ? "text-background" : "text-muted-foreground")}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function BigButton({
  label,
  onPress,
  disabled = false,
  tone = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: "primary" | "ink";
}) {
  return (
    <View style={{ opacity: disabled ? 0.4 : 1 }}>
      <Block shadow={disabled ? 0 : 4} corner={radius.control} className="border-0 bg-transparent">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}
          style={{ borderRadius: radius.control }}
          className={cn(
            "min-h-[52px] items-center justify-center border-2 border-foreground px-margin active:opacity-80",
            tone === "primary" ? "bg-primary" : "bg-foreground",
          )}
        >
          <Text
            className={cn("font-display text-[17px] leading-[22px]", tone === "primary" ? "text-primary-foreground" : "text-background")}
          >
            {label}
          </Text>
        </Pressable>
      </Block>
    </View>
  );
}
