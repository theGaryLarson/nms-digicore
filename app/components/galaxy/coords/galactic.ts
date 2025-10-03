export type Galactic = { X: number; Y: number; Z: number };

export function galacticToWorld(g: Galactic) {
  // Placeholder center subtraction: real numbers TBD
  return { x: g.X, y: g.Y, z: g.Z };
}

export function worldToGalactic(p: { x: number; y: number; z: number }): Galactic {
  return { X: p.x, Y: p.y, Z: p.z };
}

