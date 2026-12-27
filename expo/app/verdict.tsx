import { useRouter } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BigButton, Block } from "@/components/rf";
import { Text } from "@/components/ui/Text";
import { LENGTH_META, VERDICT_META, easeLabel, fmt, type Unit } from "@/lib/fit";
import { useFit, useFitStore } from "@/lib/fit-store";
import { readable } from "@/lib/layout";
import { space } from "@/lib/theme";
import { LENGTH_STYLE, VERDICT_STYLE } from "@/lib/verdict-style";
import { cn } from "@/lib/utils";

export default function VerdictScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state } = useFitStore();
  const fit = useFit();
  const result = fit.result;

  if (!result) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-margin">
        <Text className="mb-inset text-center font-body-medium text-muted-foreground">
          Pick a size and add your measurements to see how it fits.
        </Text>
        <BigButton label="Back to the check" onPress={() => router.back()} />
      </View>
    );
  }

  const meta = VERDICT_META[result.verdict];
  const tone = VERDICT_STYLE[result.verdict];
  const markerPos = Math.min(97, Math.max(3, Math.round(result.tightness * 100)));
  const rowUnits: Record<string, Unit> = {
    chest: state.body.chest.unit,
    waist: state.body.waist.unit,
    hips: state.body.hips.unit,
  };
  const who = state.gender === "mens" ? "mens" : "womens";

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: insets.bottom + space.group }}
    >
      <View className={cn("border-b-2 border-t-2 border-foreground px-margin pb-group pt-margin", tone.bg)}>
        <View style={readable}>
          <Text className={cn("font-body-semi text-[13px] leading-[18px]", tone.text)}>
            {fit.brand.name} {who} {state.garmentType}, size {state.sizeLabel}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            accessibilityRole="header"
            className={cn("mt-stack font-display text-[64px] leading-[76px]", tone.text)}
          >
            {meta.label}
          </Text>
          <Text className={cn("font-display-semi text-[17px] leading-[22px]", tone.text)}>{meta.tagline}</Text>
        </View>
      </View>

      <View style={{ ...readable, paddingHorizontal: space.margin }}>
        <Text className="mt-margin text-[17px] leading-[24px]">
          {meta.blurb} The tightest point is your {result.tightestLabel.toLowerCase()}.
        </Text>

        <View className="mt-group" accessibilityLabel={`Fit meter, ${meta.label}`}>
          <View className="h-[14px] justify-center rounded-full border-2 border-foreground bg-secondary">
            <View
              style={{ position: "absolute", left: `${markerPos}%`, marginLeft: -11, width: 22, height: 22 }}
              className={cn("rounded-full border-2 border-foreground", tone.bg)}
            />
          </View>
          <View className="mt-stack flex-row justify-between">
            <Text variant="caption" className="font-body-semi">
              Baggy
            </Text>
            <Text variant="caption" className="font-body-semi">
              Small
            </Text>
          </View>
        </View>

        <View className="mt-group gap-item">
          {result.rows.map((row) => {
            const unit = rowUnits[row.key] ?? "cm";
            const fill = Math.min(100, Math.max(3, (row.bodyCm / row.garmentCm) * 100));
            const rowTone = VERDICT_STYLE[row.verdict];
            return (
              <Block key={row.key} shadow={0}>
                <View className="p-inset">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-display text-[17px] leading-[22px]">{row.label}</Text>
                    <View className={cn("rounded-full border-2 border-foreground px-stack", rowTone.bg)}>
                      <Text className={cn("font-body-semi text-[13px] leading-[18px]", rowTone.text)}>
                        {VERDICT_META[row.verdict].label}
                      </Text>
                    </View>
                  </View>
                  <View className="mt-item h-[14px] overflow-hidden rounded-full border-2 border-foreground bg-secondary">
                    <View style={{ width: `${fill}%` }} className={cn("h-full", rowTone.bg)} />
                  </View>
                  <View className="mt-stack flex-row justify-between">
                    <Text variant="caption">
                      You {fmt(row.bodyCm, unit)}, garment {fmt(row.garmentCm, unit)} {unit}
                    </Text>
                    <Text variant="caption" className="font-body-semi">
                      Ease {easeLabel(row.easeCm, unit)}
                    </Text>
                  </View>
                </View>
              </Block>
            );
          })}

          {result.length ? (
            <Block shadow={0}>
              <View className="p-inset">
                <View className="flex-row items-center justify-between">
                  <Text className="font-display text-[17px] leading-[22px]">Length</Text>
                  <View className={cn("rounded-full border-2 border-foreground px-stack", LENGTH_STYLE[result.length.verdict].bg)}>
                    <Text className={cn("font-body-semi text-[13px] leading-[18px]", LENGTH_STYLE[result.length.verdict].text)}>
                      {LENGTH_META[result.length.verdict].label}
                    </Text>
                  </View>
                </View>
                <Text variant="caption" className="mt-stack">
                  Your inside leg {fmt(result.length.legCm, fit.legUnit)}, typical inseam {fmt(result.length.inseamCm, fit.legUnit)}{" "}
                  {fit.legUnit}
                  {state.legMode === "auto" ? " (estimated from your height)" : ""}
                </Text>
                <Text variant="caption" className="mt-inline">
                  {LENGTH_META[result.length.verdict].tagline}
                </Text>
              </View>
            </Block>
          ) : null}
        </View>

        <Text variant="caption" className="mb-margin mt-group">
          Based on {fit.brand.name}'s typical {who} {state.garmentType} measurements for size {state.sizeLabel}. Brands vary
          season to season, so when in doubt, try it on.
        </Text>
        <BigButton tone="ink" label="Check another size" onPress={() => router.back()} />
      </View>
    </ScrollView>
  );
}
