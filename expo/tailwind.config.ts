import type { Config } from "tailwindcss";

import { radius } from "./lib/radius";

const { hairlineWidth } = require("nativewind/theme");

const semantic = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./lib/**/*.{js,jsx,ts,tsx}"],
  // Must stay "class": with the default "media", NativeWind's web startup colorScheme.set throws → blank screen.
  // Switch schemes with colorScheme.set from nativewind; never change this flag.
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: semantic("background"),
        foreground: semantic("foreground"),
        card: { DEFAULT: semantic("card"), foreground: semantic("card-foreground") },
        primary: { DEFAULT: semantic("primary"), foreground: semantic("primary-foreground") },
        secondary: { DEFAULT: semantic("secondary"), foreground: semantic("secondary-foreground") },
        muted: { DEFAULT: semantic("muted"), foreground: semantic("muted-foreground") },
        destructive: { DEFAULT: semantic("destructive"), foreground: semantic("destructive-foreground") },
        border: semantic("border"),
        input: semantic("input"),
        // Fixed brand fills (verdict colours); text on them is ink or white in both appearances.
        ink: "#1A1714",
        paper: "#FFF6EC",
        brand: "#FF5A3C",
        azure: "#2D46FF",
        sun: "#FFC53D",
        mint: "#21C9A8",
      },
      fontFamily: {
        display: ["Fredoka_700Bold"],
        "display-semi": ["Fredoka_600SemiBold"],
        body: ["Poppins_400Regular"],
        "body-medium": ["Poppins_500Medium"],
        "body-semi": ["Poppins_600SemiBold"],
      },
      // Spacing steps (Space and rhythm): gap-item, px-margin, mt-group, pt-pause, …; mirrored as `space` in lib/theme.ts.
      spacing: { inline: "4px", stack: "8px", item: "12px", inset: "16px", margin: "20px", group: "32px", pause: "48px", hero: "96px" },
      borderWidth: { hairline: hairlineWidth() },
      height: { hairline: hairlineWidth() },
      borderRadius: {
        control: `${radius.control}px`,
        card: `${radius.card}px`,
        hero: `${radius.hero}px`,
      },
    },
  },
  plugins: [],
} satisfies Config;
