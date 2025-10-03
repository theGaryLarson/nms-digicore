import { describe, it, expect } from "vitest";
import { parseJsonPoints } from "@/app/components/galaxy/data/loaders";

describe("parseJsonPoints", () => {
  it("parses an array of point records", () => {
    const json = JSON.stringify([
      { X: 1, Y: 2, Z: 3, color: "#fff" },
      { X: 0, Y: 0, Z: 0 },
    ]);
    const ds = parseJsonPoints(json);
    expect(ds.points.length).toBe(2);
    expect(ds.points[0]).toMatchObject({ X: 1, Y: 2, Z: 3, color: "#fff" });
  });

  it("returns empty dataset on invalid input", () => {
    const ds = parseJsonPoints("not-json");
    expect(ds.points.length).toBe(0);
  });
});

