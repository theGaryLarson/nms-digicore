import type { Dataset, PointRecord } from "./schema";

type MaybePoint = {
  X?: unknown;
  Y?: unknown;
  Z?: unknown;
  color?: unknown;
};

function isPointRecordLike(v: unknown): v is PointRecord {
  const r = v as MaybePoint;
  return (
    r != null && typeof r === "object" &&
    typeof r.X === "number" && typeof r.Y === "number" && typeof r.Z === "number" &&
    (r.color === undefined || typeof r.color === "string")
  );
}

export function parseJsonPoints(json: string): Dataset {
  try {
    const raw = JSON.parse(json) as unknown;
    if (Array.isArray(raw)) {
      const points: PointRecord[] = [];
      for (const r of raw) {
        if (isPointRecordLike(r)) {
          const { X, Y, Z, color } = r;
          points.push({ X, Y, Z, color });
        }
      }
      return { points };
    }
  } catch {
    // ignore
  }
  return { points: [] };
}
