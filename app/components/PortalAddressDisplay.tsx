"use client";

import React from "react";
import styles from "./PortalAddressDisplay.module.css";
import { MAX_GLYPHS } from "@/lib/util/helpers";

/**
 * Renders the 12 glyph slots stretched across full width,
 * with tight spacing and hex labels underneath.
 */
type Props = {
    glyphs: string[]; // array of hex chars 0–F (length <= MAX_GLYPHS)
};

export default function PortalAddressDisplay({ glyphs }: Props) {
    return (
        <div className="panel panel-pad">
            <div className="text-xs tracking-wide text-slate-400 mb-2">
                PORTAL ADDRESS (GLYPHS → HEX)
            </div>

            <div className="bg-black/40 rounded-lg p-3">
                <div className={styles.strip}>
                    {Array.from({ length: MAX_GLYPHS }).map((_, i) => {
                        const d = glyphs[i];
                        return (
                            <div className={styles.cell} key={i}>
                                {d ? (
                                    <span aria-hidden className={`nms-glyph ${styles.glyph}`}>
                    {d}
                  </span>
                                ) : (
                                    <div className={styles.placeholder} />
                                )}
                                <div className={styles.hex}>{d ?? "_"}</div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
