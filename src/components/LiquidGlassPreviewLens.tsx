import React, { useState, useEffect, useRef, useId, useMemo } from 'react';
import type { LiquidGlassStudioSettings, WallpaperOption } from '../types/liquid-studio';
import { WALLPAPER_PRESETS } from '../types/liquid-studio';
import { Sparkles, Move, RotateCcw, Eye, Layers } from 'lucide-react';

interface LiquidGlassPreviewLensProps {
  settings: LiquidGlassStudioSettings;
  className?: string;
  onWallpaperSelect?: (wallpaper: WallpaperOption) => void;
}

type ShapePreset = 'card' | 'pill' | 'button' | 'circle';

const SHAPE_CONFIGS: Record<ShapePreset, { w: number; h: number; r: number; label: string }> = {
  card: { w: 260, h: 165, r: 42, label: 'Thẻ Card' },
  pill: { w: 240, h: 72, r: 36, label: 'Thanh Pill' },
  button: { w: 140, h: 50, r: 25, label: 'Nút Bấm' },
  circle: { w: 160, h: 160, r: 80, label: 'Hình Tròn' },
};

// Hàm chiều cao mặt cong Squircle vật lý (Convex Squircle) từ iOS 26 Liquid Glass
function surfaceHeight(t: number): number {
  const s = 1.0 - t;
  return Math.pow(Math.max(0, 1.0 - s * s * s * s), 0.25);
}

// Tính toán đồ thị khúc xạ định luật Snell thực tế (Snell's Law Refraction Profile)
function calculateRefractionProfile(
  glassThickness: number,
  bezelWidth: number,
  ior: number,
  samples: number = 128
): Float64Array {
  const eta = 1 / Math.max(1.01, ior);
  function refract(nx: number, ny: number): [number, number] | null {
    const dot = ny;
    const k = 1 - eta * eta * (1 - dot * dot);
    if (k < 0) return null;
    const sq = Math.sqrt(k);
    return [-(eta * dot + sq) * nx, eta - (eta * dot + sq) * ny];
  }
  const profile = new Float64Array(samples);
  for (let i = 0; i < samples; i++) {
    const x = i / samples;
    const y = surfaceHeight(x);
    const dx = x < 1 ? 0.0001 : -0.0001;
    const y2 = surfaceHeight(x + dx);
    const deriv = (y2 - y) / dx;
    const mag = Math.sqrt(deriv * deriv + 1);
    const ref = refract(-deriv / mag, -1 / mag);
    if (!ref) {
      profile[i] = 0;
      continue;
    }
    profile[i] = ref[0] * ((y * bezelWidth + glassThickness) / (ref[1] || 0.001));
  }
  return profile;
}

// Tạo Displacement Map dạng Canvas DataURL cho bộ lọc SVG feDisplacementMap
function generateDisplacementMap(
  w: number,
  h: number,
  radius: number,
  bezelWidth: number,
  profile: Float64Array,
  maxDisp: number
): string {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = Math.max(2, w);
  c.height = Math.max(2, h);
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(c.width, c.height);
  const d = img.data;

  // Khởi tạo mức dịch chuyển trung tính (RGB: 128, 128, 0, 255)
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 128;
    d[i + 1] = 128;
    d[i + 2] = 0;
    d[i + 3] = 255;
  }

  const r = radius;
  const rSq = r * r;
  const r1Sq = (r + 1) ** 2;
  const rBSq = Math.max(r - bezelWidth, 0) ** 2;
  const wB = w - r * 2;
  const hB = h - r * 2;
  const S = profile.length;

  for (let y1 = 0; y1 < h; y1++) {
    for (let x1 = 0; x1 < w; x1++) {
      const x = x1 < r ? x1 - r : x1 >= w - r ? x1 - r - wB : 0;
      const y = y1 < r ? y1 - r : y1 >= h - r ? y1 - r - hB : 0;
      const dSq = x * x + y * y;
      if (dSq > r1Sq || dSq < rBSq) continue;
      const dist = Math.sqrt(dSq);
      const fromSide = r - dist;
      const op = dSq < rSq ? 1 : 1 - (dist - Math.sqrt(rSq)) / (Math.sqrt(r1Sq) - Math.sqrt(rSq) || 1);
      if (op <= 0 || dist === 0) continue;
      const cos = x / dist;
      const sin = y / dist;
      const bi = Math.min(((fromSide / Math.max(1, bezelWidth)) * S) | 0, S - 1);
      const disp = profile[bi] || 0;
      const dX = (-cos * disp) / maxDisp;
      const dY = (-sin * disp) / maxDisp;
      const idx = (y1 * w + x1) * 4;
      d[idx] = (128 + dX * 127 * op + 0.5) | 0;
      d[idx + 1] = (128 + dY * 127 * op + 0.5) | 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

// Tạo Specular Map phản quang vát mép (Bevel Highlight)
function generateSpecularMap(
  w: number,
  h: number,
  radius: number,
  bezelWidth: number,
  angleRad: number
): string {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = Math.max(2, w);
  c.height = Math.max(2, h);
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(c.width, c.height);
  const d = img.data;
  d.fill(0);

  const r = radius;
  const rSq = r * r;
  const r1Sq = (r + 1) ** 2;
  const rBSq = Math.max(r - bezelWidth, 0) ** 2;
  const wB = w - r * 2;
  const hB = h - r * 2;
  const sv = [Math.cos(angleRad), Math.sin(angleRad)];

  for (let y1 = 0; y1 < h; y1++) {
    for (let x1 = 0; x1 < w; x1++) {
      const x = x1 < r ? x1 - r : x1 >= w - r ? x1 - r - wB : 0;
      const y = y1 < r ? y1 - r : y1 >= h - r ? y1 - r - hB : 0;
      const dSq = x * x + y * y;
      if (dSq > r1Sq || dSq < rBSq) continue;
      const dist = Math.sqrt(dSq);
      const fromSide = r - dist;
      const op = dSq < rSq ? 1 : 1 - (dist - Math.sqrt(rSq)) / (Math.sqrt(r1Sq) - Math.sqrt(rSq) || 1);
      if (op <= 0 || dist === 0) continue;
      const cos = x / dist;
      const sin = -y / dist;
      const dot = Math.abs(cos * sv[0] + sin * sv[1]);
      const edge = Math.sqrt(Math.max(0, 1 - (1 - fromSide) ** 2));
      const coeff = dot * edge;
      const col = (255 * coeff) | 0;
      const alpha = (col * coeff * op) | 0;
      const idx = (y1 * w + x1) * 4;
      d[idx] = col;
      d[idx + 1] = col;
      d[idx + 2] = col;
      d[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

export const LiquidGlassPreviewLens: React.FC<LiquidGlassPreviewLensProps> = ({
  settings,
  className = '',
  onWallpaperSelect,
}) => {
  const filterId = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement>(null);

  // Hình nền hiện tại
  const [selectedWallpaperId, setSelectedWallpaperId] = useState<string>(
    settings.wallpaperId || 'tahoe-light'
  );

  // Đồng bộ khi cài đặt từ modal thay đổi
  useEffect(() => {
    if (settings.wallpaperId && settings.wallpaperId !== selectedWallpaperId) {
      setSelectedWallpaperId(settings.wallpaperId);
    }
  }, [settings.wallpaperId]);

  // Hình khối preset đang chọn
  const [shape, setShape] = useState<ShapePreset>(settings.shapePreset || 'card');
  const currentShape = SHAPE_CONFIGS[shape];

  useEffect(() => {
    if (settings.shapePreset && settings.shapePreset !== shape) {
      setShape(settings.shapePreset);
    }
  }, [settings.shapePreset]);

  // Tọa độ kéo thả thấu kính (Tự do kéo trên khung nền)
  const [lensPos, setLensPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ startX: number; startY: number; initX: number; initY: number }>({
    startX: 0,
    startY: 0,
    initX: 0,
    initY: 0,
  });


  // Maps DataURL và Scale bộ lọc SVG
  const [dispMapUrl, setDispMapUrl] = useState<string>('');
  const [specMapUrl, setSpecMapUrl] = useState<string>('');
  const [dispScale, setDispScale] = useState<number>(18);

  const activeWallpaper = useMemo(() => {
    return (
      WALLPAPER_PRESETS.find((w) => w.id === selectedWallpaperId) || WALLPAPER_PRESETS[0]
    );
  }, [selectedWallpaperId]);

  // Tái tạo bản đồ khúc xạ vật lý khi các thông số hoặc hình khối thay đổi
  useEffect(() => {
    const w = currentShape.w;
    const h = currentShape.h;
    const r = currentShape.r;

    const thick = Math.max(10, settings.thickness || 50);
    const bezel = Math.max(2, Math.min(settings.bezelWidth || 40, r - 2, Math.min(w, h) / 2 - 2));
    const ior = Math.max(1.05, settings.refractionFactor || 1.5);
    const angleRad = ((settings.glareAngle || -45) * Math.PI) / 180;

    const profile = calculateRefractionProfile(thick, bezel, ior, 128);
    const maxDisp = Math.max(...Array.from(profile).map(Math.abs)) || 1;
    const dispUrl = generateDisplacementMap(w, h, r, bezel, profile, maxDisp);
    const specUrl = generateSpecularMap(w, h, r, bezel * 2, angleRad);

    setDispMapUrl(dispUrl);
    setSpecMapUrl(specUrl);
    setDispScale(Math.round(maxDisp * 0.9));
  }, [
    currentShape.w,
    currentShape.h,
    currentShape.r,
    settings.thickness,
    settings.bezelWidth,
    settings.refractionFactor,
    settings.glareAngle,
  ]);

  // Xử lý kéo thả thấu kính
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initX: lensPos.x,
      initY: lensPos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !containerRef.current) return;
    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;
    const newX = dragStartRef.current.initX + dx;
    const newY = dragStartRef.current.initY + dy;

    // Giới hạn trong khung container
    const container = containerRef.current.getBoundingClientRect();
    const maxX = (container.width - currentShape.w) / 2;
    const maxY = (container.height - currentShape.h) / 2;

    setLensPos({
      x: Math.max(-maxX, Math.min(maxX, newX)),
      y: Math.max(-maxY, Math.min(maxY, newY)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const handleResetPosition = () => {
    setLensPos({ x: 0, y: 0 });
  };

  const handleSelectBg = (wp: WallpaperOption) => {
    setSelectedWallpaperId(wp.id);
    if (onWallpaperSelect) {
      onWallpaperSelect(wp);
    }
  };

  // Tính toán màu kính và đổ bóng
  const blurVal = Math.max(0.2, (settings.blurRadius || 1) * 0.4);
  const specOpacity = Math.max(0, Math.min(1, settings.specularOpacity ?? 0.55));
  const innerShadowBlur = settings.innerShadowBlur ?? 20;
  const innerShadowSpread = settings.innerShadowSpread ?? -5;

  return (
    <div className={`flex flex-col rounded-3xl bg-slate-900/95 border border-slate-700/80 overflow-hidden shadow-2xl text-white ${className}`}>
      {/* 1. Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 gap-2 text-xs">
        <div className="flex items-center gap-2 font-bold text-sky-400">
          <Sparkles className="w-4 h-4 text-cyan-300" />
          <span>iOS 26 Liquid Glass Physics Studio</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-sky-500/20 text-cyan-300 border border-sky-400/30">
            Snell&apos;s Law Refraction
          </span>
        </div>

        {/* Nút đặt lại vị trí giữa */}
        <button
          type="button"
          onClick={handleResetPosition}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition"
          title="Nhấp đúp vào thấu kính hoặc bấm nút này để đưa về chính giữa"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Đưa về giữa</span>
        </button>
      </div>

      {/* 2. Shape Presets Row (Card, Pill, Button, Circle) */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-950/50 border-b border-slate-800/80 gap-2 overflow-x-auto no-scrollbar">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
          <Layers className="w-3 h-3 text-sky-400" />
          <span>Hình khối:</span>
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {(Object.keys(SHAPE_CONFIGS) as ShapePreset[]).map((sp) => {
            const isSel = shape === sp;
            return (
              <button
                key={sp}
                type="button"
                onClick={() => {
                  setShape(sp);
                  setLensPos({ x: 0, y: 0 });
                }}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                  isSel
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md'
                    : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700'
                }`}
              >
                {SHAPE_CONFIGS[sp].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. SVG Filter Defs: Khúc xạ quang học thực từ Displacement Map */}
      <svg className="sr-only" aria-hidden="true" width="0" height="0">
        <defs>
          <filter id={`lgs-physics-${filterId}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={blurVal} result="blurred" />
            {dispMapUrl && (
              <feImage
                href={dispMapUrl}
                x="0"
                y="0"
                width={currentShape.w}
                height={currentShape.h}
                result="disp_map"
              />
            )}
            <feDisplacementMap
              in="blurred"
              in2="disp_map"
              scale={dispScale}
              xChannelSelector="R"
              yChannelSelector="G"
              result="displaced"
            />
            <feColorMatrix in="displaced" type="saturate" values="1.8" result="displaced_sat" />
            {specMapUrl && (
              <feImage
                href={specMapUrl}
                x="0"
                y="0"
                width={currentShape.w}
                height={currentShape.h}
                result="spec_layer"
              />
            )}
            <feComposite in="displaced_sat" in2="spec_layer" operator="in" result="spec_masked" />
            <feComponentTransfer in="spec_layer" result="spec_faded">
              <feFuncA type="linear" slope={specOpacity} />
            </feComponentTransfer>
            <feBlend in="spec_masked" in2="displaced" mode="normal" result="with_sat" />
            <feBlend in="spec_faded" in2="with_sat" mode="normal" />
          </filter>
        </defs>
      </svg>

      {/* 4. Sân khấu tương tác thời gian thực (Viewport) */}
      <div
        ref={containerRef}
        className="relative w-full h-[320px] sm:h-[360px] flex items-center justify-center overflow-hidden select-none bg-slate-950"
        style={{
          backgroundImage: `url(${activeWallpaper.url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Lớp nền lượn sóng phản xạ chân thực */}
        <div className="absolute inset-0 bg-black/10 pointer-events-none" />

                {/* Khối Thấu Kính Thật (Draggable Liquid Glass Pane) */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDoubleClick={handleResetPosition}
          className={`group absolute cursor-grab active:cursor-grabbing transition-shadow duration-150 flex items-center justify-center ${
            isDragging ? 'scale-[1.02]' : ''
          }`}
          style={{
            width: `${currentShape.w}px`,
            height: `${currentShape.h}px`,
            borderRadius: `${currentShape.r}px`,
            transform: `translate(${lensPos.x}px, ${lensPos.y}px)`,
            isolation: 'isolate',
            boxShadow: `
              0 ${Math.max(4, Math.round((settings.shadowExpand || 25) * 0.5))}px ${Math.max(8, Math.round((settings.shadowExpand || 25) * 1.4))}px rgba(0, 0, 0, ${(((settings.shadowIntensity || 15) / 100) * 0.75).toFixed(2)}),
              0 2px 8px rgba(0, 0, 0, 0.2),
              inset 0 0 ${Math.max(4, Math.round((settings.fresnelSize || 30) * 0.7))}px ${innerShadowSpread}px rgba(255, 255, 255, ${(((settings.fresnelIntensity || 20) / 100) * 0.7).toFixed(2)}),
              inset 0 1px ${Math.max(1, Math.round((settings.thickness || 50) / 25))}px 0 rgba(255, 255, 255, ${Math.min(1, ((settings.fresnelHardness || 20) / 100) * 1.5).toFixed(2)})
            `,
            backgroundColor: settings.tint && settings.tint !== '#ffffff00' ? settings.tint : 'rgba(255, 255, 255, 0.08)',
            touchAction: 'none',
          }}
          title="Kéo rê chuột để di chuyển thấu kính. Nhấp đúp chuột để đưa về giữa."
        >
          {/* Lớp biến dạng quang học qua backdrop-filter tương thích 100% mọi trình duyệt */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              borderRadius: 'inherit',
              backdropFilter: `blur(${Math.max(2, (settings.blurRadius || 1) * 1.3)}px) saturate(${1.5 + (settings.dispersionGain || 7) * 0.04})`,
              WebkitBackdropFilter: `blur(${Math.max(2, (settings.blurRadius || 1) * 1.3)}px) saturate(${1.5 + (settings.dispersionGain || 7) * 0.04})`,
            }}
          />

          {/* Lớp Specular Map phản quang vát mép Bevel Highlight xoay theo góc glareAngle */}
          {specMapUrl && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                borderRadius: 'inherit',
                backgroundImage: `url(${specMapUrl})`,
                backgroundSize: '100% 100%',
                opacity: Math.max(0.15, (settings.specularOpacity ?? 0.55) * ((settings.glareIntensity || 90) / 80)),
                mixBlendMode: 'screen',
              }}
            />
          )}

          {/* Lớp viền phản quang vát cạnh Fresnel tinh xảo */}
          <div
            className="absolute inset-0 pointer-events-none border border-white/60 dark:border-white/35"
            style={{
              borderRadius: 'inherit',
              borderWidth: `${Math.max(1, Math.round((settings.bezelWidth || 40) / 25))}px`,
              opacity: Math.min(1, ((settings.fresnelHardness || 20) / 100) * 1.5 + 0.2),
            }}
          />

          {/* Huy hiệu nội dung thông số trên mặt kính */}
          <div className="relative z-10 flex flex-col items-center justify-center p-3 text-center pointer-events-none">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/40 text-[10px] font-bold text-white shadow-sm mb-1">
              <Move className="w-3 h-3 text-cyan-300" />
              <span>Kéo rê tự do</span>
            </div>
            <div className="text-xs font-black tracking-tight text-white drop-shadow-md">
              {currentShape.w} × {currentShape.h} px
            </div>
            <div className="text-[10px] font-mono text-cyan-200 drop-shadow">
              IOR {Number(settings.refractionFactor || 1.5).toFixed(2)} • Bezel {settings.bezelWidth || 40}px
            </div>
          </div>
        </div>

        {/* Chú thích hướng dẫn tương tác góc dưới */}
        <div className="absolute bottom-2.5 left-3 px-2 py-1 rounded-lg bg-slate-950/70 backdrop-blur-md border border-slate-700/60 text-[10px] text-slate-300 pointer-events-none flex items-center gap-1.5">
          <Eye className="w-3 h-3 text-sky-400" />
          <span>Kéo thấu kính để xem khúc xạ từng vùng ảnh</span>
        </div>
      </div>

      {/* 5. Bộ Chọn 8 Hình Nền iOS 26 Liquid Glass */}
      <div className="p-3 bg-slate-950/90 border-t border-slate-800">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 mb-2">
          <span>Chọn hình nền khúc xạ (8 Wallpaper Presets):</span>
          <span className="text-cyan-300 font-bold">{activeWallpaper.name}</span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {WALLPAPER_PRESETS.map((wp) => {
            const isSelected = wp.id === selectedWallpaperId;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => handleSelectBg(wp)}
                className={`group relative aspect-video rounded-xl overflow-hidden border transition-all ${
                  isSelected
                    ? 'ring-2 ring-sky-400 scale-[1.04] border-white shadow-md'
                    : 'border-slate-700/70 hover:border-slate-500 opacity-75 hover:opacity-100'
                }`}
                title={wp.name}
              >
                <img src={wp.thumbUrl} alt={wp.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-1">
                  <span className="text-[8px] font-bold text-white truncate leading-tight">
                    {wp.name.split('(')[0]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
