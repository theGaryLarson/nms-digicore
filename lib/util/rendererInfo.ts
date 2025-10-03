// lib/util/rendererInfo.ts
import * as THREE from "three";

export type RendererKind = "webgpu" | "webgl2" | "webgl1" | "unknown";

export type RendererInfo = {
    kind: RendererKind;
    version?: string;         // e.g. "WebGL 2.0 (...)""
    vendor?: string;          // GPU vendor (unmasked if available)
    renderer?: string;        // GPU/driver string (unmasked if available)
};

export function getRendererInfo(
    r: unknown
): RendererInfo {
    const anyR = r as any;

    // three/examples WebGPURenderer sets this flag
    if (anyR?.isWebGPURenderer) {
        return { kind: "webgpu" };
    }

    // Three's WebGLRenderer sets this flag
    if (anyR?.isWebGLRenderer && typeof anyR.getContext === "function") {
        const gl = anyR.getContext() as WebGLRenderingContext | WebGL2RenderingContext;
        const kind: RendererKind = (gl instanceof WebGL2RenderingContext) ? "webgl2" : "webgl1";

        // Try to get unmasked vendor/renderer (may be null on some browsers)
        const debug = gl.getExtension("WEBGL_debug_renderer_info") as
            | { UNMASKED_VENDOR_WEBGL: number; UNMASKED_RENDERER_WEBGL: number }
            | null;

        const version = gl.getParameter(gl.VERSION) as string;
        const vendor = debug
            ? (gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) as string)
            : (gl.getParameter(gl.VENDOR) as string);
        const renderer = debug
            ? (gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) as string)
            : (gl.getParameter(gl.RENDERER) as string);

        return { kind, version, vendor, renderer };
    }

    return { kind: "unknown" };
}

export function logRendererInfo(r: unknown): void {
    const info = getRendererInfo(r);
    console.log(`[Renderer]`, info.kind.toUpperCase(), info);
}
