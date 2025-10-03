"use client";

import React from "react";
import ConverterRow from "@/app/components/ConverterRow";
import {
    formatGalactic,
    formatPortalHex,
    galacticToPortalParts,
    glyphsToPortalHex,
    parseGalactic,
    parsePortalHex,
    portalPartsToGalactic,
    portalToSignedXYZ,
    signedXYZToPortal,
    portalHexToUniverseAddress,
    universeAddressToPortalHex,
    PortalParts,
} from "@/lib/util/coords";
import { MAX_GLYPHS } from "@/lib/util/helpers";

type Props = {
    glyphs: string[];
    onGlyphsChange: (digits: string[]) => void;
    galaxyHex?: string; // default "00"
};

function safePartsFromGlyphs(g: string[]): PortalParts | null {
    if (g.length !== MAX_GLYPHS) return null;
    try { return parsePortalHex(g.join("")); } catch { return null; }
}

export default function CoordinateConverterPanel({
                                                     glyphs,
                                                     onGlyphsChange,
                                                     galaxyHex = "00",
                                                 }: Props) {
    // ----- derived strings (cheap to compute, no memo needed) -----
    const glyphStr = glyphs.join("");
    const portalHex = glyphStr.length === MAX_GLYPHS ? glyphStr : glyphStr.padEnd(MAX_GLYPHS, "_");

    const parts = safePartsFromGlyphs(glyphs);

    const galacticStr = parts
        ? formatGalactic(portalPartsToGalactic(parts))
        : "____:____:____:____";

    const uaStr = parts
        ? portalHexToUniverseAddress(formatPortalHex(parts), galaxyHex)
        : "________________";

    const signedStr = parts
        ? (() => {
            const { x, y, z } = portalToSignedXYZ(parts);
            return `${x},${y},${z}`;
        })()
        : "_,_,_";

    // ----- commit handlers (convert back to canonical glyphs) -----
    const commitPortalHex = (value: string) => {
        try {
            const p = parsePortalHex(value);
            onGlyphsChange(formatPortalHex(p).split(""));
        } catch {}
    };

    const commitGlyphDigits = (value: string) => {
        try {
            const hex12 = glyphsToPortalHex(value.split(""));
            onGlyphsChange(hex12.split(""));
        } catch {}
    };

    const commitGalactic = (value: string) => {
        try {
            const g = parseGalactic(value);
            const p = galacticToPortalParts(g);
            onGlyphsChange(formatPortalHex(p).split(""));
        } catch {}
    };

    const commitUA = (value: string) => {
        try {
            const hex12 = universeAddressToPortalHex(value);
            commitPortalHex(hex12);
        } catch {}
    };

    const commitSigned = (value: string) => {
        const m = value.trim().match(/^\s*(-?\d{1,4})\s*[, ]\s*(-?\d{1,3})\s*[, ]\s*(-?\d{1,4})\s*$/);
        if (!m) return;

        const x = parseInt(m[1], 10);
        const y = parseInt(m[2], 10);
        const z = parseInt(m[3], 10);

        try {
            const cur = parts ?? { P: 0, SSS: 0, YY: 0, ZZZ: 0, XXX: 0 };
            const yz = signedXYZToPortal({ x, y, z });
            const merged: PortalParts = { P: cur.P, SSS: cur.SSS, YY: yz.YY, ZZZ: yz.ZZZ, XXX: yz.XXX };
            onGlyphsChange(formatPortalHex(merged).split(""));
        } catch {}
    };

    // ----- UI -----------------------------------------------------
    return (
        <div className="panel panel-pad">
            <div className="text-xs tracking-wide text-slate-400 mb-2">CONVERTERS</div>
            <div className="flex flex-col gap-2">
                <ConverterRow
                    key={`portal-${portalHex}`}          // force reset when canonical changes
                    label="Portal Hex"
                    value={portalHex.replace(/_/g, "")}
                    initialValue={portalHex}
                    onCommitAction={commitPortalHex}
                    mono
                    placeholder="12 hex digits, e.g. 1A2BC3DEF456"
                />

                <ConverterRow
                    key={`glyphs-${portalHex}`}
                    label="Glyph Digits"
                    value={portalHex.replace(/_/g, "")}
                    initialValue={portalHex}
                    onCommitAction={commitGlyphDigits}
                    mono
                    placeholder="12 glyph digits 0–F"
                />

                <ConverterRow
                    key={`gal-${galacticStr}`}
                    label="Galactic"
                    value={galacticStr}
                    initialValue={galacticStr}
                    onCommitAction={commitGalactic}
                    mono
                    placeholder="XXXX:YYYY:ZZZZ:SSSS"
                />

                <ConverterRow
                    key={`ua-${uaStr}`}
                    label="Universe Addr"
                    value={uaStr}
                    initialValue={uaStr}
                    onCommitAction={commitUA}
                    mono
                    placeholder="16 hex (e.g. 00 P SSS GG YY ZZZ XXX)"
                />

                <ConverterRow
                    key={`signed-${signedStr}`}
                    label="Signed XYZ"
                    value={signedStr}
                    initialValue={signedStr}
                    onCommitAction={commitSigned}
                    mono
                    placeholder="x,y,z  (e.g. -120,14,980)"
                />
            </div>
        </div>
    );
}
