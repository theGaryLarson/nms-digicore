export type PointRecord = { X: number; Y: number; Z: number; color?: string };
export type Dataset = { points: PointRecord[]; meta?: Record<string, unknown> };
export type RegionDef = { id: string };

