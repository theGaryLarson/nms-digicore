import { describe, it, expect } from "vitest";
import { galacticToWorld, worldToGalactic } from "@/app/components/galaxy/coords/galactic";

describe("galactic <-> world conversions", () => {
  it("roundtrips simple coords", () => {
    const g = { X: 10, Y: -2, Z: 5 };
    const w = galacticToWorld(g);
    const g2 = worldToGalactic(w);
    expect(g2).toEqual(g);
  });
});

