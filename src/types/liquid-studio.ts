/**
 * Liquid Glass Studio Settings Types & Defaults
 * Based on the official Liquid Glass Studio layout and parameters
 */

export type StudioRendererOption = 'Auto' | 'WebGL' | 'WebGPU';

export interface AppleGlassTintPreset {
  id: string;
  name: string;
  viName: string;
  role: string;
  hex: string;
  rgb: string;
  darkRgb: string;
  isDarkSurface?: boolean;
}

export const APPLE_GLASS_TINT_PALETTE: AppleGlassTintPreset[] = [
  {
    id: 'light-gray',
    name: 'Light Gray',
    viName: 'Trắng Xám Pha Lê',
    role: 'Dividers & Cards',
    hex: '#E5E5EA',
    rgb: '229, 229, 234',
    darkRgb: '38, 42, 54',
  },
  {
    id: 'mid-gray',
    name: 'Mid Gray',
    viName: 'Xám Khói Trung Tính',
    role: 'Subtle Frosted Glass',
    hex: '#8E8E93',
    rgb: '142, 142, 147',
    darkRgb: '72, 72, 78',
  },
  {
    id: 'dark-gray-2',
    name: 'Dark Gray 2',
    viName: 'Xám Đậm Tinh Tế',
    role: 'Secondary / Subtle UI',
    hex: '#3A3A3C',
    rgb: '58, 58, 60',
    darkRgb: '44, 44, 48',
    isDarkSurface: true,
  },
  {
    id: 'dark-gray',
    name: 'Dark Gray',
    viName: 'Đen Không Gian',
    role: 'Dark Gray Alternative',
    hex: '#1C1C1E',
    rgb: '28, 28, 30',
    darkRgb: '20, 20, 24',
    isDarkSurface: true,
  },
  {
    id: 'apple-blue',
    name: 'Apple Blue',
    viName: 'Xanh Dương Apple',
    role: 'Primary / Links / Buttons',
    hex: '#007AFF',
    rgb: '0, 122, 255',
    darkRgb: '0, 102, 220',
  },
  {
    id: 'apple-green',
    name: 'Apple Green',
    viName: 'Xanh Lá Ngọc Lục',
    role: 'Success / Confirmations',
    hex: '#34C759',
    rgb: '52, 199, 89',
    darkRgb: '36, 168, 72',
  },
  {
    id: 'apple-orange',
    name: 'Apple Orange',
    viName: 'Cam Hổ Phách',
    role: 'Warnings / Warm Glass',
    hex: '#FF9500',
    rgb: '255, 149, 0',
    darkRgb: '215, 118, 0',
  },
  {
    id: 'apple-red',
    name: 'Apple Red',
    viName: 'Đỏ San Hô',
    role: 'Errors / Rose Glass',
    hex: '#FF3B30',
    rgb: '255, 59, 48',
    darkRgb: '215, 42, 34',
  },
  {
    id: 'apple-yellow',
    name: 'Apple Yellow',
    viName: 'Vàng Ánh Kim',
    role: 'Caution / Notifications',
    hex: '#FFCC00',
    rgb: '255, 204, 0',
    darkRgb: '205, 160, 0',
  },
];

export interface WallpaperOption {
  id: string;
  name: string;
  url: string;
  thumbUrl: string;
  category: 'apple-tahoe' | 'scenic' | 'interior' | 'abstract' | 'special';
}

export const WALLPAPER_PRESETS: WallpaperOption[] = [
  {
    id: 'tahoe-light',
    name: 'Tahoe Wave Sáng',
    url: '/images/bg-tahoe-light.webp',
    thumbUrl: '/images/bg-tahoe-light.webp',
    category: 'apple-tahoe',
  },
  {
    id: 'vietnam-flag',
    name: 'Cờ Đỏ Sao Vàng',
    url: '/images/backgrounds/vietnam-flag.jpg',
    thumbUrl: '/images/backgrounds/thumbs/vietnam-flag.jpg',
    category: 'special',
  },
  {
    id: 'tahoe-dark',
    name: 'Tahoe Wave Tối',
    url: '/images/bg-tahoe-dark.webp',
    thumbUrl: '/images/bg-tahoe-dark.webp',
    category: 'apple-tahoe',
  },
  {
    id: 'default-room',
    name: 'Phòng khách iOS 26',
    url: '/images/backgrounds/default.avif',
    thumbUrl: '/images/backgrounds/thumbs/default.jpg',
    category: 'interior',
  },
  {
    id: 'mountain-sunset',
    name: 'Hoàng hôn đỉnh núi',
    url: '/images/backgrounds/image1.jpg',
    thumbUrl: '/images/backgrounds/thumbs/image1.jpg',
    category: 'scenic',
  },
  {
    id: 'neon-art',
    name: 'Nghệ thuật Neon đa sắc',
    url: '/images/backgrounds/image2.jpg',
    thumbUrl: '/images/backgrounds/thumbs/image2.jpg',
    category: 'abstract',
  },
  {
    id: 'minimal-arch',
    name: 'Kiến trúc tối giản',
    url: '/images/backgrounds/image3.jpg',
    thumbUrl: '/images/backgrounds/thumbs/image3.jpg',
    category: 'interior',
  },
  {
    id: 'tropical-garden',
    name: 'Vườn nhiệt đới',
    url: '/images/backgrounds/image4.jpg',
    thumbUrl: '/images/backgrounds/thumbs/image4.jpg',
    category: 'scenic',
  },
];

export interface LiquidGlassStudioSettings {
  // 1. Basic Settings
  renderer: StudioRendererOption;
  tint: string; // Hex color with alpha, e.g. '#ffffff00'
  tintPresetId?: string; // ID của preset Apple Glass nếu được chọn
  wallpaperId?: string; // ID hình nền đang chọn
  shapePreset?: 'card' | 'pill' | 'button' | 'circle'; // Hình khối thấu kính mẫu

  // 2. Refraction
  thickness: number;          // Default: 50 (min: 10, max: 200, step: 1)
  bezelWidth: number;         // Default: 40 (min: 2, max: 60, step: 1)
  refractionFactor: number;   // Default: 1.50 (IOR) (min: 1.00, max: 3.00, step: 0.05)
  backgroundDistance: number; // Default: 0.05 (min: 0, max: 0.2, step: 0.005)
  dispersionGain: number;     // Default: 7 (min: 0, max: 50, step: 1)

  // 3. Fresnel & Specular
  fresnelSize: number;        // Default: 30 (min: 0, max: 100, step: 1)
  fresnelHardness: number;    // Default: 20 (min: 0, max: 100, step: 1)
  fresnelIntensity: number;   // Default: 20 (min: 0, max: 100, step: 1)
  specularOpacity: number;    // Default: 0.55 (min: 0, max: 1, step: 0.05)

  // 4. Glare
  glareSize: number;          // Default: 30 (min: 0, max: 100, step: 1)
  glareHardness: number;      // Default: 20 (min: 0, max: 100, step: 1)
  glareIntensity: number;     // Default: 90 (min: 0, max: 120, step: 1)
  glareConvergence: number;   // Default: 50 (min: 0, max: 100, step: 1)
  glareOppositeSide: number;  // Default: 80 (min: 0, max: 100, step: 1)
  glareAngle: number;         // Default: -45 (min: -180, max: 180, step: 1)

  // 5. Blur & Shadow
  blurRadius: number;         // Default: 1 (min: 0, max: 12, step: 0.5)
  blurEdge: boolean;          // Default: true (Bật)
  shadowExpand: number;       // Default: 25 (min: 2, max: 100, step: 1)
  shadowIntensity: number;    // Default: 15 (min: 0, max: 100, step: 1)
  innerShadowBlur: number;    // Default: 20 (min: 0, max: 40, step: 1)
  innerShadowSpread: number;  // Default: -5 (min: -15, max: 10, step: 1)
}

/**
 * Giá trị mặc định chính xác theo yêu cầu và bảng tham chiếu Liquid Glass Studio:
 * - Renderer: Auto
 * - Thickness: 20
 * - Background Distance: 0.05
 * - Refraction Factor: 1.40
 * - Dispersion Gain: 7
 * - Fresnel Size: 30
 * - Fresnel Hardness: 20
 * - Fresnel Intensity: 20
 * - Glare Size: 30
 * - Glare Hardness: 20
 * - Glare Intensity: 90
 * - Glare Convergence: 50
 * - Glare Opposite Side: 80
 * - Glare Angle: -45°
 * - Blur Radius: 1
 * - Blur Edge: Bật (true)
 * - Tint: '#ffffff00'
 * - Shadow Expand: 25
 * - Shadow Intensity: 15
 */
export const DEFAULT_STUDIO_SETTINGS: LiquidGlassStudioSettings = {
  renderer: 'Auto',
  thickness: 55,
  bezelWidth: 42,
  backgroundDistance: 0.065,
  refractionFactor: 2.25, // Khúc xạ ánh sáng quang học cao (High Index Crystal Refraction)
  dispersionGain: 12,
  fresnelSize: 32,
  fresnelHardness: 24,
  fresnelIntensity: 26,
  specularOpacity: 0.65,
  glareSize: 32,
  glareHardness: 22,
  glareIntensity: 95,
  glareConvergence: 50,
  glareOppositeSide: 80,
  glareAngle: -45,
  blurRadius: 1,
  blurEdge: true,
  tint: '#ffffff00',
  tintPresetId: 'light-gray',
  wallpaperId: 'tahoe-light',
  shapePreset: 'card',
  shadowExpand: 25,
  shadowIntensity: 15,
  innerShadowBlur: 20,
  innerShadowSpread: -5,
};

export const STORAGE_KEY_LIQUID_STUDIO = 'kh_liquid_glass_studio_settings';

/**
 * Tải cấu hình từ localStorage, khôi phục mặc định nếu dữ liệu chưa tồn tại hoặc bị lỗi
 */
export function loadStudioSettings(): LiquidGlassStudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_STUDIO_SETTINGS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LIQUID_STUDIO);
    if (!raw) return { ...DEFAULT_STUDIO_SETTINGS };
    const parsed = JSON.parse(raw);
    const validWp = WALLPAPER_PRESETS.some((w) => w.id === parsed.wallpaperId);
    return {
      ...DEFAULT_STUDIO_SETTINGS,
      ...parsed,
      refractionFactor: (parsed.refractionFactor && parsed.refractionFactor >= 2.0) ? parsed.refractionFactor : 2.25,
      wallpaperId: parsed.wallpaperId === 'vietnam-flag' ? 'tahoe-light' : (validWp ? parsed.wallpaperId : 'tahoe-light'),
    };
  } catch {
    return { ...DEFAULT_STUDIO_SETTINGS };
  }
}

/**
 * Lưu cấu hình vào localStorage
 */
export function saveStudioSettings(settings: LiquidGlassStudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_LIQUID_STUDIO, JSON.stringify(settings));
  } catch {
    // Storage quota or access restriction ignored safely
  }
}
