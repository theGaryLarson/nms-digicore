"use client";

import InfoCard from "@/app/components/InfoCard";
import CoordinateConverterPanel from "@/app/components/CoordinateConverterPanel";
import { computeGroups, hexToDec } from "@/lib/util/helpers";
import { GALAXY_LIST, GALAXY_HEX_TO_NAME } from "@/lib/util/galaxies";
import {isPurpleSystem} from "@/lib/util/coords";

type Props = {
    glyphs: string[];                            // canonical glyph digits (0–F, up to 12)
    onGlyphsChangeAction: (digits: string[]) => void;  // setter from parent
    galaxyHex?: string;                          // optional GG for Universe Address (default "00")
};

export default function AddressDetailsPanel({
                                                glyphs,
                                                onGlyphsChangeAction,
                                                galaxyHex = "00",
                                            }: Props) {
    // Always derive groups from the current glyphs
    const groups =  computeGroups(glyphs.join(""));

    // Galaxy card data
    const GG = (galaxyHex ?? "00").toUpperCase().padStart(2, "0");
    const galaxyName = GALAXY_HEX_TO_NAME[GG] ?? "Unknown";
    const galaxyNum =
        GALAXY_LIST.find((g) => g.hex === GG)?.num ?? parseInt(GG, 16) + 1;

    return (
        <div className="panel panel-pad">
            {/* Top: cards */}
            <div className="grid grid-cols-2 panel-gap text-sm">
                {/* Galaxy full-width */}
                <div className="col-span-2">
                    <InfoCard title={`GALAXY (${GG})`} value={galaxyName} dec={galaxyNum} />
                </div>

                <InfoCard
                    title="PLANET (P)"
                    value={groups.P || "—"}
                    dec={groups.P ? hexToDec(groups.P) : undefined}
                />
                <InfoCard
                    title="SYSTEM (SSS)"
                    value={groups.SSS || "—"}
                    dec={groups.SSS ? hexToDec(groups.SSS) : undefined}
                    badge={isPurpleSystem(groups.SSS) ? "Purple system" : undefined}
                />
                <InfoCard
                    title="UP/DOWN (YY)"
                    value={groups.YY || "—"}
                    dec={groups.YY ? hexToDec(groups.YY) : undefined}
                />
                <InfoCard
                    title="NORTH/SOUTH (ZZZ)"
                    value={groups.ZZZ || "—"}
                    dec={groups.ZZZ ? hexToDec(groups.ZZZ) : undefined}
                />
                <InfoCard
                    title="EAST/WEST (XXX)"
                    value={groups.XXX || "—"}
                    dec={groups.XXX ? hexToDec(groups.XXX) : undefined}
                />
            </div>

            {isPurpleSystem(groups.SSS) && (
                <div className="mt-2 text-[10px] md:text-xs text-fuchsia-300 bg-fuchsia-900/30 border border-fuchsia-700 rounded-lg p-2">
                    Purple star system detected. In Worlds Part II & later, these use
                    system indexes 0x3E8–0x429. Some require story unlocks to travel via portal.
                </div>
            )}

            {/* Bottom: converters */}
            <div className="mt-3">
                <CoordinateConverterPanel
                    glyphs={glyphs}
                    onGlyphsChange={onGlyphsChangeAction}
                    galaxyHex={GG}
                />
            </div>
        </div>
    );
}
