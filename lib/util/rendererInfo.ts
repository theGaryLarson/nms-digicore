// lib/util/rendererInfo.ts
import * as THREE from "three";

export type RendererKind = "webgpu" | "webgl2" | "webgl1" | "unknown";

export type RendererInfo = {
    kind: RendererKind;
    version?: string;   // e.g. "WebGL 2.0 (...)"
    vendor?: string;    // GPU vendor (unmasked if available)
    renderer?: string;  // GPU/driver string (unmasked if available)
};

// Minimal structural shapes so we don't depend on Three's internals at the boundary
type WebGLLike = {
    isWebGLRenderer: true;
    getContext(): WebGLRenderingContext | WebGL2RenderingContext;
};

type WebGPULike = {
    isWebGPURenderer: true;
    info?: { adapter?: { name?: string } };
};

function isObject(x: unknown): x is Record<string, unknown> {
    return typeof x === "object" && x !== null;
}

function isWebGLRenderer(x: unknown): x is WebGLLike {
    return (
        isObject(x) &&
        x["isWebGLRenderer"] === true &&
        typeof (x as { getContext?: unknown }).getContext === "function"
    );
}

function isWebGPURenderer(x: unknown): x is WebGPULike {
    return isObject(x) && x["isWebGPURenderer"] === true;
}

export function getRendererInfo(r: unknown): RendererInfo {
    // three/examples WebGPURenderer sets this flag
    if (isWebGPURenderer(r)) {
        return { kind: "webgpu" };
    }

    // Three's WebGLRenderer sets this flag
    if (isWebGLRenderer(r)) {
        const gl = r.getContext();
        const kind: RendererKind =
            typeof WebGL2RenderingContext !== "undefined" &&
            gl instanceof WebGL2RenderingContext
                ? "webgl2"
                : "webgl1";

        // Try to get unmasked vendor/renderer (may be null on some browsers)
        const debug = gl.getExtension("WEBGL_debug_renderer_info") as
            | { UNMASKED_VENDOR_WEBGL: number; UNMASKED_RENDERER_WEBGL: number }
            | null;

        const versionRaw = gl.getParameter(gl.VERSION);
        const vendorRaw =
            debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
        const rendererRaw =
            debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);

        const version = typeof versionRaw === "string" ? versionRaw : undefined;
        const vendor = typeof vendorRaw === "string" ? vendorRaw : undefined;
        const renderer = typeof rendererRaw === "string" ? rendererRaw : undefined;

        return { kind, version, vendor, renderer };
    }

    return { kind: "unknown" };
}

export function logRendererInfo(r: unknown): void {
    const info = getRendererInfo(r);
    // Keep identical log shape
     
    console.log(`[Renderer]`, info.kind.toUpperCase(), info);
}
