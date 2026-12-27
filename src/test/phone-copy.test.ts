import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The phone app carries its own copy of the fit rules and size charts; both apps must give the same verdict.
describe("phone app fit rules", () => {
  for (const file of ["fit.ts", "brands.ts"]) {
    it(`expo/lib/${file} matches src/lib/${file}`, () => {
      const web = readFileSync(resolve(process.cwd(), "src/lib", file), "utf8");
      const phone = readFileSync(resolve(process.cwd(), "expo/lib", file), "utf8");
      expect(phone).toBe(web);
    });
  }
});
