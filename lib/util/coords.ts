/**
 * NMS coordinate conversion helpers.
 * Sources:
 * - Portal format [P][SSS][YY][ZZZ][XXX] and voxel note. (Gamepedia)
 * - Corner/center offset tables & worked examples. (Fandom “Galactic Coordinates”)
 * - Universe Address layout [??][P][SSS][GG][YY][ZZZ][XXX]. (Fandom “Universal Address”)
 *
 * Purple systems range 0x3E8–0x429. (Fandom “Galactic Coordinates”)
 */

export type PortalParts = {
    P: number;     // 0..0xF
    SSS: number;   // 0..0xFFF
    YY: number;    // 0..0xFF
    ZZZ: number;   // 0..0xFFF
    XXX: number;   // 0..0xFFF
};

export type Galactic = {
    X: number;     // 0..0xFFF  (signal booster “XXXX”)
    Y: number;     // 0..0xFF   (signal booster “YYYY”, effectively 00YY)
    Z: number;     // 0..0xFFF  (“ZZZZ”)
    SSS: number;   // 0..0xFFF  (“SSSS”)
    P?: number;    // optional planet index if you want to carry it
};

export type SignedXYZ = { x: number; y: number; z: number };

/** constants for the center↔corner offsets */
const SHIFT_XZ = 0x801; // == -0x7FF modulo 0x1000
const SHIFT_Y  = 0x81;  // == -0x7F  modulo 0x100

/** clamp & pad helpers */
const u12 = (n: number) => ((n % 0x1000) + 0x1000) % 0x1000;
const u8  = (n: number) => ((n % 0x100)  + 0x100)  % 0x100;
const hex = (n: number, width: number) => n.toString(16).toUpperCase().padStart(width, "0");

/** parse a 12-nibble portal hex string into parts */
export function parsePortalHex(hex12: string): PortalParts {
    const s = hex12.replace(/\s+/g, "").toUpperCase();
    if (!/^[0-9A-F]{12}$/.test(s)) throw new Error("Portal hex must be 12 hex characters");
    return {
        P: parseInt(s.slice(0, 1), 16),
        SSS: parseInt(s.slice(1, 4), 16),
        YY: parseInt(s.slice(4, 6), 16),
        ZZZ: parseInt(s.slice(6, 9), 16),
        XXX: parseInt(s.slice(9, 12), 16),
    };
}

/** format parts back to 12-nibble portal hex */
export function formatPortalHex(p: PortalParts): string {
    if (p.P < 0 || p.P > 0xF)   throw new Error("P out of range");
    if (p.SSS < 0 || p.SSS > 0xFFF || p.YY < 0 || p.YY > 0xFF ||
        p.ZZZ < 0 || p.ZZZ > 0xFFF || p.XXX < 0 || p.XXX > 0xFFF) {
        throw new Error("one or more fields out of range");
    }
    return `${p.P.toString(16).toUpperCase()}${hex(p.SSS,3)}${hex(p.YY,2)}${hex(p.ZZZ,3)}${hex(p.XXX,3)}`;
}

/** convert portal parts → signal-booster galactic coords (corner-origin) */
export function portalPartsToGalactic(p: PortalParts): Galactic {
    return {
        X: u12(p.XXX - SHIFT_XZ),  // invert +801 => −801 mod 0x1000
        Y: u8 (p.YY  - SHIFT_Y ),
        Z: u12(p.ZZZ - SHIFT_XZ),
        SSS: p.SSS,
        P: p.P,
    };
}

/** convert galactic coords → portal parts (center-origin) */
export function galacticToPortalParts(g: Galactic): PortalParts {
    const XXX = u12(g.X + SHIFT_XZ);
    const YY  = u8 (g.Y + SHIFT_Y);
    const ZZZ = u12(g.Z + SHIFT_XZ);
    return { P: g.P ?? 0, SSS: u12(g.SSS), YY, ZZZ, XXX };
}

/** stringify galactic coords as “XXXX:YYYY:ZZZZ:SSSS” */
export function formatGalactic(g: Galactic): string {
    return `${hex(g.X,4)}:${hex(g.Y,4)}:${hex(g.Z,4)}:${hex(g.SSS,4)}`;
}

/** parse “XXXX:YYYY:ZZZZ:SSSS” (flexibly accepts 0x, spaces, etc.) */
export function parseGalactic(s: string): Galactic {
    const m = s.trim().toUpperCase().replace(/0X/g,"").match(/^([0-9A-F]{1,4})[:\s-]?([0-9A-F]{1,4})[:\s-]?([0-9A-F]{1,4})[:\s-]?([0-9A-F]{1,4})$/);
    if (!m) throw new Error("Invalid galactic coord string");
    return { X: parseInt(m[1],16), Y: parseInt(m[2],16), Z: parseInt(m[3],16), SSS: parseInt(m[4],16) };
}

/** portal parts ↔ signed X/Y/Z (−2048..2047, −128..127) */
export function portalToSignedXYZ(p: PortalParts): SignedXYZ {
    const x = p.XXX >= 0x800 ? p.XXX - 0x1000 : p.XXX;
    const y = p.YY  >= 0x80  ? p.YY  - 0x100  : p.YY;
    const z = p.ZZZ >= 0x800 ? p.ZZZ - 0x1000 : p.ZZZ;
    return { x, y, z };
}

export function signedXYZToPortal(xyz: SignedXYZ): Pick<PortalParts,"YY"|"ZZZ"|"XXX"> {
    const XXX = xyz.x < 0 ? xyz.x + 0x1000 : xyz.x;
    const YY  = xyz.y < 0 ? xyz.y + 0x100   : xyz.y;
    const ZZZ = xyz.z < 0 ? xyz.z + 0x1000 : xyz.z;
    if ([XXX,ZZZ].some(n => n < 0 || n > 0xFFF) || YY < 0 || YY > 0xFF) throw new Error("signed XYZ out of range");
    return { XXX, YY, ZZZ };
}

/** portal hex → UA (16 nibbles) by inserting buffer '00' and galaxy index GG (default Euclid=00) */
export function portalHexToUniverseAddress(hex12: string, galaxyHex = "00", buffer = "00"): string {
    const p = parsePortalHex(hex12);
    const GG = galaxyHex.toUpperCase().padStart(2,"0");
    if (!/^[0-9A-F]{2}$/.test(GG)) throw new Error("galaxyHex must be 2 hex digits");
    return `${buffer}${p.P.toString(16).toUpperCase()}${hex(p.SSS,3)}${GG}${hex(p.YY,2)}${hex(p.ZZZ,3)}${hex(p.XXX,3)}`;
}

/** UA (16 hex) → portal hex (drop ?? and GG) */
export function universeAddressToPortalHex(ua16: string): string {
    const s = ua16.replace(/\s+/g, "").toUpperCase();
    if (!/^[0-9A-F]{16}$/.test(s)) throw new Error("Universe Address must be 16 hex characters");
    return s.slice(2,3) + s.slice(3,6) + s.slice(8,10) + s.slice(10,13) + s.slice(13,16);
}

/** convenience: glyph digits (0..F) <-> portal hex */
export function glyphsToPortalHex(glyphDigits: (string|number)[]): string {
    const nibbles = glyphDigits.map(g => typeof g === "number" ? g.toString(16) : String(g)).join("");
    if (!/^[0-9A-Fa-f]{12}$/.test(nibbles)) throw new Error("Need 12 glyph digits 0–F");
    return nibbles.toUpperCase();
}

export function portalHexToGlyphs(hex12: string): number[] {
    const s = parsePortalHex(hex12); // validates
    const packed = formatPortalHex(s);
    return [...packed].map(c => parseInt(c,16));
}

/** purple-system detector */ // Purple system IDs as per Worlds Part II (SSI 0x3E8–0x429)
export function isPurpleSystem(sssHex?: string): boolean {
    if (!sssHex || sssHex.length === 0) return false;
    const dec = parseInt(sssHex, 16);
    return dec >= 0x3e8 && dec <= 0x429; // inclusive
}