
export type SoundMode = "mech" | "beep";

// 32-keypress pack — place files in /public/audio/keyboard/mech/
// Expected names: keypress-001.wav ... keypress-032.wav
export const pad3 = (n: number) => n.toString().padStart(3, "0");
export const MECH_BASENAMES: readonly string[] = Array.from({ length: 32 }, (_, i) => `keypress-${pad3(i + 1)}`);
export const MECH_EXTS: readonly ( "ogg" | "wav")[] = ["ogg", "wav"]; // prefer compressed, fall back to wav

export function createAudioCtx(): AudioContext {
    // Prefer standard, fall back to Safari prefix (cast avoids TS2551)
    const Ctx = (window).AudioContext || (window).webkitAudioContext;
    return new Ctx();
}

export function decodeAudio(ctx: AudioContext, ab: ArrayBuffer): Promise<AudioBuffer> {
    // Safari fallback: older versions require callback-style decodeAudioData
    return new Promise((resolve, reject) => {
        const anyCtx = ctx;
        if (typeof anyCtx.decodeAudioData === "function" && anyCtx.decodeAudioData.length >= 3) {
            anyCtx.decodeAudioData(ab, resolve, reject);
        } else {
            ctx.decodeAudioData(ab).then(resolve, reject);
        }
    });
}



