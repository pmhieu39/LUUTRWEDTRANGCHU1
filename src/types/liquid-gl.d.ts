/**
 * Ambient TypeScript Definitions for naughtyduk/liquidGL (npm package: `liquid-gl` v3.0.0)
 * Reference: https://github.com/naughtyduk/liquidGL
 */

declare module 'liquid-gl' {
  export type LiquidGLEngine = 'auto' | 'webgpu' | 'webgl2' | 'webgl';
  export type LiquidGLReveal = 'fade' | 'none';
  export type LiquidGLInteraction = 'none' | 'fluid';

  export interface LiquidGLDragInfo {
    x: number;
    y: number;
  }

  export interface LiquidGLLensInstance {
    /**
     * Dyes the pane at runtime with any CSS colour; alpha sets the dye strength.
     * Honoured by WebGPU, WebGL2, WebGL1, and CSS fallback.
     */
    setTint: (color: string | null) => void;
    /**
     * Toggles draggable state at runtime.
     */
    setDraggable: (enabled: boolean) => void;
    /**
     * Tears down this lens: restores original styles, removes listeners, and frees GPU resources.
     */
    destroy: () => void;
    el?: HTMLElement;
    options?: LiquidGLOptions;
  }

  export interface LiquidGLCallbacks {
    init?: (instance: LiquidGLLensInstance) => void;
    dragstart?: (instance: LiquidGLLensInstance, info: LiquidGLDragInfo) => void;
    drag?: (instance: LiquidGLLensInstance, info: LiquidGLDragInfo) => void;
    dragend?: (instance: LiquidGLLensInstance, info: LiquidGLDragInfo) => void;
  }

  export interface LiquidGLOptions {
    /** Required. CSS selector for the element(s) to glassify. */
    target: string;
    /** Render backend chain: 'auto' (WebGPU -> WebGL2 -> WebGL1 -> CSS), 'webgpu', 'webgl2', or 'webgl'. */
    engine?: LiquidGLEngine;
    /** CSS selector for the element to snapshot. Defaults to 'body'. */
    snapshot?: string;
    /** Resolution of the background snapshot (clamped 0.1-3.0). Defaults to 2.0. */
    resolution?: number;
    /** Explicit stacking order for the lens; lenses sharing a canvas must use the same zIndex. */
    zIndex?: number;
    /** CSS selector for sub-element rendered as crisp overlay content, or false to disable. */
    content?: string | boolean;
    /** Base refraction offset applied across the pane (0-1). Defaults to 0.01. */
    refraction?: number;
    /** Chromatic aberration strength (0-1). Scales with refraction at the bevel. Defaults to 0. */
    aberration?: number;
    /** Additional refraction on the edge to simulate depth (0-1). Defaults to 0.08. */
    bevelDepth?: number;
    /** Width of the bevel zone as a fraction of the shortest side (0-1). Defaults to 0.15. */
    bevelWidth?: number;
    /** Blur radius in pixels for a frosted look. 0 is clear. */
    frost?: number;
    /** Toggles a soft drop-shadow under the pane. Defaults to true. */
    shadow?: boolean;
    /** Enables animated specular highlights. Defaults to true. */
    specular?: boolean;
    /** Reveal animation: 'fade' or 'none'. Defaults to 'fade'. */
    reveal?: LiquidGLReveal;
    /** Enables 3D tilt interaction on cursor movement. Defaults to false. */
    tilt?: boolean;
    /** Depth of the tilt in degrees (0-25 recommended). Defaults to 5. */
    tiltFactor?: number;
    /** Duration in ms for the tilt to settle. Defaults to 400. */
    tiltEase?: number;
    /** Lets the pane be picked up and moved with mouse or touch. Defaults to false. */
    draggable?: boolean;
    /** Pointer interaction mode: 'none' or 'fluid'. Defaults to 'none'. */
    interaction?: LiquidGLInteraction;
    /** Strength of the fluid displacement (0-1). Defaults to 0.5. */
    interactionStrength?: number;
    /** Radius of the fluid interaction as a proportion of shortest side (0-1). Defaults to 0.35. */
    interactionRadius?: number;
    /** How quickly the fluid surface settles (0-1). Defaults to 0.65. */
    interactionViscosity?: number;
    /** Magnification factor of the lens (0.001-3.0). Defaults to 1. */
    magnify?: number;
    /** Optional glass dye - any CSS colour; alpha sets dye strength. Defaults to null. */
    tint?: string | null;
    /** Loads helper GUI (requires liquidGL-helper.js). Defaults to false. */
    helper?: boolean;
    /** Lifecycle and drag callbacks. */
    on?: LiquidGLCallbacks;
  }

  export interface LiquidGLCallable {
    (options: LiquidGLOptions): LiquidGLLensInstance | LiquidGLLensInstance[];
    registerDynamic?: (target: string | Element | Element[] | NodeListOf<Element>) => void;
    syncWith?: (config?: {
      gsap?: unknown;
      ScrollTrigger?: unknown;
      lenis?: unknown;
      locomotiveScroll?: unknown;
    }) => { lenis?: unknown; locomotiveScroll?: unknown };
  }

  const liquidGL: LiquidGLCallable;
  export default liquidGL;
}

declare global {
  interface Window {
    liquidGL?: import('liquid-gl').LiquidGLCallable;
    __liquidGLRenderer__?: {
      backend?: {
        device?: unknown;
        gl?: WebGLRenderingContext | WebGL2RenderingContext;
      };
      render?: () => void;
      useExternalTicker?: boolean;
    };
  }
}
