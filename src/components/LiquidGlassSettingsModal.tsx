import React, { useState } from 'react';
import {
  X,
  RotateCcw,
  Check,
  Cpu,
  Layers,
  Sparkles,
  SunMedium,
  SlidersHorizontal,
  Info,
  ShieldCheck,
  PanelRightClose,
  PanelRightOpen,
  Eye,
  EyeOff,
  Palette,
} from 'lucide-react';
import type {
  LiquidGlassStudioSettings,
  StudioRendererOption,
  AppleGlassTintPreset,
  WallpaperOption,
} from '../types/liquid-studio';
import { APPLE_GLASS_TINT_PALETTE, WALLPAPER_PRESETS } from '../types/liquid-studio';
import type { LiquidGLStatus } from '../hooks/useLiquidGL';
import { LiquidGlassPreviewLens } from './LiquidGlassPreviewLens';

interface LiquidGlassSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: LiquidGlassStudioSettings;
  onChange: (newSettings: LiquidGlassStudioSettings) => void;
  onApply: (settings: LiquidGlassStudioSettings) => void;
  onReset: () => void;
  status: LiquidGLStatus;
}

type TabKey = 'all' | 'color' | 'wallpapers' | 'refraction' | 'basic' | 'fresnel' | 'glare' | 'blur-shadow';

export const LiquidGlassSettingsModal: React.FC<LiquidGlassSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onChange,
  onApply,
  onReset,
  status,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isDockMode, setIsDockMode] = useState(false);
  const [showPreview, setShowPreview] = useState(true);

  if (!isOpen) return null;

  const updateField = <K extends keyof LiquidGlassStudioSettings>(
    field: K,
    value: LiquidGlassStudioSettings[K]
  ) => {
    onChange({
      ...settings,
      [field]: value,
    });
  };

  const handleApply = () => {
    onApply(settings);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  // Trích xuất màu hex và alpha cho bộ điều khiển Tint
  const parseTint = (tint: string) => {
    let hex = '#ffffff';
    let alpha = 0;
    if (tint.startsWith('#')) {
      if (tint.length === 9) {
        hex = tint.slice(0, 7);
        alpha = Math.round((parseInt(tint.slice(7, 9), 16) / 255) * 100);
      } else if (tint.length === 7) {
        hex = tint;
        alpha = 100;
      }
    }
    return { hex, alpha };
  };

  const { hex: tintHex, alpha: tintAlpha } = parseTint(settings.tint);

  const handleTintHexChange = (newHex: string) => {
    const alphaHex = Math.round((tintAlpha / 100) * 255)
      .toString(16)
      .padStart(2, '0');
    updateField('tint', `${newHex}${alphaHex}`);
  };

  const handleTintAlphaChange = (newAlpha: number) => {
    const alphaHex = Math.round((newAlpha / 100) * 255)
      .toString(16)
      .padStart(2, '0');
    updateField('tint', `${tintHex}${alphaHex}`);
  };

  const handleSelectPreset = (preset: AppleGlassTintPreset) => {
    const currentAlpha = tintAlpha > 0 ? tintAlpha : 25; // Mặc định độ mờ 25% nếu đang là 0
    const alphaHex = Math.round((currentAlpha / 100) * 255)
      .toString(16)
      .padStart(2, '0');
    onChange({
      ...settings,
      tint: `${preset.hex}${alphaHex}`,
      tintPresetId: preset.id,
    });
  };

  return (
    <div
      data-liquid-ignore="true"
      className={
        isDockMode
          ? 'fixed top-3 right-3 bottom-3 z-50 flex pointer-events-none'
          : 'fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6 bg-slate-950/50 backdrop-blur-sm animate-fade-in'
      }
      onClick={(e) => {
        if (!isDockMode && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={
          isDockMode
            ? 'pointer-events-auto w-[430px] max-w-[96vw] h-full flex flex-col rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-white/70 dark:border-white/15 shadow-2xl backdrop-blur-2xl overflow-hidden transition-all text-slate-800 dark:text-slate-100'
            : 'pointer-events-auto w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl bg-white/95 dark:bg-slate-900/95 border border-white/70 dark:border-white/15 shadow-2xl backdrop-blur-2xl overflow-hidden transition-all text-slate-800 dark:text-slate-100'
        }
        role="dialog"
        aria-modal="true"
        aria-labelledby="lgs-settings-title"
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200/80 dark:border-white/10 shrink-0 bg-slate-50/70 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-b from-[#1E88FF] to-[#0052CC] text-white flex items-center justify-center shadow-md shadow-blue-500/25 border border-white/40 shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="lgs-settings-title" className="text-base font-extrabold tracking-tight flex items-center gap-1.5">
                  <span className="text-[#0066CC] dark:text-cyan-400">LGS</span>
                  <span className="text-slate-400 font-normal">|</span>
                  <span>Cài Đặt Kính & Đổi Màu</span>
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-cyan-300 border border-sky-200 dark:border-cyan-800/40">
                  Studio v3
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                Hợp nhất bảng điều khiển Liquid Glass Settings & Đổi màu kính Apple-Style Palette
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Nút bật/tắt khung xem trước thấu kính */}
            <button
              type="button"
              onClick={() => setShowPreview((prev) => !prev)}
              className={`p-2 rounded-xl text-xs flex items-center gap-1.5 transition ${
                showPreview
                  ? 'bg-sky-500/15 text-sky-600 dark:text-cyan-300 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10'
              }`}
              title={showPreview ? 'Ẩn mẫu thấu kính xem trước' : 'Hiện mẫu thấu kính xem trước'}
            >
              {showPreview ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden md:inline text-[11px] font-semibold">
                {showPreview ? 'Mẫu: Bật' : 'Mẫu: Tắt'}
              </span>
            </button>

            {/* Nút chuyển chế độ Dock bên phải / Giữa màn hình */}
            <button
              type="button"
              onClick={() => setIsDockMode((prev) => !prev)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors"
              title={isDockMode ? 'Chuyển về hộp thoại lớn giữa màn hình' : 'Dock cố định góc phải để xem website'}
              aria-label="Đổi chế độ hiển thị"
            >
              {isDockMode ? <PanelRightClose className="w-5 h-5 text-sky-500" /> : <PanelRightOpen className="w-5 h-5" />}
            </button>

            {/* Nút đóng */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors ml-1"
              aria-label="Đóng bảng LGS"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="px-5 py-2 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200/60 dark:border-white/10 flex flex-wrap items-center justify-between text-[11px] gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400">Renderer:</span>
            <span className="inline-flex items-center gap-1 font-semibold text-sky-700 dark:text-cyan-300 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
              <Cpu className="w-3 h-3 text-sky-500 dark:text-cyan-400" />
              {status.backend}
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-slate-500 dark:text-slate-400">Thấu kính:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {status.activeLenses} lenses
            </span>
          </div>

          <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-[11px] font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>LGS Live Preview thời gian thực</span>
          </div>
        </div>

        {/* Main Body: Split View (Cột Trái: Mẫu thấu kính chuẩn như ảnh 2 | Cột Phải: Các thanh trượt điều khiển) */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* CỘT TRÁI: KHUNG XEM TRƯỚC MẪU THẤU KÍNH (Theo đúng ảnh người dùng gửi) */}
          {showPreview && (
            <div
              className={
                isDockMode
                  ? 'p-3 border-b border-slate-200/70 dark:border-white/10 bg-slate-100/50 dark:bg-slate-900/60 shrink-0'
                  : 'w-full lg:w-[420px] p-3 sm:p-5 lg:border-r border-b lg:border-b-0 border-slate-200/70 dark:border-white/10 bg-slate-100/50 dark:bg-slate-900/60 shrink-0 overflow-y-auto'
              }
            >
              <LiquidGlassPreviewLens
                settings={settings}
                onWallpaperSelect={(wp) => updateField('wallpaperId', wp.id)}
              />
            </div>
          )}

          {/* CỘT PHẢI: CÁC NHÓM CÀI ĐẶT & SLIDERS */}
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Tab Navigation */}
            <div className="px-5 pt-3 pb-1 border-b border-slate-200/60 dark:border-white/10 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
              {[
                { id: 'all', label: 'Tất cả (All)' },
                { id: 'color', label: 'Đổi màu kính' },
                { id: 'wallpapers', label: 'Hình nền (7 Ảnh)' },
                { id: 'refraction', label: 'Refraction' },
                { id: 'basic', label: 'LGS Basic' },
                { id: 'fresnel', label: 'Fresnel' },
                { id: 'glare', label: 'Glare' },
                { id: 'blur-shadow', label: 'Blur & Shadow' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as TabKey)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-sky-500 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Scrollable Sliders */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* GROUP: ĐỔI MÀU KÍNH (APPLE-STYLE PALETTE & TINT) */}
              {(activeTab === 'all' || activeTab === 'color') && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <Palette className="w-3.5 h-3.5 text-sky-500" />
                    <span>Đổi Màu Kính (Apple-Style Palette & Custom Tint)</span>
                  </div>

                  {/* 9 Màu Kính Apple-Style Palette */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Bảng màu kính Apple-Style (Chọn nhanh)
                      </span>
                      <span className="text-[11px] font-mono text-sky-600 dark:text-cyan-400 font-bold">
                        9 Sắc Độ
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {APPLE_GLASS_TINT_PALETTE.map((preset) => {
                        const isSelected = settings.tintPresetId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectPreset(preset)}
                            className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                              isSelected
                                ? 'bg-white dark:bg-slate-800 border-sky-500 shadow-md ring-2 ring-sky-500/40'
                                : 'bg-white/60 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700'
                            }`}
                            title={`${preset.name} (${preset.hex}) — ${preset.role}`}
                          >
                            <span
                              className="w-4 h-4 rounded-md border border-white/80 shadow-sm shrink-0"
                              style={{ backgroundColor: preset.hex }}
                            />
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold truncate leading-tight text-slate-900 dark:text-white">
                                {preset.name}
                              </div>
                              <div className="text-[9px] font-mono opacity-70 leading-tight">
                                {preset.hex}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bộ điều chỉnh Tint tùy chọn */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Tùy chỉnh sắc độ (Hex & Alpha)
                      </span>
                      <span className="text-[11px] font-mono font-bold">{settings.tint}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={tintHex}
                        onChange={(e) => handleTintHexChange(e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer border border-slate-300 dark:border-slate-600 p-0.5 bg-transparent"
                        title="Chọn màu kính bất kỳ"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-500">Độ đậm Tint (Alpha)</span>
                          <span className="font-mono font-semibold">{tintAlpha}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={tintAlpha}
                          onChange={(e) => handleTintAlphaChange(Number(e.target.value))}
                          className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateField('tint', '#ffffff00');
                          updateField('tintPresetId', undefined);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-white dark:hover:bg-slate-700 transition"
                        title="Đặt lại kính trong suốt không màu (#ffffff00)"
                      >
                        Trong suốt
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* GROUP 1: BASIC SETTINGS */}
              {(activeTab === 'all' || activeTab === 'basic') && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <Cpu className="w-3.5 h-3.5 text-sky-500" />
                    <span>LGS Basic Settings</span>
                  </div>

                  {/* Renderer Segmented Buttons */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Renderer Engine
                      </span>
                      <span className="text-[11px] font-mono text-sky-600 dark:text-cyan-400 font-bold">
                        {settings.renderer}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Auto', 'WebGL', 'WebGPU'] as StudioRendererOption[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => updateField('renderer', mode)}
                          className={`py-2 px-3 rounded-xl font-bold text-xs border transition-all text-center ${
                            settings.renderer === mode
                              ? 'bg-sky-500 dark:bg-cyan-500 text-white dark:text-slate-950 border-transparent shadow'
                              : 'bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Auto tự động chọn WebGPU nếu phần cứng hỗ trợ, fallback sang WebGL2 và CSS Filter.
                    </p>
                  </div>
                </div>
              )}

              {/* GROUP: BỘ HÌNH NỀN KHÚC XẠ CHUẨN LIQUID GLASS */}
              {(activeTab === 'all' || activeTab === 'wallpapers') && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                    <span>Hình Nền Khúc Xạ (8 Wallpapers Liquid Glass)</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-2.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Chọn hình nền áp dụng toàn bộ website:
                      </span>
                      <span className="font-bold text-sky-600 dark:text-cyan-400">
                        {WALLPAPER_PRESETS.find((w) => w.id === (settings.wallpaperId || 'tahoe-light'))?.name || 'Tahoe Wave'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {WALLPAPER_PRESETS.map((wp) => {
                        const isSelected = (settings.wallpaperId || 'tahoe-light') === wp.id;
                        return (
                          <button
                            key={wp.id}
                            type="button"
                            onClick={() => updateField('wallpaperId', wp.id)}
                            className={`group relative aspect-video rounded-xl overflow-hidden border text-left transition-all ${
                              isSelected
                                ? 'ring-2 ring-sky-500 border-white shadow-lg scale-[1.02]'
                                : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 opacity-80 hover:opacity-100'
                            }`}
                          >
                            <img src={wp.thumbUrl} alt={wp.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex items-end p-1.5">
                              <span className="text-[10px] font-bold text-white leading-tight truncate">
                                {wp.name}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* GROUP 2: REFRACTION */}
              {(activeTab === 'all' || activeTab === 'refraction') && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <Layers className="w-3.5 h-3.5 text-sky-500" />
                    <span>Refraction (Khúc Xạ Vật Lý Snell&apos;s Law)</span>
                  </div>

                  {/* Thickness */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="thickness-slider" className="font-semibold text-slate-700 dark:text-slate-200">
                        Thickness (Độ dày mép kính)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.thickness}
                      </span>
                    </div>
                    <input
                      id="thickness-slider"
                      type="range"
                      min={10}
                      max={200}
                      step={1}
                      value={settings.thickness}
                      onChange={(e) => updateField('thickness', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>10</span>
                      <span>Mặc định: 50</span>
                      <span>200</span>
                    </div>
                  </div>

                  {/* Bezel Width */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="bezel-slider" className="font-semibold text-slate-700 dark:text-slate-200">
                        Bezel Width (Độ rộng vát viền bezel)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.bezelWidth || 40}px
                      </span>
                    </div>
                    <input
                      id="bezel-slider"
                      type="range"
                      min={2}
                      max={60}
                      step={1}
                      value={settings.bezelWidth || 40}
                      onChange={(e) => updateField('bezelWidth', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>2px</span>
                      <span>Mặc định: 40px</span>
                      <span>60px</span>
                    </div>
                  </div>

                  {/* Background Distance */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="distance-slider" className="font-semibold text-slate-700 dark:text-slate-200">
                        Background Distance (Khoảng cách nền)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.backgroundDistance.toFixed(3)}
                      </span>
                    </div>
                    <input
                      id="distance-slider"
                      type="range"
                      min={0}
                      max={0.2}
                      step={0.005}
                      value={settings.backgroundDistance}
                      onChange={(e) => updateField('backgroundDistance', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0.000</span>
                      <span>Mặc định: 0.050</span>
                      <span>0.200</span>
                    </div>
                  </div>

                  {/* Refraction Factor */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="factor-slider" className="font-semibold text-slate-700 dark:text-slate-200">
                        Refraction Factor (Hệ số khúc xạ)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.refractionFactor.toFixed(2)}
                      </span>
                    </div>
                    <input
                      id="factor-slider"
                      type="range"
                      min={1.0}
                      max={4.0}
                      step={0.01}
                      value={settings.refractionFactor}
                      onChange={(e) => updateField('refractionFactor', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>1.00 (Không bẻ cong)</span>
                      <span>Mặc định: 1.40</span>
                      <span>4.00 (Khúc xạ mạnh)</span>
                    </div>
                  </div>

                  {/* Dispersion Gain */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="dispersion-slider" className="font-semibold text-slate-700 dark:text-slate-200">
                        Dispersion Gain (Tán sắc lăng kính)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.dispersionGain}
                      </span>
                    </div>
                    <input
                      id="dispersion-slider"
                      type="range"
                      min={0}
                      max={50}
                      step={1}
                      value={settings.dispersionGain}
                      onChange={(e) => updateField('dispersionGain', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0 (Không tán sắc)</span>
                      <span>Mặc định: 7</span>
                      <span>50</span>
                    </div>
                  </div>
                </div>
              )}

              {/* GROUP 3: FRESNEL */}
              {(activeTab === 'all' || activeTab === 'fresnel') && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                    <span>Fresnel (Phản Xạ Viền Thấu Kính)</span>
                  </div>

                  {/* Fresnel Size */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="fresnel-size" className="font-semibold text-slate-700 dark:text-slate-200">
                        Fresnel Size (Độ rộng viền phản chiếu)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.fresnelSize}
                      </span>
                    </div>
                    <input
                      id="fresnel-size"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.fresnelSize}
                      onChange={(e) => updateField('fresnelSize', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0</span>
                      <span>Mặc định: 30</span>
                      <span>100</span>
                    </div>
                  </div>

                  {/* Fresnel Hardness */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="fresnel-hardness" className="font-semibold text-slate-700 dark:text-slate-200">
                        Fresnel Hardness (Độ gắt mép phản chiếu)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.fresnelHardness}
                      </span>
                    </div>
                    <input
                      id="fresnel-hardness"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.fresnelHardness}
                      onChange={(e) => updateField('fresnelHardness', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0 (Mềm dịu)</span>
                      <span>Mặc định: 20</span>
                      <span>100 (Sắc cạnh)</span>
                    </div>
                  </div>

                  {/* Fresnel Intensity */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="fresnel-intensity" className="font-semibold text-slate-700 dark:text-slate-200">
                        Fresnel Intensity (Cường độ ánh sáng Fresnel)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.fresnelIntensity}
                      </span>
                    </div>
                    <input
                      id="fresnel-intensity"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.fresnelIntensity}
                      onChange={(e) => updateField('fresnelIntensity', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0</span>
                      <span>Mặc định: 20</span>
                      <span>100</span>
                    </div>
                  </div>
                </div>
              )}

              {/* GROUP 4: GLARE */}
              {(activeTab === 'all' || activeTab === 'glare') && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <SunMedium className="w-3.5 h-3.5 text-sky-500" />
                    <span>Glare (Điểm Sáng & Góc Phản Quang)</span>
                  </div>

                  {/* Glare Size */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="glare-size" className="font-semibold text-slate-700 dark:text-slate-200">
                        Glare Size (Độ tỏa điểm sáng)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.glareSize}
                      </span>
                    </div>
                    <input
                      id="glare-size"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.glareSize}
                      onChange={(e) => updateField('glareSize', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0</span>
                      <span>Mặc định: 30</span>
                      <span>100</span>
                    </div>
                  </div>

                  {/* Glare Hardness */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="glare-hardness" className="font-semibold text-slate-700 dark:text-slate-200">
                        Glare Hardness (Độ cô đọng điểm sáng)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.glareHardness}
                      </span>
                    </div>
                    <input
                      id="glare-hardness"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.glareHardness}
                      onChange={(e) => updateField('glareHardness', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0</span>
                      <span>Mặc định: 20</span>
                      <span>100</span>
                    </div>
                  </div>

                  {/* Glare Intensity */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="glare-intensity" className="font-semibold text-slate-700 dark:text-slate-200">
                        Glare Intensity (Độ sáng điểm quang)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.glareIntensity}
                      </span>
                    </div>
                    <input
                      id="glare-intensity"
                      type="range"
                      min={0}
                      max={120}
                      step={1}
                      value={settings.glareIntensity}
                      onChange={(e) => updateField('glareIntensity', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0</span>
                      <span>Mặc định: 90</span>
                      <span>120</span>
                    </div>
                  </div>

                  {/* Glare Convergence */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="glare-convergence" className="font-semibold text-slate-700 dark:text-slate-200">
                        Glare Convergence (Độ hội tụ tia sáng)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.glareConvergence}
                      </span>
                    </div>
                    <input
                      id="glare-convergence"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.glareConvergence}
                      onChange={(e) => updateField('glareConvergence', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0</span>
                      <span>Mặc định: 50</span>
                      <span>100</span>
                    </div>
                  </div>

                  {/* Glare Opposite Side */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="glare-opposite" className="font-semibold text-slate-700 dark:text-slate-200">
                        Glare Opposite Side (Phản xạ đối diện)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.glareOppositeSide}
                      </span>
                    </div>
                    <input
                      id="glare-opposite"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.glareOppositeSide}
                      onChange={(e) => updateField('glareOppositeSide', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0</span>
                      <span>Mặc định: 80</span>
                      <span>100</span>
                    </div>
                  </div>

                  {/* Glare Angle */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="glare-angle" className="font-semibold text-slate-700 dark:text-slate-200">
                        Glare Angle (Góc chiếu sáng)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.glareAngle}°
                      </span>
                    </div>
                    <input
                      id="glare-angle"
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={settings.glareAngle}
                      onChange={(e) => updateField('glareAngle', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>-180°</span>
                      <span>Mặc định: -45°</span>
                      <span>180°</span>
                    </div>
                  </div>
                </div>
              )}

              {/* GROUP 5: BLUR & SHADOW */}
              {(activeTab === 'all' || activeTab === 'blur-shadow') && (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <Info className="w-3.5 h-3.5 text-sky-500" />
                    <span>Blur & Shadow (Mờ & Đổ Bóng Thấu Kính)</span>
                  </div>

                  {/* Blur Radius */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="blur-radius" className="font-semibold text-slate-700 dark:text-slate-200">
                        Blur Radius (Bán kính làm mờ nền)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.blurRadius} px
                      </span>
                    </div>
                    <input
                      id="blur-radius"
                      type="range"
                      min={1}
                      max={200}
                      step={1}
                      value={settings.blurRadius}
                      onChange={(e) => updateField('blurRadius', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>1 px</span>
                      <span>Mặc định: 1 px</span>
                      <span>200 px</span>
                    </div>
                  </div>

                  {/* Blur Edge Toggle */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-700 dark:text-slate-200">
                        Blur Edge (Làm mờ chuyển tiếp mép)
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tạo chuyển tiếp mềm mại giữa thấu kính và nền wallpaper
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.blurEdge}
                        onChange={(e) => updateField('blurEdge', e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sky-500 dark:peer-checked:bg-cyan-500"></div>
                    </label>
                  </div>

                  {/* Shadow Expand */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="shadow-expand" className="font-semibold text-slate-700 dark:text-slate-200">
                        Shadow Expand (Độ lan tỏa bóng)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.shadowExpand}
                      </span>
                    </div>
                    <input
                      id="shadow-expand"
                      type="range"
                      min={2}
                      max={100}
                      step={1}
                      value={settings.shadowExpand}
                      onChange={(e) => updateField('shadowExpand', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>2</span>
                      <span>Mặc định: 25</span>
                      <span>100</span>
                    </div>
                  </div>

                  {/* Shadow Intensity */}
                  <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/10 space-y-1.5">
                    <div className="flex justify-between">
                      <label htmlFor="shadow-intensity" className="font-semibold text-slate-700 dark:text-slate-200">
                        Shadow Intensity (Độ đậm bóng đổ)
                      </label>
                      <span className="font-mono font-bold text-sky-600 dark:text-cyan-400">
                        {settings.shadowIntensity}
                      </span>
                    </div>
                    <input
                      id="shadow-intensity"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={settings.shadowIntensity}
                      onChange={(e) => updateField('shadowIntensity', Number(e.target.value))}
                      className="w-full accent-sky-500 dark:accent-cyan-400 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>0 (Không bóng)</span>
                      <span>Mặc định: 15</span>
                      <span>100</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-slate-800/60 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-700/60 dark:hover:bg-slate-700 transition"
            title="Khôi phục toàn bộ thông số LGS về mặc định Studio"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Defaults</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleApply}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 shadow-md shadow-sky-500/25 transition active:scale-95"
            >
              {saveSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>Đã lưu!</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Apply & Lưu LGS</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/10 transition"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
