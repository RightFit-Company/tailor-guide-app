import { useRouter } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BigButton, Chip, SectionLabel, Segmented } from "@/components/rf";
import { Text } from "@/components/ui/Text";
import { CUP_SIZES, fmt, type BodyType, type Unit } from "@/lib/fit";
import { useFit, useFitStore, type FieldKey, type LegMode } from "@/lib/fit-store";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { radius, space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const FIELDS: { key: FieldKey; label: string; hint: string }[] = [
  { key: "height", label: "Height", hint: "How tall you are, without shoes." },
  { key: "chest", label: "Chest", hint: "Around the fullest part, tape level, arms relaxed." },
  { key: "waist", label: "Waist", hint: "Around the narrowest point, just above the navel." },
  { key: "hips", label: "Hips", hint: "Around the fullest part of your hips and seat." },
];

function UnitToggle({ label, unit, onChange }: { label: string; unit: Unit; onChange: (u: Unit) => void }) {
  return (
    <View className="flex-row rounded-full border-2 border-foreground bg-secondary">
      {(["cm", "in"] as const).map((u) => (
        <Pressable
          key={u}
          accessibilityRole="button"
          accessibilityLabel={`${label} in ${u === "cm" ? "centimetres" : "inches"}`}
          accessibilityState={{ selected: unit === u }}
          onPress={() => {
            if (unit === u) return;
            tick();
            onChange(u);
          }}
          className={cn("min-h-[44px] min-w-[48px] items-center justify-center rounded-full active:opacity-70", unit === u && "bg-foreground")}
        >
          <Text className={cn("font-display text-[15px] leading-[20px]", unit === u ? "text-background" : "text-muted-foreground")}>
            {u}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function MeasureField({ fieldKey, label, hint }: { fieldKey: FieldKey; label: string; hint: string }) {
  const c = useThemeColors();
  const { state, setField } = useFitStore();
  const field = state.body[fieldKey];
  return (
    <View>
      <Text className="font-display-semi text-[17px] leading-[22px]">{label}</Text>
      <View className="mt-stack flex-row items-center gap-item">
        <TextInput
          value={field.value}
          onChangeText={(value) => setField(fieldKey, { value })}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={c.mutedForeground}
          accessibilityLabel={label}
          maxLength={6}
          style={{ borderRadius: radius.control }}
          className="min-h-[52px] flex-1 border-2 border-foreground bg-input px-inset font-display text-[22px] text-foreground"
        />
        <UnitToggle label={label} unit={field.unit} onChange={(unit) => setField(fieldKey, { unit })} />
      </View>
      <Text variant="caption" className="mt-inline">
        {hint}
      </Text>
    </View>
  );
}

export default function MeasurementsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state, update } = useFitStore();
  const fit = useFit();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          ...readable,
          paddingHorizontal: space.margin,
          paddingTop: space.stack,
          paddingBottom: insets.bottom + space.group,
        }}
      >
        <SectionLabel>Are you a…</SectionLabel>
        <Segmented<BodyType>
          accessibilityLabel="Are you a woman or a man?"
          options={[
            { value: "woman", label: "Woman" },
            { value: "man", label: "Man" },
          ]}
          value={state.bodyType}
          onChange={(bodyType) => update({ bodyType, gender: bodyType === "man" ? "mens" : "womens", sizeLabel: "" })}
        />

        {state.bodyType === "woman" ? (
          <View className="mt-group">
            <SectionLabel>Cup size (for tops and dresses)</SectionLabel>
            <View className="flex-row flex-wrap gap-stack">
              {CUP_SIZES.map((cup) => (
                <Chip
                  key={cup}
                  label={cup}
                  accessibilityLabel={`Cup size ${cup}`}
                  selected={state.cup === cup}
                  onPress={() => update({ cup: state.cup === cup ? "" : cup })}
                  className="px-item"
                />
              ))}
            </View>
            <Text variant="caption" className="mt-stack">
              Fuller cups need more room at the bust, so a little extra is added.
            </Text>
          </View>
        ) : null}

        <View className="mt-group gap-margin">
          {FIELDS.map((f) => (
            <MeasureField key={f.key} fieldKey={f.key} label={f.label} hint={f.hint} />
          ))}
        </View>

        <View className="mt-group">
          <Text className="font-display-semi text-[17px] leading-[22px]">Inside leg</Text>
          <Text variant="caption" className="mb-stack mt-inline">
            Crotch to ankle. Used to check trouser length.
          </Text>
          <Segmented<LegMode>
            accessibilityLabel="Inside leg"
            options={[
              { value: "auto", label: "From my height" },
              { value: "manual", label: "Measure it" },
            ]}
            value={state.legMode}
            onChange={(legMode) => update({ legMode })}
          />
          {state.legMode === "auto" ? (
            <Text className="mt-item font-body-medium">
              {fit.autoLegCm != null
                ? `About ${fmt(fit.autoLegCm, state.body.height.unit)} ${state.body.height.unit}, a rough guess from your height.`
                : "Add your height and your inside leg is estimated from it."}
            </Text>
          ) : (
            <View className="mt-item">
              <MeasureField fieldKey="leg" label="Inside leg length" hint="Measure from the crotch seam down to your ankle." />
            </View>
          )}
        </View>

        <Text variant="caption" className="mb-item mt-group">
          {fit.bodyReady ? "Saved on this phone as you type." : "Chest and waist are needed to check a fit."}
        </Text>
        <BigButton label="Done" disabled={!fit.bodyReady} onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
