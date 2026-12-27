import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { BRANDS, getSizes, typicalInseamCm, type Gender } from "./brands";
import {
  CUP_SIZES,
  adjustBodyForCup,
  computeFit,
  estimateInseamCm,
  recommendSize,
  toCm,
  type BodyCm,
  type BodyType,
  type CupSize,
  type FitResult,
  type GarmentType,
  type Unit,
} from "./fit";

export type FieldValue = { value: string; unit: Unit };
export type FieldKey = "chest" | "waist" | "hips" | "height" | "leg";
export type Values = Record<FieldKey, FieldValue>;
export type LegMode = "auto" | "manual";
export type Mode = "check" | "find";

export interface FitState {
  body: Values;
  bodyType: BodyType;
  cup: CupSize | "";
  legMode: LegMode;
  gender: Gender;
  garmentType: GarmentType;
  brandId: string;
  mode: Mode;
  sizeLabel: string;
}

// Same keys and shapes as the website, so a signed-in account can later sync them unchanged.
const BODY_KEY = "rightfit.body.v1";
const PROFILE_KEY = "rightfit.profile.v1";
const GARMENT_KEY = "rightfit.garment.v1";

const GARMENTS: GarmentType[] = ["top", "trousers", "shorts", "skirt", "dress"];
const emptyField = (): FieldValue => ({ value: "", unit: "cm" });

const DEFAULTS: FitState = {
  body: { chest: emptyField(), waist: emptyField(), hips: emptyField(), height: emptyField(), leg: emptyField() },
  bodyType: "woman",
  cup: "",
  legMode: "auto",
  gender: "womens",
  garmentType: "top",
  brandId: BRANDS[0]?.id ?? "next",
  mode: "check",
  sizeLabel: "",
};

function normalizeField(raw: unknown): FieldValue {
  if (typeof raw === "string") return { value: raw, unit: "cm" };
  if (raw && typeof raw === "object") {
    const f = raw as Partial<FieldValue>;
    return { value: typeof f.value === "string" ? f.value : "", unit: f.unit === "in" ? "in" : "cm" };
  }
  return emptyField();
}

function parseJson(text: string | null): Record<string, unknown> {
  if (!text) return {};
  try {
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Accepts "96", "96.5", "96,5" and stray spaces; anything else is no measurement. */
export function fieldToCm(f: FieldValue): number | undefined {
  const trimmed = f.value.trim().replace(",", ".");
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) && n > 0 ? toCm(n, f.unit) : undefined;
}

interface Store {
  state: FitState;
  update: (patch: Partial<FitState>) => void;
  setField: (key: FieldKey, patch: Partial<FieldValue>) => void;
}

const FitContext = createContext<Store | null>(null);

export function FitProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FitState>(DEFAULTS);
  const loaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const pairs = await AsyncStorage.multiGet([BODY_KEY, PROFILE_KEY, GARMENT_KEY]);
        if (cancelled) return;
        const body = parseJson(pairs[0]?.[1] ?? null);
        const profile = parseJson(pairs[1]?.[1] ?? null);
        const garment = parseJson(pairs[2]?.[1] ?? null);
        setState((s) => {
          const next: FitState = { ...s };
          if (Object.keys(body).length) {
            next.body = {
              chest: normalizeField(body["chest"]),
              waist: normalizeField(body["waist"]),
              hips: normalizeField(body["hips"]),
              height: normalizeField(body["height"]),
              leg: normalizeField(body["leg"]),
            };
          }
          const bodyType = profile["bodyType"];
          if (bodyType === "woman" || bodyType === "man") {
            next.bodyType = bodyType;
            next.gender = bodyType === "man" ? "mens" : "womens";
          }
          const cup = profile["cup"];
          if (typeof cup === "string" && (CUP_SIZES as readonly string[]).includes(cup)) next.cup = cup as CupSize;
          const legMode = profile["legMode"];
          if (legMode === "auto" || legMode === "manual") next.legMode = legMode;
          const gender = garment["gender"];
          if (gender === "womens" || gender === "mens") next.gender = gender;
          const garmentType = garment["garmentType"];
          if (typeof garmentType === "string" && (GARMENTS as string[]).includes(garmentType)) {
            next.garmentType = garmentType as GarmentType;
          }
          const brandId = garment["brandId"];
          if (typeof brandId === "string" && BRANDS.some((b) => b.id === brandId)) next.brandId = brandId;
          const mode = garment["mode"];
          if (mode === "check" || mode === "find") next.mode = mode;
          return next;
        });
      } finally {
        loaded.current = true;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    void AsyncStorage.multiSet([
      [BODY_KEY, JSON.stringify(state.body)],
      [PROFILE_KEY, JSON.stringify({ bodyType: state.bodyType, cup: state.cup, legMode: state.legMode })],
      [
        GARMENT_KEY,
        JSON.stringify({ gender: state.gender, garmentType: state.garmentType, brandId: state.brandId, mode: state.mode }),
      ],
    ]).catch(() => undefined);
  }, [state]);

  const update = useCallback((patch: Partial<FitState>) => setState((s) => ({ ...s, ...patch })), []);
  const setField = useCallback(
    (key: FieldKey, patch: Partial<FieldValue>) =>
      setState((s) => ({ ...s, body: { ...s.body, [key]: { ...s.body[key], ...patch } } })),
    [],
  );

  const store = useMemo(() => ({ state, update, setField }), [state, update, setField]);
  return <FitContext.Provider value={store}>{children}</FitContext.Provider>;
}

export function useFitStore(): Store {
  const store = useContext(FitContext);
  if (!store) throw new Error("useFitStore needs FitProvider");
  return store;
}

/** Everything the screens derive from the saved measurements and the chosen garment. */
export function useFit() {
  const { state: s } = useFitStore();
  const brand = BRANDS.find((b) => b.id === s.brandId) ?? BRANDS[0]!;
  const sizes = getSizes(brand, s.gender, s.garmentType);
  const bodyRaw: BodyCm & { height?: number | undefined } = {
    chest: fieldToCm(s.body.chest),
    waist: fieldToCm(s.body.waist),
    hips: fieldToCm(s.body.hips),
    height: fieldToCm(s.body.height),
    inseam: fieldToCm(s.body.leg),
  };
  const bodyParsed = adjustBodyForCup(bodyRaw, s.garmentType, s.bodyType, s.cup);
  const autoLegCm = bodyRaw.height != null ? estimateInseamCm(bodyRaw.height) : undefined;
  const legCm = s.legMode === "auto" ? autoLegCm : bodyRaw.inseam;
  const bodyReady = bodyRaw.chest != null && bodyRaw.waist != null;
  const hipsMissing = s.garmentType !== "top" && bodyRaw.hips == null;
  const recommendation = recommendSize(s.garmentType, bodyParsed, sizes);
  const sizeIndex = sizes.findIndex((x) => x.label === s.sizeLabel);
  const sizeEntry = sizeIndex >= 0 ? sizes[sizeIndex] : undefined;

  let result: FitResult | null = null;
  if (sizeEntry) {
    const lengthInfo =
      s.garmentType === "trousers" && legCm != null ? { legCm, inseamCm: typicalInseamCm(s.gender, sizeIndex) } : undefined;
    result = computeFit(
      s.garmentType,
      "cm",
      bodyParsed,
      { chest: sizeEntry.chest, waist: sizeEntry.waist, hips: sizeEntry.hips },
      false,
      lengthInfo,
    );
  }
  const legUnit: Unit = s.legMode === "auto" ? s.body.height.unit : s.body.leg.unit;
  return { brand, sizes, bodyRaw, autoLegCm, legCm, legUnit, bodyReady, hipsMissing, recommendation, sizeEntry, result };
}
