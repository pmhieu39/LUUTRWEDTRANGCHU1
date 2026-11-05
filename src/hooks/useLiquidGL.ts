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
    render?: () => void;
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
 * Đồng bộ lệnh vẽ (render) cưỡng bức đến TOÀN BỘ các WebGL renderers đang hoạt động
 * (Navbar, Filter, Cards - mỗi nhóm có zIndex và renderer riêng)
 */
function renderAllActiveLenses(instances: LiquidGLLensInstance[]) {
  const rendered = new Set<unknown>();
  instances.forEach((inst) => {
    const r = (inst as unknown as { renderer?: { render?: () => void } })?.renderer;
    if (r && typeof r.render === 'function' && !rendered.has(r)) {
      rendered.add(r);
      try {
        r.render();
      } catch {
        // ignore
      }
    }
  });
  if (typeof window !== 'undefined') {
    const win = window as ExtendedWindow;
    if (win.__liquidGLRenderer__ && typeof win.__liquidGLRenderer__.render === 'function' && !rendered.has(win.__liquidGLRenderer__)) {
      try {
        win.__liquidGLRenderer__.render();
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Hook quản lý vòng đời thực tế của thư viện `liquidGL` (naughtyduk/liquidGL) trong React.
 * - Khởi tạo theo đúng nhóm zIndex:
 *   + Navbar: zIndex: 40 (anchor trong sticky header)
 *   + Filters: zIndex: 20
 *   + Cards: zIndex: 15 (Document Cards & Featured Card, chung 1 shared canvas)
 *   + Menu: zIndex: 50 (Mobile menu, Drawer, Command Palette modal)
 * - Tối ưu 100% khi vuốt cuộn và Infinite Scroll:
 *   + shadow: false (loại bỏ hoàn toàn bóng ma WebGL, dùng CSS box-shadow thuần)
 *   + frost: 0 (loại bỏ hoàn toàn sương mù mờ đục quanh viền)
 *   + tilt: false (ngăn chặn méo hình/kéo lệch ảnh khi chạm vuốt)
 *   + mountNewCards (nạp lũy tiến thẻ mới mà không hủy thẻ cũ)
 */
export function useLiquidGL(
  config: LiquidGLRuntimeConfig,
  depsKey: string
): {
  status: LiquidGLStatus;
  reinitialize: () => void;
  mountNewCards: () => void;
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
    if (typeof document !== 'undefined') {
      document.querySelectorAll('[data-liquid-mounted]').forEach((el) => {
        el.removeAttribute('data-liquid-mounted');
      });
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

  // Đồng bộ tức thời chuyển động cuộn cho TOÀN BỘ các thấu kính WebGL (Navbar, Filter, Cards)
  useEffect(() => {
    let ticking = false;
    const handleScrollSync = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          renderAllActiveLenses(instancesRef.current);
        });
      }
    };
    window.addEventListener('scroll', handleScrollSync, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollSync);
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const detectedBackend = detectAvailableBackend(config.engine);
    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 768;
    const effectiveResolution = isMobileViewport ? 1.0 : Math.min(config.resolution, 1.4);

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
            refraction: Math.min(0.06, config.refraction),
            aberration: 0,
            bevelDepth: config.bevelDepth,
            bevelWidth: config.bevelWidth,
            frost: 0,
            shadow: false,
            specular: false,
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
            refraction: Math.min(0.05, config.refraction * 0.85),
            aberration: 0,
            bevelDepth: Math.min(0.03, config.bevelDepth * 0.4),
            bevelWidth: Math.min(0.07, config.bevelWidth * 0.45),
            frost: 0,
            shadow: false,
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
            refraction: Math.min(0.045, config.refraction * 0.75),
            aberration: 0, // Triệt tiêu viền màu cầu vồng mép kính
            bevelDepth: Math.min(0.03, config.bevelDepth * 0.4),
            bevelWidth: Math.min(0.07, config.bevelWidth * 0.45),
            frost: 0, // TRIỆT TIÊU 100% bóng mờ/sương mờ đục
            shadow: false, // TRIỆT TIÊU 100% bóng ma do WebGL sinh ra (dùng CSS box-shadow thuần)
            specular: false, // Tắt specular highlight giả lập để loại bỏ đốm trắng chói trôi khi cuộn
            reveal: 'none',
            tilt: false, // TẮT tilt trên thẻ để vuốt ngón tay không bị vênh/kéo 3D lệch ảnh
            draggable: false,
            interaction: 'none',
            magnify: 1,
            tint: config.tint,
          });
          const mountedCards = normalizeInstances(cardRes);
          document.querySelectorAll('.liquidgl-card-lens').forEach((el) => {
            el.setAttribute('data-liquid-mounted', '1');
          });
          createdInstances.push(...mountedCards);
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
            aberration: 0,
            bevelDepth: config.bevelDepth,
            bevelWidth: config.bevelWidth,
            frost: 0,
            shadow: false,
            specular: false,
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

  // Nạp thấu kính tăng cường (incremental) cho các thẻ tài liệu mới từ Infinite Scroll mà không hủy thẻ cũ
  const mountNewCards = useCallback(() => {
    const callable = resolveCallable();
    if (!callable) return;

    const unmountedCards = document.querySelectorAll(
      '.liquidgl-card-lens:not([data-liquid-mounted])'
    );
    if (unmountedCards.length === 0) return;

    const snapshotSelector = document.querySelector('#liquidgl-wallpaper-stage')
      ? '#liquidgl-wallpaper-stage'
      : 'body';

    const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 768;
    const effectiveResolution = isMobileViewport ? 1.0 : Math.min(config.resolution, 1.35);

    try {
      const cardRes = callable({
        engine: config.engine,
        snapshot: snapshotSelector,
        target: '.liquidgl-card-lens:not([data-liquid-mounted])',
        resolution: effectiveResolution,
        zIndex: 15,
        content: false,
        refraction: Math.min(0.045, config.refraction * 0.75),
        aberration: 0,
        bevelDepth: Math.min(0.03, config.bevelDepth * 0.4),
        bevelWidth: Math.min(0.07, config.bevelWidth * 0.45),
        frost: 0, // Kính quang học trong suốt 100%, không bóng mờ
        shadow: false, // Dùng CSS box-shadow thuần, không sinh thêm DOM shadow
        specular: false,
        reveal: 'none',
        tilt: false,
        draggable: false,
        interaction: 'none',
        magnify: 1,
        tint: config.tint,
      });

      const newInstances = normalizeInstances(cardRes);
      unmountedCards.forEach((el) => {
        el.setAttribute('data-liquid-mounted', '1');
        (el as HTMLElement).style.pointerEvents = 'auto';
        (el as HTMLElement).style.opacity = '1';
      });

      instancesRef.current.push(...newInstances);
      setStatus((prev) => ({
        ...prev,
        activeLenses: instancesRef.current.length,
      }));
    } catch (e) {
      console.warn('Incremental lens mount notice:', e);
    }
  }, [
    config.engine,
    config.resolution,
    config.refraction,
    config.bevelDepth,
    config.bevelWidth,
    config.tint,
  ]);

  const reinitialize = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  return { status, reinitialize, mountNewCards };
}
