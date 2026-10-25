import { useEffect, useRef, useState, useCallback } from 'react';
import liquidGL, {
  type LiquidGLCallable,
  type LiquidGLEngine,
  type LiquidGLInteraction,
  type LiquidGLLensInstance,
} from 'liquid-gl';

export type LiquidGLBackendType = 'WebGPU' | 'WebGL2' | 'WebGL1' | 'CSS Fallback';

export interface LiquidGLRuntimeConfig {
  engine: LiquidGLEngine;
  resolution: number;
  refraction: number;
  bevelDepth: number;
  bevelWidth: number;
  frost: number;
  aberration: number;
  specular: boolean;
  shadow: boolean;
  tilt: boolean;
  tiltFactor: number;
  interaction: LiquidGLInteraction;
  interactionStrength: number;
  interactionRadius: number;
  interactionViscosity: number;
  tint: string | null;
}

export interface LiquidGLStatus {
  backend: LiquidGLBackendType;
  engineReady: boolean;
  activeLenses: number;
}

/**
 * Tự động phát hiện khả năng GPU thực tế của trình duyệt theo đúng chuỗi fallback
 * của liquidGL: WebGPU -> WebGL2 -> WebGL1 -> CSS backdrop-filter.
 */
export function detectAvailableBackend(preferred: LiquidGLEngine = 'auto'): LiquidGLBackendType {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 'CSS Fallback';
  }
  try {
    const nav = window.navigator as Navigator & { gpu?: unknown };
    if ((preferred === 'auto' || preferred === 'webgpu') && nav && nav.gpu) {
      return 'WebGPU';
    }
    const canvas = document.createElement('canvas');
    if (preferred === 'auto' || preferred === 'webgl2') {
      const gl2 = canvas.getContext('webgl2');
      if (gl2) return 'WebGL2';
    }
    if (preferred === 'auto' || preferred === 'webgl2' || preferred === 'webgl') {
      const gl1 = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl1) return 'WebGL1';
    }
  } catch {
    // Fallback to CSS if canvas/GPU probing is restricted
  }
  return 'CSS Fallback';
}

interface ExtendedWindow extends Window {
  liquidGL?: LiquidGLCallable;
  __liquidGLRenderer__?: {
    backend?: {
      device?: unknown;
      gl?: WebGLRenderingContext | WebGL2RenderingContext;
    };
  };
}

/**
 * Lấy backend đang thực sự hoạt động từ instance renderer của liquidGL
 */
export function getActiveLiquidGLBackend(preferred: LiquidGLEngine = 'auto'): LiquidGLBackendType {
  if (typeof window === 'undefined') return 'CSS Fallback';
  const win = window as ExtendedWindow;
  const renderer = win.__liquidGLRenderer__;
  if (renderer?.backend) {
    const backend = renderer.backend;
    if (backend.device) return 'WebGPU';
    if (backend.gl) {
      if (typeof WebGL2RenderingContext !== 'undefined' && backend.gl instanceof WebGL2RenderingContext) {
        return 'WebGL2';
      }
      return 'WebGL1';
    }
  }
  return detectAvailableBackend(preferred);
}

function resolveCallable(): LiquidGLCallable | null {
  if (typeof window === 'undefined') return null;
  const win = window as ExtendedWindow;
  const fn = liquidGL || win.liquidGL;
  return typeof fn === 'function' ? fn : null;
}

function normalizeInstances(
  result: LiquidGLLensInstance | LiquidGLLensInstance[] | null | undefined
): LiquidGLLensInstance[] {
  if (!result) return [];
  return Array.isArray(result) ? result : [result];
}

/**
 * Hook quản lý vòng đời thực tế của thư viện `liquidGL` (naughtyduk/liquidGL) trong React.
 * - Khởi tạo theo đúng nhóm zIndex:
 *   + Navbar: zIndex: 40 (anchor trong sticky header)
 *   + Search: zIndex: 20
 *   + Filters: zIndex: 20 (dùng chung canvas với Search)
 *   + Cards: zIndex: 15 (Document Cards & Featured Card, chung 1 shared canvas)
 *   + Menu: zIndex: 50 (Mobile menu, Drawer, Command Palette modal)
 * - Đăng ký phần tử nền động bằng `liquidGL.registerDynamic()`.
 * - Tự động đồng bộ cuộn mượt và render loop.
 * - Cập nhật sắc độ kính tại runtime qua `lens.setTint()` mà không cần khởi tạo lại canvas.
 * - Dọn dẹp triệt để từng lens bằng `lens.destroy()` khi unmount hoặc thay đổi danh sách phần tử (an toàn với React StrictMode).
 */
export function useLiquidGL(
  config: LiquidGLRuntimeConfig,
  depsKey: string
): {
  status: LiquidGLStatus;
  reinitialize: () => void;
} {
  const instancesRef = useRef<LiquidGLLensInstance[]>([]);
  const [reloadTick, setReloadTick] = useState(0);
  const [status, setStatus] = useState<LiquidGLStatus>(() => ({
    backend: detectAvailableBackend(config.engine),
    engineReady: false,
    activeLenses: 0,
  }));

  const destroyAllLenses = useCallback(() => {
    if (instancesRef.current.length > 0) {
      instancesRef.current.forEach((inst) => {
        try {
          if (inst && typeof inst.destroy === 'function') {
            inst.destroy();
          }
        } catch {
          // Ignore teardown errors on already-removed DOM nodes
        }
      });
      instancesRef.current = [];
    }
  }, []);

  // Cập nhật tint thời gian thực bằng API chính thức `lens.setTint()` mà không cần tạo lại canvas GPU
  useEffect(() => {
    if (instancesRef.current.length > 0) {
      instancesRef.current.forEach((inst) => {
        try {
          if (inst && typeof inst.setTint === 'function') {
            inst.setTint(config.tint);
          }
        } catch {
          // Fallback CSS handles tint automatically via CSS variables
        }
      });
    }
  }, [config.tint]);

  useEffect(() => {
    let isCancelled = false;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const detectedBackend = detectAvailableBackend(config.engine);
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 768;
    const effectiveResolution = isMobileViewport ? Math.min(config.resolution, 1.5) : config.resolution;

    // Debounce ngắn (100ms) để DOM React commit xong layout
    const initTimer = window.setTimeout(() => {
      if (isCancelled) return;
      const callable = resolveCallable();

      const domTargetCount = document.querySelectorAll(
        '.liquidgl-nav-lens, .liquidgl-filter-lens, .liquidgl-card-lens, .liquidgl-menu-lens'
      ).length;

      if (!callable) {
        setStatus({
          backend: detectedBackend,
          engineReady: false,
          activeLenses: domTargetCount,
        });
        return;
      }

      // Dọn dẹp các lens cũ trước khi khởi tạo mới (StrictMode-safe)
      destroyAllLenses();

      const createdInstances: LiquidGLLensInstance[] = [];
      const snapshotSelector = document.querySelector('#liquidgl-wallpaper-stage')
        ? '#liquidgl-wallpaper-stage'
        : 'body';

      try {
        // Nhóm 1: Thanh điều hướng Header (Sticky Navbar, zIndex: 40)
        if (document.querySelector('.liquidgl-nav-lens')) {
          const navRes = callable({
            engine: config.engine,
            snapshot: snapshotSelector,
            target: '.liquidgl-nav-lens',
            resolution: effectiveResolution,
            zIndex: 40,
            content: false,
            refraction: Math.min(0.08, config.refraction * 1.2),
            aberration: config.aberration,
            bevelDepth: config.bevelDepth,
            bevelWidth: config.bevelWidth,
            frost: config.frost,
            shadow: config.shadow,
            specular: !prefersReducedMotion && config.specular,
            reveal: 'none',
            tilt: false,
            draggable: false,
            interaction: 'none',
            magnify: 1,
            tint: config.tint,
          });
          createdInstances.push(...normalizeInstances(navRes));
        }

        // Nhóm 2: Thanh Bộ Lọc & Danh Mục (Capsule Filters, zIndex: 20)
        if (document.querySelector('.liquidgl-filter-lens')) {
          const filterRes = callable({
            engine: config.engine,
            snapshot: snapshotSelector,
            target: '.liquidgl-filter-lens',
            resolution: effectiveResolution,
            zIndex: 20,
            content: false,
            refraction: Math.min(0.065, config.refraction * 0.95),
            aberration: 0,
            bevelDepth: Math.min(0.035, config.bevelDepth * 0.45),
            bevelWidth: Math.min(0.08, config.bevelWidth * 0.5),
            frost: Math.max(0.15, config.frost * 0.6),
            shadow: config.shadow,
            specular: false,
            reveal: 'none',
            tilt: false,
            draggable: false,
            interaction: 'none',
            magnify: 1,
            tint: config.tint,
          });
          createdInstances.push(...normalizeInstances(filterRes));
        }

        // Nhóm 4: Các Card Tài Liệu (Document Cards & Featured Card, zIndex: 15, chung 1 canvas)
        if (document.querySelector('.liquidgl-card-lens')) {
          const cardRes = callable({
            engine: config.engine,
            snapshot: snapshotSelector,
            target: '.liquidgl-card-lens',
            resolution: effectiveResolution,
            zIndex: 15,
            content: false,
            refraction: Math.min(0.06, config.refraction * 0.9),
            aberration: 0,
            bevelDepth: Math.min(0.03, config.bevelDepth * 0.4),
            bevelWidth: Math.min(0.07, config.bevelWidth * 0.45),
            frost: Math.max(0.12, config.frost * 0.55),
            shadow: config.shadow,
            specular: false, // Tắt specular highlight giả lập trên thẻ tài liệu để loại bỏ hoàn toàn đốm trắng chói
            reveal: 'none',
            tilt: !prefersReducedMotion && config.tilt,
            tiltFactor: Math.min(config.tiltFactor, 3),
            tiltEase: 400,
            draggable: false,
            interaction: 'none',
            magnify: 1,
            tint: config.tint,
          });
          createdInstances.push(...normalizeInstances(cardRes));
        }

        // Nhóm 5: Menu / Drawer / Command Palette (Overlay Surfaces, zIndex: 50)
        if (document.querySelector('.liquidgl-menu-lens')) {
          const menuRes = callable({
            engine: config.engine,
            snapshot: snapshotSelector,
            target: '.liquidgl-menu-lens',
            resolution: effectiveResolution,
            zIndex: 50,
            content: false,
            refraction: config.refraction,
            aberration: config.aberration,
            bevelDepth: config.bevelDepth,
            bevelWidth: config.bevelWidth,
            frost: Math.max(0.5, config.frost),
            shadow: true,
            specular: true,
            reveal: 'none',
            tilt: false,
            draggable: false,
            interaction: 'none',
            tint: config.tint,
          });
          createdInstances.push(...normalizeInstances(menuRes));
        }

        // Phục hồi và bảo đảm tuyệt đối độ tương tác (click, nhập liệu) và hiển thị trên DOM thực
        createdInstances.forEach((inst) => {
          if (inst?.el) {
            inst.el.style.pointerEvents = 'auto';
            inst.el.style.opacity = '1';
          }
        });

        // Đăng ký các phần tử ánh sáng nền động theo đúng tài liệu `liquidGL.registerDynamic()`
        if (typeof callable.registerDynamic === 'function' && !prefersReducedMotion) {
          const dynamicOrbs = document.querySelectorAll('.liquidgl-dynamic-orb');
          if (dynamicOrbs.length > 0) {
            callable.registerDynamic(Array.from(dynamicOrbs));
          }
        }

        instancesRef.current = createdInstances;
        const liveBackend = getActiveLiquidGLBackend(config.engine);

        setStatus({
          backend: liveBackend,
          engineReady: true,
          activeLenses: createdInstances.length || domTargetCount,
        });
      } catch (err) {
        console.warn('LiquidGL initialization encountered an issue, falling back to CSS:', err);
        destroyAllLenses();
        setStatus({
          backend: 'CSS Fallback',
          engineReady: false,
          activeLenses: domTargetCount,
        });
      }
    }, 100);

    return () => {
      isCancelled = true;
      window.clearTimeout(initTimer);
      destroyAllLenses();
    };
  }, [
    config.engine,
    config.resolution,
    config.refraction,
    config.bevelDepth,
    config.bevelWidth,
    config.frost,
    config.aberration,
    config.specular,
    config.shadow,
    config.tilt,
    config.tiltFactor,
    config.interaction,
    config.interactionStrength,
    config.interactionRadius,
    config.interactionViscosity,
    depsKey,
    reloadTick,
    destroyAllLenses,
  ]);

  const reinitialize = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  return { status, reinitialize };
}
