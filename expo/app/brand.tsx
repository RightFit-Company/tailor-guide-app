import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { BRANDS } from "@/lib/brands";
import { useFitStore } from "@/lib/fit-store";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

export default function BrandScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  const { state, update } = useFitStore();
  const [query, setQuery] = useState("");

  const brands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? BRANDS.filter((b) => b.name.toLowerCase().includes(q)) : BRANDS;
  }, [query]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={brands}
        keyExtractor={(b) => b.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingBottom: insets.bottom + space.group }}
        ListHeaderComponent={
          <View className="pb-item pt-stack">
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder={`Search ${BRANDS.length} brands`}
              placeholderTextColor={c.mutedForeground}
              accessibilityLabel="Search brands"
              autoCorrect={false}
              returnKeyType="search"
              className="border-2 border-foreground font-body text-[17px]"
            />
          </View>
        }
        ListEmptyComponent={
          <Text className="py-group text-center text-muted-foreground">No brand called "{query.trim()}".</Text>
        }
        ItemSeparatorComponent={Separator}
        renderItem={({ item }) => {
          const selected = item.id === state.brandId;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                tick();
                update({ brandId: item.id, sizeLabel: "" });
                router.back();
              }}
              className="min-h-[52px] flex-row items-center justify-between active:opacity-60"
            >
              <Text className={selected ? "font-display text-[17px] leading-[22px]" : "font-body-medium text-[17px] leading-[22px]"}>
                {item.name}
              </Text>
              {selected ? <SymbolView {...symbolProps("checkmark")} size={20} tintColor={c.primary} /> : null}
            </Pressable>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

function Separator() {
  return <View className="h-hairline bg-foreground/20" />;
}
