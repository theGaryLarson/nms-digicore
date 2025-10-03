// --- Data --------------------------------------------------------------

export const MAX_GLYPHS = 12; // P SSS YY ZZZ XXX

// Deterministic order for keypad/grid rendering

export const GLYPH_ORDER = [
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F'
] as const;

export type GlyphDigit = typeof GLYPH_ORDER[number];

export const HEX_DIGIT_LABEL: Record<GlyphDigit, string> = {
    '0': 'Sunset',
    '1': 'Bird',
    '2': 'Face',
    '3': 'Diplo',
    '4': 'Eclipse',
    '5': 'Balloon',
    '6': 'Boat',
    '7': 'Bug',
    '8': 'Dragonfly',
    '9': 'Galaxy',
    'A': 'Voxel',
    'B': 'Fish',
    'C': 'Tent',
    'D': 'Rocket',
    'E': 'Tree',
    'F': 'Atlas',
};

// Optional: if other parts of the app still expect an array
type HexDigitEntry = { d: GlyphDigit; label: string };

export const HEX_DIGITS: ReadonlyArray<HexDigitEntry> =
    GLYPH_ORDER.map((d) => ({d, label: HEX_DIGIT_LABEL[d]}));

// --- Utils --------------------------------------------------------------
export function hexToDec(hex: string): number {
    return hex ? parseInt(hex, 16) : 0;
}

export function cx(...c: Array<string | false | null | undefined>): string {
    return c.filter(Boolean).join(" ");
}

// Offset helper kept for future features (grid math / animations)
export function computeGlyphOffset(index: number) {
    const cols = 4; // historical 4×4 grid
    const row = Math.floor(index / cols);
    const col = index % cols;
    const posX = col / (cols - 1); // 0..1
    const posY = row / (cols - 1); // 0..1
    return {row, col, posX, posY} as const;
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