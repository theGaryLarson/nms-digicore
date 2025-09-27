// --- Data --------------------------------------------------------------
export const HEX_DIGITS = [
    { d: "0", label: "Sunset" },
    { d: "1", label: "Bird" },
    { d: "2", label: "Face" },
    { d: "3", label: "Diplo" },
    { d: "4", label: "Eclipse" },
    { d: "5", label: "Balloon" },
    { d: "6", label: "Boat" },
    { d: "7", label: "Bug" },
    { d: "8", label: "Dragonfly" },
    { d: "9", label: "Galaxy" },
    { d: "A", label: "Voxel" },
    { d: "B", label: "Fish" },
    { d: "C", label: "Tent" },
    { d: "D", label: "Rocket" },
    { d: "E", label: "Tree" },
    { d: "F", label: "Atlas" },
] as const;

export const MAX_GLYPHS = 12; // P SSS YY ZZZ XXX

// --- Utils --------------------------------------------------------------
export function hexToDec(hex: string): number { return hex ? parseInt(hex, 16) : 0; }
export function cx(...c: Array<string | false | null | undefined>): string { return c.filter(Boolean).join(" "); }

// Offset helper kept for future features (grid math / animations)
export function computeGlyphOffset(index: number) {
    const cols = 4; // historical 4×4 grid
    const row = Math.floor(index / cols);
    const col = index % cols;
    const posX = col / (cols - 1); // 0..1
    const posY = row / (cols - 1); // 0..1
    return { row, col, posX, posY } as const;
}

// Purple system IDs as per Worlds Part II (SSI 0x3E8–0x429)
export function isPurpleSystem(sssHex?: string): boolean {
    if (!sssHex || sssHex.length === 0) return false;
    const dec = parseInt(sssHex, 16);
    return dec >= 0x3e8 && dec <= 0x429; // inclusive
}

// Pure function so we can test grouping deterministically
export function computeGroups(hex: string) {
    const all = (hex + "".padEnd(MAX_GLYPHS - hex.length, " ")).slice(0, MAX_GLYPHS);
    return {
        P: all.slice(0, 1).trim(),
        SSS: all.slice(1, 4).trim(),
        YY: all.slice(4, 6).trim(),
        ZZZ: all.slice(6, 9).trim(),
        XXX: all.slice(9, 12).trim(),
    } as const;
}