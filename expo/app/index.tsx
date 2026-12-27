import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BigButton, Block, Chip, SectionLabel, Segmented } from "@/components/rf";
import { Text } from "@/components/ui/Text";
import { BRANDS, type Gender } from "@/lib/brands";
import { VERDICT_META, fmt, type GarmentType } from "@/lib/fit";
import { useFit, useFitStore, type Mode } from "@/lib/fit-store";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { radius, space, useThemeColors } from "@/lib/theme";
import { VERDICT_STYLE } from "@/lib/verdict-style";
import { cn } from "@/lib/utils";

const GARMENTS: { value: GarmentType; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "trousers", label: "Trousers" },
  { value: "shorts", label: "Shorts" },
  { value: "skirt", label: "Skirt" },
  { value: "dress", label: "Dress" },
];

const BAR_HEIGHT = 52 + space.item * 2;

export default function CheckScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { state, update } = useFitStore();
  const fit = useFit();
  const { body } = state;

  const best = fit.recommendation.bestIndex >= 0 ? fit.recommendation.options[fit.recommendation.bestIndex] : undefined;
  const showBar = state.mode === "check" && fit.bodyReady;
  const canSee = fit.sizeEntry != null && !fit.hipsMissing;
  const needs = !fit.bodyReady
    ? "Add your chest and waist to check a fit."
    : fit.hipsMissing
      ? "Add your hips to check trousers, shorts, skirts and dresses."
      : null;

  const summary: { label: string; text: string }[] = [
    { label: "Chest", text: fit.bodyRaw.chest != null ? `${fmt(fit.bodyRaw.chest, body.chest.unit)} ${body.chest.unit}` : "—" },
    { label: "Waist", text: fit.bodyRaw.waist != null ? `${fmt(fit.bodyRaw.waist, body.waist.unit)} ${body.waist.unit}` : "—" },
    { label: "Hips", text: fit.bodyRaw.hips != null ? `${fmt(fit.bodyRaw.hips, body.hips.unit)} ${body.hips.unit}` : "—" },
  ];

  const openVerdict = (label: string) => {
    update({ sizeLabel: label });
    router.push("/verdict");
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.stack,
          paddingBottom: (showBar ? BAR_HEIGHT : 0) + insets.bottom + space.group,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Your measurements"
          onPress={() => router.push("/measurements")}
          className="active:opacity-80"
        >
          <Block className={fit.bodyReady ? "bg-card" : "bg-sun"}>
            <View className="flex-row items-center gap-item p-inset">
              <View className="flex-1">
                <Text className={cn("font-display text-[17px] leading-[22px]", fit.bodyReady ? "text-foreground" : "text-ink")}>
                  {fit.bodyReady ? "Your measurements" : "Start with your measurements"}
                </Text>
                {fit.bodyReady ? (
                  <View className="mt-stack flex-row gap-inset">
                    {summary.map((m) => (
                      <View key={m.label}>
                        <Text variant="caption">{m.label}</Text>
                        <Text className="font-display-semi text-[17px] leading-[22px]">{m.text}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text className="mt-inline text-[13px] leading-[18px] text-ink">
                    Grab a soft tape measure. You only do this once.
                  </Text>
                )}
              </View>
              <SymbolView {...symbolProps("chevron.right")} size={20} tintColor={fit.bodyReady ? c.foreground : "#1A1714"} />
            </View>
          </Block>
        </Pressable>

        <View className="mt-group">
          <SectionLabel>Who's it for?</SectionLabel>
          <Segmented<Gender>
            accessibilityLabel="Who's it for?"
            options={[
              { value: "womens", label: "Womens" },
              { value: "mens", label: "Mens" },
            ]}
            value={state.gender}
            onChange={(gender) => update({ gender, sizeLabel: "" })}
          />
        </View>

        <View className="mt-group">
          <SectionLabel>What is it?</SectionLabel>
          <View className="flex-row flex-wrap gap-stack">
            {GARMENTS.map((g) => (
              <Chip
                key={g.value}
                label={g.label}
                selected={state.garmentType === g.value}
                onPress={() => update({ garmentType: g.value, sizeLabel: "" })}
              />
            ))}
          </View>
        </View>

        <View className="mt-group">
          <SectionLabel>Brand</SectionLabel>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Brand, ${fit.brand.name}. Choose a brand`}
            onPress={() => router.push("/brand")}
            style={{ borderRadius: radius.control }}
            className="min-h-[52px] flex-row items-center justify-between border-2 border-foreground bg-card px-inset active:opacity-70"
          >
            <Text className="flex-1 font-display text-[17px] leading-[22px]">{fit.brand.name}</Text>
            <Text variant="caption" className="mr-stack">
              {BRANDS.length} brands
            </Text>
            <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={c.foreground} />
          </Pressable>
        </View>

        <View className="mt-group">
          <Segmented<Mode>
            accessibilityLabel="Check a size or find my size"
            options={[
              { value: "check", label: "Check a size" },
              { value: "find", label: "Find my size" },
            ]}
            value={state.mode}
            onChange={(mode) => update({ mode })}
          />
        </View>

        {needs ? (
          <View className="mt-inset">
            <Text className="font-body-medium text-muted-foreground">{needs}</Text>
          </View>
        ) : state.mode === "check" ? (
          <View className="mt-inset">
            <SectionLabel>Size on the label</SectionLabel>
            <View className="flex-row flex-wrap gap-stack">
              {fit.sizes.map((s) => (
                <Chip
                  key={s.label}
                  label={s.label}
                  selected={state.sizeLabel === s.label}
                  onPress={() => update({ sizeLabel: s.label })}
                />
              ))}
            </View>
          </View>
        ) : (
          <View className="mt-inset">
            {best ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Your best ${fit.brand.name} size, ${best.size.label}. Open the fit report`}
                onPress={() => {
                  tick();
                  openVerdict(best.size.label);
                }}
                className="active:opacity-80"
              >
                <Block className={VERDICT_STYLE[best.result.verdict].bg}>
                  <View className="p-inset">
                    <Text className={cn("font-body-semi text-[13px] leading-[18px]", VERDICT_STYLE[best.result.verdict].text)}>
                      Your best {fit.brand.name} size
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      className={cn("font-display text-[44px] leading-[54px]", VERDICT_STYLE[best.result.verdict].text)}
                    >
                      {best.size.label}
                    </Text>
                    <Text className={cn("font-body-medium", VERDICT_STYLE[best.result.verdict].text)}>
                      {VERDICT_META[best.result.verdict].label}: {VERDICT_META[best.result.verdict].tagline.toLowerCase()}
                    </Text>
                  </View>
                </Block>
              </Pressable>
            ) : null}
            <View className="mt-group">
              <SectionLabel>How every size would fit you</SectionLabel>
              <View className="flex-row flex-wrap gap-stack">
                {fit.recommendation.options.map((o) => {
                  const style = VERDICT_STYLE[o.result.verdict];
                  return (
                    <Pressable
                      key={o.size.label}
                      accessibilityRole="button"
                      accessibilityLabel={`${o.size.label}, ${VERDICT_META[o.result.verdict].label}. Open the fit report`}
                      onPress={() => {
                        tick();
                        openVerdict(o.size.label);
                      }}
                      style={{ borderRadius: radius.control }}
                      className="min-h-[64px] min-w-[88px] justify-center border-2 border-foreground bg-card px-item py-stack active:opacity-70"
                    >
                      <Text className="font-display text-[15px] leading-[20px]">{o.size.label}</Text>
                      <View className={cn("mt-inline self-start rounded-full border-2 border-foreground px-stack", style.bg)}>
                        <Text className={cn("font-body-semi text-[13px] leading-[18px]", style.text)}>
                          {VERDICT_META[o.result.verdict].label}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        <Text variant="caption" className="mt-pause text-center">
          © 2026 Peter Richard Smith. All rights reserved.
        </Text>
      </ScrollView>

      {showBar ? (
        <View
          style={{ paddingBottom: insets.bottom + space.item, paddingTop: space.item, paddingHorizontal: space.margin }}
          className="absolute bottom-0 left-0 right-0 border-t-2 border-foreground bg-background"
        >
          <View style={readable}>
            <BigButton
              label={canSee ? `See how ${state.sizeLabel} fits` : "Pick a size"}
              disabled={!canSee}
              onPress={() => router.push("/verdict")}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
