import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  useLiquidGL,
  type LiquidGLRuntimeConfig,
  type LiquidGLBackendType,
  type LiquidGLStatus,
} from './hooks/useLiquidGL';
import type { LiquidGLEngine, LiquidGLInteraction } from 'liquid-gl';
import {
  Search,
  Sun,
  Moon,
  Heart,
  Menu,
  X,
  ExternalLink,
  RefreshCw,
  Sparkles,
  BookOpen,
  Cpu,
  Code2,
  Presentation,
  FileCheck2,
  Wrench,
  Globe,
  Library,
  GraduationCap,
  Zap,
  Terminal,
  Folder,
  Compass,
  Database,
  Layers,
  Atom,
  Calculator,
  Award,
  Bookmark,
  FileText,
  Pin,
  Clock,
  Grid,
  List as ListIcon,
  ArrowUp,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ChevronRight,
  Command,
  Tag,
  HelpCircle,
  Sliders,
  Palette,
  Eye,
  Copy,
  ChevronDown,
  Share2,
  LifeBuoy,
  MessageCircle,
  Bell,
  BellRing,
  Calendar,
} from 'lucide-react';
import { LiquidGlassSettingsModal } from './components/LiquidGlassSettingsModal';
import { PdfViewerModal } from './components/PdfViewerModal';
import {
  resolveDocumentUrl,
  getPublicShareUrl,
  isPdfDocument,
  copyToClipboard,
} from './services/dataService';
import {
  type LiquidGlassStudioSettings,
  DEFAULT_STUDIO_SETTINGS,
  loadStudioSettings,
  saveStudioSettings,
  WALLPAPER_PRESETS,
} from './types/liquid-studio';
import { BRAND_ICONS } from './data/brandIcons';

// ============================================================================
// 1. KIỂU DỮ LIỆU TYPESCRIPT (TYPES & INTERFACES)
// ============================================================================

export interface CategoryItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  order: number;
}

export interface DocumentItem {
  id: string;
  title: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  icon: string;
  featured: boolean;
  isNew?: boolean;
  active?: boolean;
  status?: 'active' | 'inactive';
  order: number;
  addedAt?: string;
  format?: 'pdf' | 'web' | 'doc' | string;
  fileSize?: string;
  pages?: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  category: string;
  visitedAt: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}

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

export type { LiquidGLEngine, LiquidGLInteraction, LiquidGLStatus, LiquidGLBackendType };

export interface GlassPhysicsConfig {
  // Các thông số chính thức của naughtyduk/liquidGL v3.0.0:
  engine: LiquidGLEngine;               // 'auto' | 'webgpu' | 'webgl2' | 'webgl'
  resolution: number;                   // 1.0 -> 2.5 (mặc định 1.75)
  refraction: number;                   // 0.01 -> 0.03 (mặc định 0.018)
  bevelDepth: number;                   // 0.05 -> 0.10 (mặc định 0.075)
  bevelWidth: number;                   // 0.12 -> 0.22 (mặc định 0.16)
  frost: number;                        // 0 -> 2 (mặc định 0.4)
  aberration: number;                   // 0 -> 0.15 (mặc định 0.015)
  specular: boolean;                    // true
  shadow: boolean;                      // true
  tilt: boolean;                        // false / true
  tiltFactor: number;                   // 0 -> 12 (mặc định 4)
  interaction: LiquidGLInteraction;     // 'none' | 'fluid'
  interactionStrength: number;          // 0.45
  interactionRadius: number;            // 0.35
  interactionViscosity: number;         // 0.65
  // Các thông số đồng bộ với hệ thống CSS Optical Fallback & Apple-Style Palette:
  cornerRadius: number;                 // px (16 -> 44)
  blurRadius: number;                   // px (2 -> 28)
  refractionHeight: number;             // px (6 -> 36)
  refractionAmount: number;             // % (10 -> 100)
  chromaticAberration: number;          // 0 -> 1
  surfaceOpacity: number;               // 0.12 -> 0.76
  glassTintId?: string;                 // ID màu kính Apple-Style Palette
}

export type SortOption = 'order' | 'featured' | 'title-asc' | 'title-desc' | 'newest';
export type ViewMode = 'grid' | 'list';
export type ActiveTab = 'library' | 'favorites' | 'recent' | 'updates' | 'not-found';

export interface UpdateItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;      // ví dụ: "22:42 — 01/11/2026"
  date: string;           // "01/11/2026"
  time: string;           // "22:42"
  type: 'feature' | 'tool' | 'document' | 'system';
  badge: string;          // "Tính năng mới", "Công cụ mới", "Đề thi & Ôn tập"
  badgeColor?: 'blue' | 'emerald' | 'purple' | 'amber';
  icon?: string;
  link?: string;
  linkText?: string;
  secondaryLink?: string;
  secondaryLinkText?: string;
  highlights?: string[];
  isNew?: boolean;
}

const DEFAULT_UPDATES: UpdateItem[] = [
  {
    id: 'update-ky-thuat-an-toan-1-azota',
    title: 'Bổ sung bộ đề thi Azota: "KỸ THUẬT AN TOÀN 1 AZOTA"',
    description: 'Cập nhật ngân hàng đề thi và câu hỏi ôn tập trắc nghiệm môn Kỹ thuật an toàn 1 EPU trực tuyến trên nền tảng Azota: kiến thức an toàn điện, bảo hộ lao động, quy chuẩn an toàn và thi thử bấm giờ có chấm điểm tự động.',
    timestamp: '11:16 — 01/12/2026',
    date: '01/12/2026',
    time: '11:16',
    type: 'document',
    badge: 'Đề thi Azota mới',
    badgeColor: 'amber',
    icon: 'azota',
    link: 'https://azota.vn/de-thi/hlxlzu',
    linkText: 'Làm đề Kỹ Thuật An Toàn 1 trên Azota',
    highlights: [
      "Bổ sung đề thi 'KỸ THUẬT AN TOÀN 1 AZOTA' trên nền tảng khảo thí Azota.",
      "Ôn luyện ngân hàng câu hỏi trắc nghiệm kỹ thuật an toàn 1, an toàn lao động & bảo hộ chuẩn EPU.",
      "Thi thử trực tuyến với hệ thống bấm giờ và chấm điểm tự động tức thì.",
      "Nâng tổng số bộ đề trong danh mục 'Azota' lên 8 bộ đề thi phục vụ sinh viên EPU."
    ],
    isNew: true
  },
  {
    id: 'update-5-de-azota-moi',
    title: 'Bổ sung 5 bộ đề ôn thi Azota mới: CNXHKH, ĐTCN, UDCNTT, Pháp luật & Tiếng Anh 1',
    description: 'Cập nhật đồng loạt 5 bộ đề thi trắc nghiệm trực tuyến chất lượng cao trên nền tảng Azota dành riêng cho sinh viên EPU: Chủ nghĩa xã hội, Điện tử công nghiệp, Ứng dụng CNTT, Pháp luật đại cương và Tiếng Anh 1.',
    timestamp: '20:45 — 20/11/2026',
    date: '20/11/2026',
    time: '20:45',
    type: 'document',
    badge: '5 Đề thi Azota mới',
    badgeColor: 'amber',
    icon: 'azota',
    link: 'https://azota.vn/de-thi/jxxfks',
    linkText: 'Chủ nghĩa xã hội Azota',
    secondaryLink: 'https://azota.vn/de-thi/on9bmr',
    secondaryLinkText: 'Điện tử công nghiệp Azota',
    highlights: [
      "CHỦ NGHĨA XÃ HỘI AZOTA: Ngân hàng câu hỏi trắc nghiệm CNXHKH trọn bộ.",
      "ĐIỆN TỬ CÔNG NGHIỆP EPU AZOTA: Đề thi và câu hỏi ôn tập chuyên ngành Điện tử công nghiệp.",
      "ỨNG DỤNG CÔNG NGHỆ THÔNG TIN EPU AZOTA: Đề thi và bài tập trắc nghiệm tin học đại cương.",
      "PHÁP LUẬT ĐẠI CƯƠNG EPU AZOTA: Ngân hàng trắc nghiệm ôn thi kết thúc học phần.",
      "TIẾNG ANH 1 AZOTA: Bộ đề ôn tập ngữ pháp, từ vựng và đọc hiểu tiếng Anh chuẩn EPU.",
      "Nâng tổng số bộ đề trong danh mục 'Azota' lên 7 bộ đề thi phong phú và đa dạng."
    ],
    isNew: true
  },
  {
    id: 'update-azota-vat-ly-triet',
    title: 'Bổ sung bộ đề thi Azota: "AZOTA VẬT LÝ FULL" & "TRIẾT EPU FULL AZOTA"',
    description: 'Cập nhật 2 bộ đề thi trắc nghiệm trực tuyến chất lượng cao trên nền tảng Azota dành riêng cho sinh viên EPU: AZOTA VẬT LÝ FULL (ngân hàng câu hỏi Vật lý đại cương) và TRIẾT EPU FULL AZOTA (ngân hàng câu hỏi Triết học Mác - Lênin).',
    timestamp: '23:30 — 19/11/2026',
    date: '19/11/2026',
    time: '23:30',
    type: 'document',
    badge: 'Đề thi Azota',
    badgeColor: 'amber',
    icon: 'azota',
    link: 'https://azota.vn/de-thi/szag93',
    linkText: 'Làm đề Vật Lý trên Azota',
    secondaryLink: 'https://azota.vn/de-thi/nn4etf',
    secondaryLinkText: 'Làm đề Triết EPU trên Azota',
    highlights: [
      "Bổ sung đề thi 'AZOTA VẬT LÝ FULL' (ngân hàng câu hỏi Vật lý đại cương EPU) trên nền tảng Azota.",
      "Bổ sung đề thi 'TRIẾT EPU FULL AZOTA' (ngân hàng câu hỏi Triết học Mác - Lênin EPU) trên nền tảng Azota.",
      "Kích hoạt danh mục 'Azota' trên website với các bộ đề thi thử trực tuyến tương tác cao.",
      "Làm bài thi thử, bấm giờ làm bài và nhận kết quả chấm điểm chi tiết tức thì."
    ],
    isNew: true
  },
  {
    id: 'update-mh-driver',
    title: 'Bổ sung công cụ "MH DRIVER — Tải File Google Drive Không Giới Hạn"',
    description: 'Bổ sung tiện ích MH DRIVER vào danh mục "Công cụ học tập" (mục số 21 trong thư viện). Công cụ hỗ trợ sinh viên EPU tải file Google Drive bị lỗi giới hạn lượt tải trong ngày siêu nhanh, tốc độ tối đa băng thông, hoàn toàn miễn phí và không cần đăng nhập.',
    timestamp: '03:50 — 10/11/2026',
    date: '10/11/2026',
    time: '03:50',
    type: 'tool',
    badge: 'Tiện ích mới',
    badgeColor: 'emerald',
    icon: 'hard-drive',
    link: 'https://driver-trangchutl.pages.dev/',
    linkText: 'Trải nghiệm MH DRIVER',
    highlights: [
      "Tích hợp tiện ích MH DRIVER vào danh mục 'Công cụ học tập' (cong-cu).",
      "Vượt lỗi 'Đã vượt quá giới hạn tải xuống đối với tệp này' của Google Drive trong ngày.",
      "Tải file dung lượng lớn, giáo trình, tài liệu ôn thi với tốc độ đường truyền tối đa.",
      "Hoàn toàn miễn phí, không yêu cầu đăng nhập tài khoản cá nhân hay cài đặt phần mềm."
    ],
    isNew: true
  },
  {
    id: 'update-ho-tro-chia-se',
    title: 'Thêm mục chính "Hỗ trợ và Chia sẻ" trên thanh Tab Bar',
    description: 'Tích hợp mục điều hướng "Hỗ trợ và Chia sẻ" trên thanh Tab Bar với menu kính lỏng Liquid Glass trôi xuống độc lập, cung cấp 2 biểu mẫu trực tuyến Google Forms: "Hỗ trợ" (gửi yêu cầu trợ giúp, phản hồi lỗi học liệu) và "Chia sẻ" (đóng góp tài liệu, đề thi & đề cương hữu ích cho sinh viên EPU).',
    timestamp: '22:42 — 01/11/2026',
    date: '01/11/2026',
    time: '22:42',
    type: 'feature',
    badge: 'Tính năng mới',
    badgeColor: 'blue',
    icon: 'life-buoy',
    link: 'https://docs.google.com/forms/d/e/1FAIpQLSdcWoDpw6jqc_y0xtUTyw3ql2yr-O8fn74F9uPpNTahciNZxw/viewform?usp=dialog',
    linkText: 'Mở biểu mẫu Hỗ trợ EPU',
    secondaryLink: 'https://docs.google.com/forms/d/e/1FAIpQLScYUtABENhAx_bXJ7dyRjOy0me4gN6890BPGrMukeOmAW-RzQ/viewform?usp=publish-editor',
    secondaryLinkText: 'Mở biểu mẫu Chia sẻ EPU',
    highlights: [
      "Thêm nút menu 'Hỗ trợ và Chia sẻ' kèm hiệu ứng trôi xuống chuẩn Apple Liquid Glass.",
      "Mục phụ 1: 'Hỗ trợ' — Tiếp nhận thắc mắc, phản hồi và giải đáp học tập.",
      "Mục phụ 2: 'Chia sẻ' — Tiếp nhận đề cương, đề thi mới đóng góp từ sinh viên EPU.",
      'Hỗ trợ hoàn hảo cả trên Desktop lẫn Menu trên điện thoại di động (Responsive).'
    ],
    isNew: true
  },
  {
    id: 'update-mo-phong-mach-dien',
    title: 'Bổ sung công cụ "Mô phỏng mạch điện toàn diện — MH Circuit Simulator EPU"',
    description: 'Bổ sung nền tảng mô phỏng mạch điện tương tác thời gian thực vào danh mục "Công cụ học tập" (mục số 12 trong thư viện). Công cụ hỗ trợ 13 nhóm linh kiện điện tử chuyên sâu, đo trực quan điện áp & dòng điện HUD V&I, và máy hiện sóng Oscilloscope.',
    timestamp: '20:54 — 30/10/2026',
    date: '30/10/2026',
    time: '20:54',
    type: 'tool',
    badge: 'Công cụ mới',
    badgeColor: 'emerald',
    icon: 'circuit-board',
    link: 'https://linhkienmach1.mh39.workers.dev/',
    linkText: 'Trải nghiệm mô phỏng mạch điện',
    highlights: [
      "Thêm vào danh mục 'Công cụ học tập' (cong-cu) với icon bảng mạch circuit-board.",
      'Hỗ trợ 13 nhóm linh kiện: nguồn AC/DC, điện trở RLC, diode, transistor, op-amp, IC 555, cổng logic.',
      'Hiển thị thông số điện áp (V) và dòng điện (I) trực tiếp trên dây dẫn trong thời gian thực.',
      'Tích hợp máy hiện sóng Oscilloscope, hỗ trợ lưu và tải file sơ đồ mạch JSON.'
    ],
    isNew: true
  },
  {
    id: 'update-tu-tuong-ho-chi-minh',
    title: 'Bổ sung học phần "Tư tưởng Hồ Chí Minh EPU" & "Lịch sử Đảng EPU"',
    description: 'Cập nhật 2 nền tảng ôn tập và khảo thí trắc nghiệm lý luận chính trị dành riêng cho sinh viên EPU: tổng hợp kiến thức lý thuyết các chương, ngân hàng câu hỏi đề cương và thi thử trực tuyến.',
    timestamp: '13:17 — 29/10/2026',
    date: '29/10/2026',
    time: '13:17',
    type: 'document',
    badge: 'Đề thi & Ôn tập',
    badgeColor: 'purple',
    icon: 'book-open',
    link: 'https://tutuonghochiminh1.mh39.workers.dev/',
    linkText: 'Mở môn Tư tưởng Hồ Chí Minh',
    highlights: [
      'Tích hợp web app Tư tưởng Hồ Chí Minh EPU (thứ tự 10) trong danh mục Đề thi & Bài tập.',
      'Cập nhật môn Lịch sử Đảng EPU (thứ tự 11) với tính năng lọc trạng thái linh hoạt.'
    ],
    isNew: false
  }
];

// ============================================================================
// 2. CẤU HÌNH GIAO DIỆN KÍNH APPLE-STYLE PALETTE (KHÔNG HARDCODE DỮ LIỆU TÀI LIỆU)
// Toàn bộ dữ liệu danh mục và tài liệu được đọc độc quyền từ:
// - /data/categories.json (public/data/categories.json)
// - /data/documents.json (public/data/documents.json)
// ============================================================================

// Bảng màu kính trong suốt chuẩn Apple-Style Palette
const APPLE_GLASS_TINT_PALETTE: AppleGlassTintPreset[] = [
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

const DEFAULT_GLASS_PHYSICS: GlassPhysicsConfig = {
  engine: 'auto',
  resolution: 1.75,
  refraction: 0.038,
  bevelDepth: 0.055,
  bevelWidth: 0.11,
  frost: 0.25,
  aberration: 0.012,
  specular: true,
  shadow: true,
  tilt: false,
  tiltFactor: 3,
  interaction: 'none',
  interactionStrength: 0.35,
  interactionRadius: 0.3,
  interactionViscosity: 0.65,
  cornerRadius: 24,
  blurRadius: 14,
  refractionHeight: 18,
  refractionAmount: 65,
  chromaticAberration: 0.22,
  surfaceOpacity: 0.16,
  glassTintId: 'light-gray',
};

// Hình nền gốc trích xuất trực tiếp từ AndroidLiquidGlass (wallpaper_light.webp)
const LIQUID_WALLPAPER_URL = "data:image/webp;base64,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";

// ============================================================================
// 3. CÁC HÀM XỬ LÝ DỮ LIỆU, KIỂM TRA BẢO MẬT URL & TÌM KIẾM TIẾNG VIỆT KHÔNG DẤU
// ============================================================================

function isSafeHttpUrl(rawUrl: unknown): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  const trimmed = rawUrl.trim();
  // Chấp nhận các đường dẫn tương đối an toàn trong dự án (ví dụ: /documents/toan-cao-cap-1.pdf)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function extractHostname(rawUrl: string): string {
  if (!rawUrl) return 'nguồn-học-tập';
  const trimmed = rawUrl.trim();
  const lower = trimmed.toLowerCase();
  if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) {
    return 'Slide Bài giảng PPT';
  }
  if (trimmed.startsWith('/documents/') || lower.endsWith('.pdf')) {
    return 'Tài liệu PDF EPU';
  }
  if (trimmed.startsWith('/')) {
    return typeof window !== 'undefined' ? window.location.hostname : 'trangchutl.pages.dev';
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return 'nguồn-học-tập';
  }
}

function normalizeVietnamese(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function sanitizeCategories(raw: unknown): { valid: CategoryItem[]; warnings: string[] } {
  if (!Array.isArray(raw)) {
    throw new Error('Cấu trúc file public/data/categories.json không hợp lệ (bắt buộc phải là một mảng JSON "[...]").');
  }

  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const valid: CategoryItem[] = [];

  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      warnings.push(`Danh mục #${idx + 1} không phải là object JSON hợp lệ.`);
      return;
    }
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim() : '';
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';

    if (!id || !name) {
      warnings.push(`Danh mục #${idx + 1} thiếu trường bắt buộc "id" hoặc "name".`);
      return;
    }
    if (seenIds.has(id)) {
      warnings.push(`Danh mục có ID trùng lặp "${id}" tại vị trí #${idx + 1} đã được bỏ qua.`);
      return;
    }
    seenIds.add(id);

    valid.push({
      id,
      name,
      description: typeof obj.description === 'string' ? obj.description.trim() : '',
      icon: typeof obj.icon === 'string' && obj.icon.trim() ? obj.icon.trim() : 'folder',
      color: typeof obj.color === 'string' && obj.color.trim() ? obj.color.trim() : 'blue',
      order: typeof obj.order === 'number' && Number.isFinite(obj.order) ? obj.order : idx + 1,
    });
  });

  valid.sort((a, b) => a.order - b.order);
  return { valid, warnings };
}

function sanitizeDocuments(raw: unknown): { valid: DocumentItem[]; warnings: string[] } {
  if (!Array.isArray(raw)) {
    throw new Error('Cấu trúc file public/data/documents.json không hợp lệ (bắt buộc phải là một mảng JSON "[...]").');
  }

  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const valid: DocumentItem[] = [];

  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      warnings.push(`Tài liệu #${idx + 1} không phải là object JSON hợp lệ.`);
      return;
    }
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim() : '';
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';

    if (!id || !title || !url) {
      warnings.push(`Tài liệu #${idx + 1} thiếu trường bắt buộc ("id", "title" hoặc "url").`);
      return;
    }
    if (seenIds.has(id)) {
      warnings.push(`Tài liệu có ID trùng lặp "${id}" tại vị trí #${idx + 1} đã được bỏ qua.`);
      return;
    }
    if (!isSafeHttpUrl(url)) {
      warnings.push(`Tài liệu "${title}" (${id}) có URL không hợp lệ hoặc giao thức bị chặn ("${url}").`);
      return;
    }

    seenIds.add(id);

    const tags = Array.isArray(obj.tags)
      ? obj.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim())
      : [];

    let isActive = true;
    if (obj.active === false || obj.isActive === false) {
      isActive = false;
    } else if (typeof obj.active === 'string') {
      const s = obj.active.trim().toLowerCase();
      if (s === 'false' || s === 'inactive' || s === 'khong' || s === 'không' || s === 'không hoạt động' || s === 'khong hoat dong' || s === 'off' || s === 'tắt' || s === 'tat') {
        isActive = false;
      }
    } else if (typeof obj.status === 'string') {
      const s = obj.status.trim().toLowerCase();
      if (s === 'inactive' || s === 'khong' || s === 'không' || s === 'không hoạt động' || s === 'khong hoat dong' || s === 'off' || s === 'disabled') {
        isActive = false;
      }
    }

    const format =
      typeof obj.format === 'string'
        ? (obj.format.trim().toLowerCase() as string)
        : url.toLowerCase().split('?')[0].endsWith('.pdf')
        ? 'pdf'
        : undefined;

    const fileSize = typeof obj.fileSize === 'string' ? obj.fileSize.trim() : undefined;
    const pages = typeof obj.pages === 'number' && Number.isFinite(obj.pages) ? obj.pages : undefined;

    valid.push({
      id,
      title,
      description:
        typeof obj.description === 'string' && obj.description.trim()
          ? obj.description.trim()
          : 'Chưa có mô tả chi tiết cho tài liệu này.',
      url,
      category: typeof obj.category === 'string' && obj.category.trim() ? obj.category.trim() : 'chua-phan-loai',
      tags,
      icon: typeof obj.icon === 'string' && obj.icon.trim() ? obj.icon.trim() : (format === 'pdf' ? 'file-text' : 'book-open'),
      featured: typeof obj.featured === 'boolean' ? obj.featured : false,
      isNew: typeof obj.isNew === 'boolean' ? obj.isNew : false,
      active: isActive,
      order: typeof obj.order === 'number' && Number.isFinite(obj.order) ? obj.order : idx + 1,
      addedAt: typeof obj.addedAt === 'string' ? obj.addedAt.trim() : undefined,
      format,
      fileSize,
      pages,
    });
  });

  if (raw.length > 0 && valid.length === 0) {
    throw new Error('Tất cả tài liệu trong public/data/documents.json đều không hợp lệ (thiếu id, title hoặc url hợp lệ).');
  }

  return { valid, warnings };
}

/**
 * Tải và parse một file JSON bằng fetch, bắt lỗi mạng, lỗi HTTP và lỗi cú pháp JSON rõ ràng.
 */
async function fetchAndParseJsonFile(url: string, label: string, bustCache: boolean): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      cache: bustCache ? 'no-cache' : 'default',
      headers: {
        Accept: 'application/json',
      },
    });
  } catch {
    throw new Error(`Không thể kết nối mạng để tải file ${label}. Vui lòng kiểm tra máy chủ hoặc kết nối.`);
  }

  if (!response.ok) {
    throw new Error(`Không thể tải file ${label} (Lỗi HTTP ${response.status} ${response.statusText || ''}).`.trim());
  }

  const rawText = await response.text();
  if (!rawText.trim()) {
    throw new Error(`File ${label} đang trống (0 byte).`);
  }

  try {
    return JSON.parse(rawText);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Sai cú pháp JSON';
    throw new Error(`File ${label} bị lỗi cú pháp JSON (${detail}). Vui lòng kiểm tra dấu phẩy và dấu ngoặc kép.`);
  }
}

// ============================================================================
// 4. COMPONENT ÁNH XẠ ICON ĐỘNG (FALLBACK AN TOÀN KHI TÊN ICON KHÔNG TỒN TẠI)
// ============================================================================

const ICON_COMPONENTS: Record<string, React.FC<{ className?: string }>> = {
  'book-open': BookOpen,
  cpu: Cpu,
  'code-2': Code2,
  presentation: Presentation,
  'file-check-2': FileCheck2,
  wrench: Wrench,
  globe: Globe,
  library: Library,
  'graduation-cap': GraduationCap,
  sparkles: Sparkles,
  zap: Zap,
  terminal: Terminal,
  folder: Folder,
  compass: Compass,
  database: Database,
  layers: Layers,
  atom: Atom,
  calculator: Calculator,
  award: Award,
  bookmark: Bookmark,
  'file-text': FileText,
};

const DynamicIcon: React.FC<{ name?: string; className?: string }> = ({ name, className = 'w-5 h-5' }) => {
  const key = (name || '').toLowerCase().trim();

  // 1. Kiểm tra Brand Icon từ Simple Icons (Hỗ trợ chính xác logo các website & công cụ)
  const brand = BRAND_ICONS[key];
  if (brand) {
    return (
      <svg
        role="img"
        viewBox="0 0 24 24"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label={brand.title}
      >
        <path d={brand.path} />
      </svg>
    );
  }

  // 2. Lucide Icon thông dụng
  const IconComp = ICON_COMPONENTS[key] || BookOpen;
  return <IconComp className={className} />;
};

// ============================================================================
// 5. BẢNG MÀU TINTED LIQUID GLASS THEO TỪNG DANH MỤC (CHUẨN ANDROID LIQUID GLASS)
// ============================================================================

const CATEGORY_COLOR_STYLES: Record<
  string,
  {
    badge: string;
    iconBox: string;
    tintClass: string;
  }
> = {
  blue: {
    badge: 'bg-[#0088FF]/15 text-[#004085] dark:text-[#7CC4FF] border-[#0088FF]/35',
    iconBox: 'from-[#0088FF]/30 to-[#00C6FF]/20 text-[#0066CC] dark:text-white border-white/20',
    tintClass: 'alg-btn-blue',
  },
  purple: {
    badge: 'bg-purple-500/15 text-purple-950 dark:text-purple-200 border-purple-400/35',
    iconBox: 'from-purple-500/30 to-fuchsia-500/20 text-purple-800 dark:text-white border-white/20',
    tintClass: 'alg-btn-blue',
  },
  cyan: {
    badge: 'bg-cyan-500/15 text-cyan-950 dark:text-cyan-200 border-cyan-400/30',
    iconBox: 'from-cyan-500/30 to-sky-500/20 text-cyan-900 dark:text-white border-white/20',
    tintClass: 'alg-btn-blue',
  },
  indigo: {
    badge: 'bg-indigo-500/15 text-indigo-950 dark:text-indigo-200 border-indigo-400/30',
    iconBox: 'from-indigo-500/30 to-blue-500/20 text-indigo-900 dark:text-white border-white/20',
    tintClass: 'alg-btn-blue',
  },
  emerald: {
    badge: 'bg-[#34C759]/15 text-emerald-950 dark:text-emerald-200 border-[#34C759]/30',
    iconBox: 'from-[#34C759]/30 to-teal-500/20 text-emerald-900 dark:text-white border-white/20',
    tintClass: 'alg-btn-green',
  },
  amber: {
    badge: 'bg-[#FF8D28]/15 text-amber-950 dark:text-amber-200 border-[#FF8D28]/35',
    iconBox: 'from-[#FF8D28]/35 to-amber-500/20 text-amber-950 dark:text-white border-white/20',
    tintClass: 'alg-btn-orange',
  },
  rose: {
    badge: 'bg-rose-500/15 text-rose-950 dark:text-rose-200 border-rose-400/30',
    iconBox: 'from-rose-500/30 to-pink-500/20 text-rose-900 dark:text-white border-white/20',
    tintClass: 'alg-btn-orange',
  },
  sky: {
    badge: 'bg-sky-500/15 text-sky-950 dark:text-sky-200 border-sky-400/30',
    iconBox: 'from-sky-500/30 to-cyan-500/20 text-sky-900 dark:text-white border-white/20',
    tintClass: 'alg-btn-blue',
  },
  violet: {
    badge: 'bg-violet-500/15 text-violet-950 dark:text-violet-200 border-violet-400/30',
    iconBox: 'from-violet-500/30 to-purple-500/20 text-violet-900 dark:text-white border-white/20',
    tintClass: 'alg-btn-blue',
  },
};

function getColorStyle(color?: string) {
  return CATEGORY_COLOR_STYLES[color || 'blue'] || CATEGORY_COLOR_STYLES.blue;
}

// ============================================================================
// 6. HOOK LƯU TRỮ LOCALSTORAGE AN TOÀN
// ============================================================================

function useSafeLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Bỏ qua nếu môi trường sandbox hạn chế ghi localStorage
    }
  }, [key, state]);

  return [state, setState];
}

// ============================================================================
// 7. COMPONENT CHÍNH: APP (KNOWLEDGE HUB — ANDROID LIQUID GLASS EDITION)
// ============================================================================

export default function App() {
  // --- Trạng thái dữ liệu nguồn đọc độc quyền từ public/data/*.json ---
  const [rawCategories, setRawCategories] = useState<CategoryItem[]>([]);
  const [rawDocuments, setRawDocuments] = useState<DocumentItem[]>([]);
  const [dataWarnings, setDataWarnings] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [currentTime, setCurrentTime] = useState<string>(() =>
    new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(
        new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // --- Trạng thái cá nhân hóa lưu trong LocalStorage (Mặc định Light Theme để nổi bật nền Liquid Glass xanh ngọc như mẫu) ---
  const [isDark, setIsDark] = useSafeLocalStorage<boolean>('kh_alg_theme_dark', false);
  const [favoriteIds, setFavoriteIds] = useSafeLocalStorage<string[]>('kh_favorites', [
    'mit-opencourseware',
    'tai-lieu-dai-cuong-toan-ly',
  ]);
  const [viewMode, setViewMode] = useSafeLocalStorage<ViewMode>('kh_view_mode', 'grid');
  const [historyList, setHistoryList] = useSafeLocalStorage<HistoryEntry[]>('kh_visit_history', []);

  // --- Cấu hình hiệu ứng kính thực tế (Glass Playground giống hệt AndroidLiquidGlass) ---
  const [glassConfig, setGlassConfig] = useSafeLocalStorage<GlassPhysicsConfig>(
    'kh_alg_physics_config_v2',
    DEFAULT_GLASS_PHYSICS
  );
  const [playgroundOpen, setPlaygroundOpen] = useState<boolean>(false);
  const [colorPickerOpen, setColorPickerOpen] = useState<boolean>(false);

  // --- Bảng cài đặt Liquid Glass Settings chuyên nghiệp (Dựa trên Liquid Glass Studio) ---
  const [studioSettings, setStudioSettings] = useState<LiquidGlassStudioSettings>(loadStudioSettings);
  const [studioModalOpen, setStudioModalOpen] = useState<boolean>(false);

  // --- Trạng thái tìm kiếm, bộ lọc & điều hướng ---
  const [activeTab, setActiveTab] = useState<ActiveTab>('library');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  // Hoạt ảnh Liquid Glass Search Morph: bắt đầu bằng hình tròn kính lỏng giữa màn hình khi vào web hoặc F5
  const [isSearchExpanded, setIsSearchExpanded] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('order');
  const [onlyFeatured, setOnlyFeatured] = useState<boolean>(false);
  const [onlyNew, setOnlyNew] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [previewPdfDoc, setPreviewPdfDoc] = useState<DocumentItem | null>(null);
  const [supportDropdownOpen, setSupportDropdownOpen] = useState<boolean>(false);
  const [dropdownCoords, setDropdownCoords] = useState<{ top: number; left: number } | null>(null);
  const [mobileSupportOpen, setMobileSupportOpen] = useState<boolean>(false);
  const [updatesList, setUpdatesList] = useState<UpdateItem[]>(DEFAULT_UPDATES);
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState<boolean>(false);
  const [notificationCoords, setNotificationCoords] = useState<{ top: number; left: number } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const modalSearchInputRef = useRef<HTMLInputElement>(null);
  const catalogSectionRef = useRef<HTMLDivElement>(null);
  const supportDropdownRef = useRef<HTMLDivElement>(null);
  const supportButtonRef = useRef<HTMLButtonElement>(null);
  const notificationDropdownRef = useRef<HTMLDivElement>(null);
  const notificationButtonRef = useRef<HTMLButtonElement>(null);

  // --- Hàm hiển thị Toast thông báo ---
  const addToast = useCallback((message: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // --- Hàm tải dữ liệu minh bạch từ public/data/categories.json và public/data/documents.json ---
  const loadLibraryData = useCallback(
    async (isManualRefresh = false) => {
      setIsLoading(true);
      setLoadError(null);

      try {
        const versionQuery = isManualRefresh ? `?v=${Date.now()}` : '';
        const [catJson, docJson, updateJson] = await Promise.all([
          fetchAndParseJsonFile(`/data/categories.json${versionQuery}`, 'public/data/categories.json', isManualRefresh),
          fetchAndParseJsonFile(`/data/documents.json${versionQuery}`, 'public/data/documents.json', isManualRefresh),
          fetchAndParseJsonFile(`/data/updates.json${versionQuery}`, 'public/data/updates.json', isManualRefresh).catch(() => DEFAULT_UPDATES),
        ]);

        const catSanitized = sanitizeCategories(catJson);
        const docSanitized = sanitizeDocuments(docJson);

        if (Array.isArray(updateJson) && updateJson.length > 0) {
          setUpdatesList(updateJson);
        }

        const timestamp = new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        setRawCategories(catSanitized.valid);
        setRawDocuments(docSanitized.valid);
        setDataWarnings([...catSanitized.warnings, ...docSanitized.warnings]);
        setLastUpdated(timestamp);
        setLoadError(null);

        if (isManualRefresh) {
          addToast('Đã tải lại dữ liệu từ public/data/*.json thành công!', 'success');
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : 'Đã xảy ra lỗi không xác định khi tải dữ liệu từ public/data/*.json.';
        setLoadError(errorMessage);
        if (isManualRefresh) {
          addToast(`Tải lại dữ liệu thất bại: ${errorMessage}`, 'warning');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    loadLibraryData(false);
  }, [loadLibraryData]);

  // --- Hiệu ứng cuộn trang & Phím tắt Ctrl+K / Cmd+K ---
  useEffect(() => {
    let scrollTimeout: number | undefined;
    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 20);
      setShowBackToTop(y > 400);

      document.body.classList.add('is-scrolling');
      if (scrollTimeout) window.clearTimeout(scrollTimeout);
      scrollTimeout = window.setTimeout(() => {
        document.body.classList.remove('is-scrolling');
      }, 150);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimeout) window.clearTimeout(scrollTimeout);
      document.body.classList.remove('is-scrolling');
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (commandPaletteOpen) setCommandPaletteOpen(false);
        if (playgroundOpen) setPlaygroundOpen(false);
        if (studioModalOpen) setStudioModalOpen(false);
        if (colorPickerOpen) setColorPickerOpen(false);
        if (supportDropdownOpen) setSupportDropdownOpen(false);
        if (notificationDropdownOpen) setNotificationDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, playgroundOpen, studioModalOpen, colorPickerOpen, supportDropdownOpen, notificationDropdownOpen]);

  // Hàm mở/đóng dropdown Hỗ trợ và Chia sẻ với vị trí tọa độ động chuẩn xác
  const toggleSupportDropdown = useCallback(() => {
    if (!supportDropdownOpen) {
      if (supportButtonRef.current) {
        const rect = supportButtonRef.current.getBoundingClientRect();
        setDropdownCoords({
          top: Math.round(rect.bottom + 8),
          left: Math.round(rect.left + rect.width / 2),
        });
      }
      setNotificationDropdownOpen(false);
      setSupportDropdownOpen(true);
    } else {
      setSupportDropdownOpen(false);
    }
  }, [supportDropdownOpen]);

  // Hàm mở/đóng dropdown Cập nhật thông tin & Thông báo hệ thống
  const toggleNotificationDropdown = useCallback(() => {
    if (!notificationDropdownOpen) {
      if (notificationButtonRef.current) {
        const rect = notificationButtonRef.current.getBoundingClientRect();
        setNotificationCoords({
          top: Math.round(rect.bottom + 8),
          left: Math.min(window.innerWidth - 180, Math.max(180, Math.round(rect.left + rect.width / 2))),
        });
      }
      setSupportDropdownOpen(false);
      setNotificationDropdownOpen(true);
    } else {
      setNotificationDropdownOpen(false);
    }
  }, [notificationDropdownOpen]);

  // Tự động định vị lại hoặc đóng dropdown Hỗ trợ và Chia sẻ khi cuộn trang hoặc đổi kích thước màn hình
  useEffect(() => {
    if (!supportDropdownOpen) return;
    const updatePosition = () => {
      if (supportButtonRef.current) {
        const rect = supportButtonRef.current.getBoundingClientRect();
        setDropdownCoords({
          top: Math.round(rect.bottom + 8),
          left: Math.round(rect.left + rect.width / 2),
        });
      }
    };
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, { passive: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [supportDropdownOpen]);

  // Tự động định vị lại hoặc đóng dropdown Thông báo khi cuộn trang hoặc đổi kích thước màn hình
  useEffect(() => {
    if (!notificationDropdownOpen) return;
    const updatePosition = () => {
      if (notificationButtonRef.current) {
        const rect = notificationButtonRef.current.getBoundingClientRect();
        setNotificationCoords({
          top: Math.round(rect.bottom + 8),
          left: Math.min(window.innerWidth - 180, Math.max(180, Math.round(rect.left + rect.width / 2))),
        });
      }
    };
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, { passive: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [notificationDropdownOpen]);

  // Đóng dropdown Hỗ trợ và Chia sẻ khi click chuột ra ngoài
  useEffect(() => {
    if (!supportDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        supportDropdownRef.current &&
        !supportDropdownRef.current.contains(target) &&
        supportButtonRef.current &&
        !supportButtonRef.current.contains(target)
      ) {
        setSupportDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [supportDropdownOpen]);

  // Đóng dropdown Thông báo khi click chuột ra ngoài
  useEffect(() => {
    if (!notificationDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        notificationDropdownRef.current &&
        !notificationDropdownRef.current.contains(target) &&
        notificationButtonRef.current &&
        !notificationButtonRef.current.contains(target)
      ) {
        setNotificationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notificationDropdownOpen]);

  useEffect(() => {
    if (commandPaletteOpen) {
      setTimeout(() => modalSearchInputRef.current?.focus(), 60);
    }
  }, [commandPaletteOpen]);

  // Hoạt ảnh biến hình thanh tìm kiếm Liquid Glass (hình tròn -> thanh dài) khi vào web hoặc bấm F5
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSearchExpanded(true);
    }, 420);
    return () => clearTimeout(timer);
  }, []);

  const triggerSearchMorph = useCallback(() => {
    setIsSearchExpanded(false);
    setTimeout(() => {
      setIsSearchExpanded(true);
    }, 420);
  }, []);

  // --- Danh sách tài liệu đọc trực tiếp từ public/data/documents.json ---
  const allDocuments = useMemo(() => rawDocuments, [rawDocuments]);

  // --- Tự động phát hiện danh mục mới ---
  const allCategories = useMemo(() => {
    const knownIds = new Set(rawCategories.map((c) => c.id));
    const dynamicCats: CategoryItem[] = [];

    allDocuments.forEach((doc) => {
      if (doc.category && !knownIds.has(doc.category)) {
        knownIds.add(doc.category);
        dynamicCats.push({
          id: doc.category,
          name: `Danh mục: ${doc.category}`,
          description: 'Danh mục tự động tạo từ dữ liệu tài liệu',
          icon: 'folder',
          color: 'cyan',
          order: 99,
        });
      }
    });

    return [...rawCategories, ...dynamicCats].sort((a, b) => a.order - b.order);
  }, [rawCategories, allDocuments]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    allCategories.forEach((c) => map.set(c.id, c));
    return map;
  }, [allCategories]);

  // --- Số liệu thống kê THẬT 100% ---
  const realStats = useMemo(() => {
    const uniqueDomains = new Set<string>();
    const tagCounts = new Map<string, number>();

    allDocuments.forEach((doc) => {
      uniqueDomains.add(extractHostname(doc.url));
      doc.tags.forEach((t) => {
        tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
      });
    });

    const sortedTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({ tag, count }));

    return {
      totalDocuments: allDocuments.length,
      totalCategories: allCategories.length,
      totalSources: uniqueDomains.size,
      totalFeatured: allDocuments.filter((d) => d.featured).length,
      totalFavorites: allDocuments.filter((d) => favoriteIds.includes(d.id)).length,
      totalActive: allDocuments.filter((d) => d.active !== false).length,
      totalInactive: allDocuments.filter((d) => d.active === false).length,
      popularTags: sortedTags,
    };
  }, [allDocuments, allCategories, favoriteIds]);

  const categoryDocCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allDocuments.length };
    allCategories.forEach((c) => {
      counts[c.id] = 0;
    });
    allDocuments.forEach((d) => {
      counts[d.category] = (counts[d.category] || 0) + 1;
    });
    return counts;
  }, [allDocuments, allCategories]);

  // --- Lọc & Tìm kiếm thông minh ---
  const filteredDocuments = useMemo(() => {
    const normalizedQuery = normalizeVietnamese(searchQuery);

    const filtered = allDocuments.filter((doc) => {
      if (activeTab === 'favorites' && !favoriteIds.includes(doc.id)) {
        return false;
      }
      if (selectedCategory !== 'all' && doc.category !== selectedCategory) {
        return false;
      }
      if (selectedTag !== 'all' && !doc.tags.includes(selectedTag)) {
        return false;
      }
      if (onlyFeatured && !doc.featured) return false;
      if (onlyNew && !doc.isNew) return false;
      if (statusFilter === 'active' && doc.active === false) return false;
      if (statusFilter === 'inactive' && doc.active !== false) return false;

      if (normalizedQuery) {
        const catName = categoryMap.get(doc.category)?.name || doc.category;
        const domain = extractHostname(doc.url);
        const statusText = doc.active !== false ? 'hoạt động hoat dong active online' : 'không hoạt động khong hoat dong inactive bảo trì tam ngung';
        const searchableText = normalizeVietnamese(
          `${doc.title} ${doc.description} ${catName} ${doc.tags.join(' ')} ${domain} ${statusText}`
        );
        if (!searchableText.includes(normalizedQuery)) {
          return false;
        }
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'featured') {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return a.order - b.order;
      }
      if (sortBy === 'title-asc') {
        return a.title.localeCompare(b.title, 'vi');
      }
      if (sortBy === 'title-desc') {
        return b.title.localeCompare(a.title, 'vi');
      }
      if (sortBy === 'newest') {
        const dateA = a.addedAt || '2026-01-01';
        const dateB = b.addedAt || '2026-01-01';
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      }
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.order - b.order;
    });
  }, [
    allDocuments,
    activeTab,
    favoriteIds,
    selectedCategory,
    selectedTag,
    onlyFeatured,
    onlyNew,
    statusFilter,
    searchQuery,
    sortBy,
    categoryMap,
  ]);

  const toggleFavorite = useCallback(
    (doc: DocumentItem, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setFavoriteIds((prev) => {
        const exists = prev.includes(doc.id);
        if (exists) {
          addToast(`Đã bỏ "${doc.title}" khỏi danh sách Yêu thích`, 'info');
          return prev.filter((id) => id !== doc.id);
        } else {
          addToast(`Đã lưu "${doc.title}" vào Yêu thích ❤️`, 'success');
          return [...prev, doc.id];
        }
      });
    },
    [addToast, setFavoriteIds]
  );

  // --- Ghi nhận lịch sử khi mở tài liệu ---
  const recordDocumentVisit = useCallback(
    (doc: DocumentItem) => {
      const nowStr = new Date().toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
      });

      setHistoryList((prev) => {
        const filtered = prev.filter((item) => item.id !== doc.id);
        return [
          {
            id: doc.id,
            title: doc.title,
            url: doc.url,
            category: doc.category,
            visitedAt: nowStr,
          },
          ...filtered,
        ].slice(0, 20);
      });
    },
    [setHistoryList]
  );

  // --- Mở xem trực tiếp PDF bằng iframe modal nội bộ ---
  const handlePreviewPdf = useCallback(
    (doc: DocumentItem) => {
      recordDocumentVisit(doc);
      setPreviewPdfDoc(doc);
    },
    [recordDocumentVisit]
  );

  // --- Sao chép đường dẫn chia sẻ công khai (sử dụng domain thật đã deploy) ---
  const handleCopyDocumentLink = useCallback(
    async (doc: DocumentItem) => {
      const shareUrl = getPublicShareUrl(doc.url);
      const success = await copyToClipboard(shareUrl);
      if (success) {
        addToast(
          `Đã sao chép liên kết ${isPdfDocument(doc) ? 'PDF' : 'tài liệu'} công khai!`,
          'success'
        );
      } else {
        addToast('Không thể sao chép liên kết vào bộ nhớ tạm.', 'warning');
      }
    },
    [addToast]
  );

  const handleOpenDocument = useCallback(
    (doc: DocumentItem) => {
      if (isPdfDocument(doc)) {
        handlePreviewPdf(doc);
        return;
      }

      if (!isSafeHttpUrl(doc.url)) {
        addToast('URL không hợp lệ hoặc không an toàn, đã chặn truy cập!', 'warning');
        return;
      }

      if (doc.active === false) {
        addToast('Lưu ý: Môn này đang ở trạng thái Không hoạt động!', 'warning');
      }

      recordDocumentVisit(doc);

      const targetUrl = resolveDocumentUrl(doc.url);
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    },
    [addToast, handlePreviewPdf, recordDocumentVisit]
  );

  // --- Hiệu ứng phản chiếu ánh sáng động theo hướng con trỏ trên từng Card (Apple Specular Glint) ---
  const handleCardPointerMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--mouse-x', `${x.toFixed(1)}%`);
    el.style.setProperty('--mouse-y', `${y.toFixed(1)}%`);
  }, []);

  const handleCardPointerLeave = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty('--mouse-x', '50%');
    el.style.setProperty('--mouse-y', '50%');
  }, []);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedTag('all');
    setOnlyFeatured(false);
    setOnlyNew(false);
    setStatusFilter('all');
    setSortBy('order');
    if (activeTab !== 'library' && activeTab !== 'favorites') {
      setActiveTab('library');
    }
  };

  const scrollToCatalog = () => {
    catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Tính toán thông số quang học & Màu kính động từ bộ điều khiển Glass Playground (Apple-Style Palette)
  const activeGlassTint = useMemo(() => {
    return (
      APPLE_GLASS_TINT_PALETTE.find((p) => p.id === (glassConfig.glassTintId || 'light-gray')) ||
      APPLE_GLASS_TINT_PALETTE[0]
    );
  }, [glassConfig.glassTintId]);

  // Chuỗi CSS rgba dùng cho tham số `tint` và hàm `lens.setTint()` của liquidGL
  const liquidGLTintString = useMemo(() => {
    const rgb = isDark || activeGlassTint.isDarkSurface ? activeGlassTint.darkRgb : activeGlassTint.rgb;
    const alpha = Math.min(0.65, Math.max(0.08, Number(glassConfig.surfaceOpacity || 0.2)));
    return `rgba(${rgb}, ${alpha.toFixed(2)})`;
  }, [isDark, activeGlassTint, glassConfig.surfaceOpacity]);

  // --- Quản lý thông số quang học thực tế từ Liquid Glass Studio Settings ---
  const handleStudioSettingsChange = useCallback((newSettings: LiquidGlassStudioSettings) => {
    setStudioSettings(newSettings);
  }, []);

  const handleStudioApply = useCallback((appliedSettings: LiquidGlassStudioSettings) => {
    setStudioSettings(appliedSettings);
    saveStudioSettings(appliedSettings);
    addToast('Đã lưu cấu hình Liquid Glass Studio vào LocalStorage!', 'success');
  }, [addToast]);

  const handleStudioReset = useCallback(() => {
    setStudioSettings({ ...DEFAULT_STUDIO_SETTINGS });
    saveStudioSettings({ ...DEFAULT_STUDIO_SETTINGS });
    addToast('Đã khôi phục toàn bộ 18 thông số về mặc định Studio!', 'info');
  }, [addToast]);

  const effectiveEngine: LiquidGLEngine = useMemo(() => {
    if (studioSettings.renderer === 'WebGPU') return 'webgpu';
    if (studioSettings.renderer === 'WebGL') return 'webgl2';
    return 'auto';
  }, [studioSettings.renderer]);

  // Khúc xạ thực tế (Refraction) dựa trên refractionFactor & backgroundDistance:
  // Tăng cường độ khúc xạ ánh sáng quang học (High Refraction Index)
  const studioRefraction = useMemo(() => {
    const factorDiff = Math.max(0, studioSettings.refractionFactor - 1.0);
    const distNorm = studioSettings.backgroundDistance / 0.05;
    return Math.max(0.015, Math.min(0.12, factorDiff * distNorm * 0.045));
  }, [studioSettings.refractionFactor, studioSettings.backgroundDistance]);

  // Chiều sâu vát cạnh kính (Bevel Depth) dựa trên thickness & fresnelIntensity:
  // Tại mặc định (20, 20): (20 / 20) * 0.03 * (20 / 20) = 0.03
  const studioBevelDepth = useMemo(() => {
    return Math.max(
      0.01,
      Math.min(
        0.12,
        (studioSettings.thickness / 20) * 0.03 * (studioSettings.fresnelIntensity / 20)
      )
    );
  }, [studioSettings.thickness, studioSettings.fresnelIntensity]);

  // Độ rộng vát cạnh kính (Bevel Width) dựa trên fresnelSize:
  // Tại mặc định (30): (30 / 30) * 0.07 = 0.07
  const studioBevelWidth = useMemo(() => {
    return Math.max(0.03, Math.min(0.22, (studioSettings.fresnelSize / 30) * 0.07));
  }, [studioSettings.fresnelSize]);

  // Tán sắc lăng kính (Dispersion Gain -> Chromatic Aberration):
  // Tại mặc định (7): (7 / 50) * 0.025 = 0.0035
  const studioAberration = useMemo(() => {
    return Math.max(0, Math.min(0.06, (studioSettings.dispersionGain / 50) * 0.025));
  }, [studioSettings.dispersionGain]);

  // Làm mờ sương thấu kính (Frost) dựa trên blurRadius & blurEdge:
  const studioFrost = useMemo(() => {
    if (!studioSettings.blurEdge) return 0;
    if (studioSettings.blurRadius <= 1) return 0.06;
    return Math.min(1.5, 0.06 + (studioSettings.blurRadius / 30) * 0.25);
  }, [studioSettings.blurRadius, studioSettings.blurEdge]);

  // Sắc độ kính tint: nếu tint alpha > 0 dùng tint Studio, nếu không dùng bảng màu Apple
  const studioTint = useMemo(() => {
    if (studioSettings.tint && studioSettings.tint.length === 9) {
      const alphaHex = studioSettings.tint.slice(7, 9);
      if (alphaHex !== '00') {
        return studioSettings.tint;
      }
    }
    return liquidGLTintString;
  }, [studioSettings.tint, liquidGLTintString]);

  // Hình nền quang học kích hoạt từ LGS Studio hoặc ảnh nền mặc định
  const activeWallpaperUrl = useMemo(() => {
    const found = WALLPAPER_PRESETS.find((w) => w.id === studioSettings.wallpaperId);
    if (found && found.url) return found.url;
    return LIQUID_WALLPAPER_URL;
  }, [studioSettings.wallpaperId]);

  // --- Quản lý vòng đời thực tế của thư viện naughtyduk/liquidGL qua hook useLiquidGL ---
  const liquidRuntimeConfig = useMemo<LiquidGLRuntimeConfig>(() => ({
    engine: effectiveEngine,
    resolution: Number(glassConfig.resolution || 1.75),
    refraction: studioRefraction,
    bevelDepth: studioBevelDepth,
    bevelWidth: studioBevelWidth,
    frost: studioFrost,
    aberration: studioAberration,
    specular: studioSettings.glareIntensity > 0,
    shadow: studioSettings.shadowIntensity > 0,
    tilt: Boolean(glassConfig.tilt ?? false),
    tiltFactor: Number(glassConfig.tiltFactor ?? 4),
    interaction: glassConfig.interaction || 'none',
    interactionStrength: Number(glassConfig.interactionStrength ?? 0.45),
    interactionRadius: Number(glassConfig.interactionRadius ?? 0.35),
    interactionViscosity: Number(glassConfig.interactionViscosity ?? 0.65),
    tint: studioTint,
  }), [
    effectiveEngine,
    glassConfig.resolution,
    glassConfig.tilt,
    glassConfig.tiltFactor,
    glassConfig.interaction,
    glassConfig.interactionStrength,
    glassConfig.interactionRadius,
    glassConfig.interactionViscosity,
    studioRefraction,
    studioBevelDepth,
    studioBevelWidth,
    studioFrost,
    studioAberration,
    studioSettings.glareIntensity,
    studioSettings.shadowIntensity,
    studioTint,
  ]);

  const depsKey = `${activeTab}-${selectedCategory}-${selectedTag}-${viewMode}-${mobileMenuOpen}-${commandPaletteOpen}-${colorPickerOpen}-${playgroundOpen}-${studioModalOpen}-${isDark}-${studioSettings.renderer}-${studioSettings.blurRadius}-${studioSettings.thickness}-${studioSettings.refractionFactor}`;

  const { status: liquidStatus, reinitialize: reinitializeLiquidGL, mountNewCards } = useLiquidGL(
    liquidRuntimeConfig,
    depsKey
  );

  // Nạp thấu kính tăng cường cho các thẻ tài liệu mới từ Infinite Scroll mà không hủy thẻ cũ
  useEffect(() => {
    mountNewCards();
  }, [filteredDocuments.length, mountNewCards]);

  const chromaSpread = ((studioSettings.dispersionGain / 50) * 3.5).toFixed(2);
  const refractGlow = Math.round(studioSettings.thickness * (studioSettings.refractionFactor / 1.4));
  const studioBlurPx = Math.max(8, Math.min(48, Math.round(12 + (studioSettings.blurRadius - 1) * 0.4)));
  const studioGlareOpacity = ((studioSettings.glareIntensity / 120) * 0.32).toFixed(3);
  const studioHighlightOpacity = Math.min(1.0, ((studioSettings.fresnelIntensity / 100) * 0.55 + 0.1)).toFixed(3);
  const studioBorderOpacity = Math.min(0.9, ((studioSettings.fresnelHardness / 100) * 0.45 + 0.08)).toFixed(3);
  const darkHighlightOpacity = Math.min(0.8, ((studioSettings.fresnelIntensity / 100) * 0.32 + 0.08)).toFixed(3);
  const darkBorderOpacity = Math.min(0.7, ((studioSettings.fresnelHardness / 100) * 0.25 + 0.05)).toFixed(3);
  const studioShadowY = Math.round(studioSettings.shadowExpand * 0.4);
  const studioShadowBlur = Math.round(studioSettings.shadowExpand * 1.2);
  const studioShadowSpread = -Math.round(studioSettings.shadowExpand * 0.3);
  const studioShadowAlpha = ((studioSettings.shadowIntensity / 100) * 0.25).toFixed(3);
  const darkShadowAlpha = ((studioSettings.shadowIntensity / 100) * 0.45).toFixed(3);

  return (
    <div className={isDark || activeGlassTint.isDarkSurface ? 'dark' : ''}>
      <div
        className="ios-liquid-root min-h-screen relative overflow-x-hidden transition-colors duration-500 text-slate-900 dark:text-slate-100 font-sans selection:bg-[#007AFF]/25"
        style={
          {
            '--alg-radius': `${glassConfig.cornerRadius}px`,
            '--alg-blur': `${studioBlurPx}px`,
            '--alg-refract-h': `${studioSettings.thickness}px`,
            '--alg-refract-glow': `${refractGlow}px`,
            '--alg-chroma': `${chromaSpread}px`,
            '--alg-surface-alpha': glassConfig.surfaceOpacity,
            '--alg-tint-rgb': activeGlassTint.rgb,
            '--alg-tint-dark-rgb': activeGlassTint.darkRgb,
            '--alg-tint-hex': activeGlassTint.hex,
            '--studio-blur': `${studioBlurPx}px`,
            '--studio-highlight-alpha': studioHighlightOpacity,
            '--studio-border-alpha': studioBorderOpacity,
            '--studio-highlight-alpha-dark': darkHighlightOpacity,
            '--studio-border-alpha-dark': darkBorderOpacity,
            '--studio-shadow': `0 ${studioShadowY}px ${studioShadowBlur}px ${studioShadowSpread}px rgba(12, 34, 68, ${studioShadowAlpha})`,
            '--studio-shadow-dark': `0 ${studioShadowY}px ${studioShadowBlur}px ${studioShadowSpread}px rgba(0, 0, 0, ${darkShadowAlpha})`,
            '--card-glare-angle': `${studioSettings.glareAngle}deg`,
            '--card-glare-opacity': studioGlareOpacity,
            '--card-glare-size': `${Math.round(200 + (studioSettings.glareSize / 100) * 160)}px`,
          } as React.CSSProperties
        }
      >
        {/* =====================================================================
            LỚP NÂNG CAO: BỘ LỌC KHÚC XẠ QUANG HỌC SVG (OPTICAL LENS DISPLACEMENT)
            Cung cấp biến dạng khúc xạ tinh tế ở vùng thấu kính nổi với fallback CSS
        ===================================================================== */}
        <svg className="sr-only" aria-hidden="true" width="0" height="0">
          <defs>
            <filter id="ios-liquid-refraction" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="2" result="noise" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale={Math.round((studioSettings.refractionFactor - 1) * 45 * (studioSettings.backgroundDistance / 0.05))}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>

        {/* =====================================================================
            HỆ THỐNG DESIGN TOKENS & APPLE iOS / iPadOS LIQUID GLASS ENGINE
            - Đa lớp: Độ trong suốt nền (translucent base) + Specular Highlight
              + Viền kính Fresnel mask (::before) + Phản chiếu góc con trỏ (::after)
            - Tôn trọng prefers-reduced-motion và fallback khi thiếu backdrop-filter
        ===================================================================== */}
        <style>{`
          .ios-liquid-root {
            --glass-bg: rgba(var(--alg-tint-rgb, 245, 248, 255), var(--alg-surface-alpha, 0.22));
            --glass-bg-strong: rgba(var(--alg-tint-rgb, 250, 252, 255), calc(var(--alg-surface-alpha, 0.22) + 0.1));
            --glass-border: rgba(255, 255, 255, var(--studio-border-alpha, 0.26));
            --glass-highlight: rgba(255, 255, 255, var(--studio-highlight-alpha, 0.55));
            --glass-shadow: var(--studio-shadow, 0 10px 30px -10px rgba(12, 34, 68, 0.06), 0 2px 8px -2px rgba(12, 34, 68, 0.03));
            --glass-blur: var(--studio-blur, 16px);
            --glass-saturation: 210%;
            --glass-contrast: 110%;
            --wallpaper-base: #eaf3fb;
            --wallpaper-glow: rgba(120, 210, 255, 0.25);
          }

          .dark .ios-liquid-root {
            --glass-bg: rgba(var(--alg-tint-dark-rgb, 18, 25, 42), calc(var(--alg-surface-alpha, 0.22) + 0.06));
            --glass-bg-strong: rgba(var(--alg-tint-dark-rgb, 24, 34, 56), calc(var(--alg-surface-alpha, 0.22) + 0.14));
            --glass-border: rgba(255, 255, 255, var(--studio-border-alpha-dark, 0.1));
            --glass-highlight: rgba(255, 255, 255, var(--studio-highlight-alpha-dark, 0.24));
            --glass-shadow: var(--studio-shadow-dark, 0 12px 36px -12px rgba(0, 0, 0, 0.35), 0 4px 12px -3px rgba(0, 0, 0, 0.2));
            --glass-saturation: 200%;
            --glass-contrast: 108%;
            --wallpaper-base: #060d1f;
            --wallpaper-glow: rgba(38, 132, 255, 0.16);
          }

          /* Chuyển động chậm, tự nhiên của các dải ánh sáng nền Wallpaper */
          @keyframes iosAuroraFloat1 {
            0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
            50% { transform: translate3d(36px, -24px, 0) scale(1.06); }
          }
          @keyframes iosAuroraFloat2 {
            0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
            50% { transform: translate3d(-32px, 28px, 0) scale(1.05); }
          }
          @keyframes iosCardFadeUp {
            from {
              opacity: 0;
            }
            to {
              opacity: 1;
            }
          }

          .ios-wallpaper-orb-1 {
            animation: iosAuroraFloat1 22s ease-in-out infinite;
          }
          .ios-wallpaper-orb-2 {
            animation: iosAuroraFloat2 28s ease-in-out infinite;
          }

          /* Bề mặt kính quang học tinh tế chuẩn UI/UX Apple iOS 26 */
          .alg-surface {
            position: relative;
            box-sizing: border-box;
            border-radius: var(--alg-radius, 24px);
            background:
              linear-gradient(
                150deg,
                rgba(255, 255, 255, 0.22) 0%,
                rgba(255, 255, 255, 0.04) 100%
              ),
              var(--glass-bg);
            backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation)) contrast(var(--glass-contrast, 100%));
            -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation)) contrast(var(--glass-contrast, 100%));
            border: 1px solid var(--glass-border);
            box-shadow:
              var(--glass-shadow),
              inset 0 0 20px -6px rgba(255, 255, 255, 0.4),
              inset 0 1px 1.5px 0 var(--glass-highlight);
            transition:
              transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1),
              border-color 0.25s ease,
              background 0.25s ease;
          }

          .dark .alg-surface {
            background:
              linear-gradient(
                150deg,
                rgba(255, 255, 255, 0.07) 0%,
                rgba(255, 255, 255, 0.015) 100%
              ),
              var(--glass-bg);
            border: 1px solid var(--glass-border);
            box-shadow:
              var(--glass-shadow),
              inset 0 0 18px -4px rgba(255, 255, 255, 0.08),
              inset 0 1px 1px 0 var(--glass-highlight);
          }

          /* Lớp viền kính Fresnel thanh mảnh ở cạnh trên */
          .alg-surface::before {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            box-shadow: inset 0 0 22px -6px rgba(255, 255, 255, 0.35), inset 0 1px 1px 0 rgba(255, 255, 255, 0.6);
            pointer-events: none;
            z-index: 1;
          }

          .dark .alg-surface::before {
            box-shadow: inset 0 0 20px -5px rgba(255, 255, 255, 0.08), inset 0 1px 1px 0 rgba(255, 255, 255, 0.22);
          }

          /* Fallback cho trình duyệt không hỗ trợ backdrop-filter */
          @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
            .alg-surface {
              background: rgba(248, 250, 252, 0.94);
            }
            .dark .alg-surface {
              background: rgba(15, 23, 42, 0.94);
            }
          }

          /* Card tài liệu: Bề mặt kính đồng đều, dịu mắt, không bị cháy sáng ở mép trái */
          .alg-card {
            --mouse-x: 50%;
            --mouse-y: 50%;
            cursor: pointer;
            user-select: none;
            overflow: hidden;
            animation: iosCardFadeUp 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
            background:
              linear-gradient(
                160deg,
                rgba(255, 255, 255, 0.22) 0%,
                rgba(255, 255, 255, 0.04) 100%
              ),
              var(--glass-bg);
            backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation)) contrast(var(--glass-contrast, 100%));
            -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation)) contrast(var(--glass-contrast, 100%));
            border: 1px solid var(--glass-border);
            box-shadow:
              0 12px 32px -8px rgba(12, 34, 68, 0.09),
              0 2px 8px -2px rgba(12, 34, 68, 0.04),
              inset 0 0 22px -4px rgba(255, 255, 255, 0.42),
              inset 0 1.5px 2px 0 var(--glass-highlight);
          }

          .dark .alg-card {
            background:
              linear-gradient(
                160deg,
                rgba(255, 255, 255, 0.08) 0%,
                rgba(255, 255, 255, 0.015) 100%
              ),
              var(--glass-bg);
            backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation)) contrast(var(--glass-contrast, 100%));
            -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturation)) contrast(var(--glass-contrast, 100%));
            border: 1px solid var(--glass-border);
            box-shadow:
              0 16px 42px -10px rgba(0, 0, 0, 0.52),
              0 4px 12px -3px rgba(0, 0, 0, 0.28),
              inset 0 0 18px -4px rgba(255, 255, 255, 0.12),
              inset 0 1.5px 1.5px 0 var(--glass-highlight);
          }

          /* Viền kính Fresnel mảnh, cân bằng trên toàn bộ chu vi thẻ */
          .alg-card::before {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            box-shadow: inset 0 0 20px -5px rgba(255, 255, 255, 0.3), inset 0 1px 1px 0 rgba(255, 255, 255, 0.5);
            pointer-events: none;
            z-index: 1;
          }

          .dark .alg-card::before {
            box-shadow: inset 0 0 18px -4px rgba(255, 255, 255, 0.08), inset 0 1px 1px 0 rgba(255, 255, 255, 0.2);
          }

          /* Ánh sáng động theo con trỏ: ẨN khi không hover, chỉ hiện ánh sáng nhẹ khi rê chuột vào */
          .alg-card::after {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            background: radial-gradient(
              var(--card-glare-size, 280px) circle at var(--mouse-x) var(--mouse-y),
              rgba(255, 255, 255, var(--card-glare-opacity, 0.16)),
              transparent 70%
            );
            opacity: 0;
            transition: opacity 0.3s ease;
            pointer-events: none;
            z-index: 0;
          }

          .dark .alg-card::after {
            background: radial-gradient(
              var(--card-glare-size, 280px) circle at var(--mouse-x) var(--mouse-y),
              rgba(56, 189, 248, calc(var(--card-glare-opacity, 0.16) * 0.5)),
              transparent 70%
            );
            opacity: 0;
          }

          .alg-card > * {
            position: relative;
            z-index: 2;
          }

          /* Hover tinh tế, không gắt, không lóa mắt */
          .alg-card:hover {
            transform: translateY(-4px) scale(1.008);
            border-color: rgba(255, 255, 255, 0.45);
            box-shadow:
              0 20px 48px -12px rgba(12, 34, 68, 0.14),
              0 4px 16px -2px rgba(0, 102, 204, 0.08),
              inset 0 0 24px -4px rgba(255, 255, 255, 0.45),
              inset 0 1px 1.5px 0 rgba(255, 255, 255, 0.85);
          }

          .alg-card:hover::after {
            opacity: 1;
          }

          .dark .alg-card:hover {
            border-color: rgba(255, 255, 255, 0.22);
            box-shadow:
              0 22px 50px -12px rgba(0, 0, 0, 0.6),
              0 6px 16px -3px rgba(0, 122, 255, 0.15),
              inset 0 0 20px -3px rgba(255, 255, 255, 0.12),
              inset 0 1px 1.5px 0 rgba(255, 255, 255, 0.3);
          }

          .alg-card:active {
            transform: translateY(-1px) scale(0.99);
            transition-duration: 0.12s;
          }

          /* ================================================================
             THANH TÌM KIẾM LIQUID GLASS & HOẠT ẢNH BIẾN HÌNH (HÌNH TRÒN -> THANH DÀI)
             - Khi vào web hoặc F5: Khởi đầu bằng hình tròn kính lỏng lung linh giữa màn hình
             - Sau 420ms: Mở rộng mượt mà (fluid morph) thành thanh tìm kiếm dài chuẩn Apple
             ================================================================ */
          @keyframes liquidOrbPulse {
            0% {
              box-shadow:
                0 10px 28px -4px rgba(0, 122, 255, 0.35),
                0 0 0 0 rgba(0, 122, 255, 0.35),
                inset 0 1.5px 2px rgba(255, 255, 255, 0.95),
                inset 0 -1.5px 2px rgba(12, 34, 68, 0.1);
              transform: scale(1);
            }
            50% {
              box-shadow:
                0 14px 34px -4px rgba(0, 122, 255, 0.5),
                0 0 0 6px rgba(0, 122, 255, 0.15),
                inset 0 2px 3px rgba(255, 255, 255, 1),
                inset 0 -1.5px 2px rgba(12, 34, 68, 0.1);
              transform: scale(1.05);
            }
            100% {
              box-shadow:
                0 10px 28px -4px rgba(0, 122, 255, 0.35),
                0 0 0 0 rgba(0, 122, 255, 0),
                inset 0 1.5px 2px rgba(255, 255, 255, 0.95),
                inset 0 -1.5px 2px rgba(12, 34, 68, 0.1);
              transform: scale(1);
            }
          }

          .liquid-search-circle-pulsing {
            animation: liquidOrbPulse 1.8s ease-in-out infinite;
          }

          .ios-search-capsule {
            background:
              linear-gradient(
                145deg,
                rgba(255, 255, 255, 0.46) 0%,
                rgba(255, 255, 255, 0.16) 100%
              ),
              var(--glass-bg-strong);
            backdrop-filter: blur(24px) saturate(190%);
            -webkit-backdrop-filter: blur(24px) saturate(190%);
            border: 1.5px solid rgba(255, 255, 255, 0.65);
            box-shadow:
              0 14px 36px -10px rgba(0, 102, 204, 0.16),
              0 3px 10px -2px rgba(12, 34, 68, 0.05),
              inset 0 1.5px 1.5px 0 rgba(255, 255, 255, 0.95),
              inset 0 -1px 2px 0 rgba(12, 34, 68, 0.06);
            transition:
              width 0.72s cubic-bezier(0.16, 1, 0.3, 1),
              max-width 0.72s cubic-bezier(0.16, 1, 0.3, 1),
              height 0.4s ease,
              transform 0.5s cubic-bezier(0.16, 1, 0.3, 1),
              box-shadow 0.35s ease,
              border-color 0.3s ease,
              background 0.3s ease;
          }

          .dark .ios-search-capsule {
            background:
              linear-gradient(
                145deg,
                rgba(255, 255, 255, 0.15) 0%,
                rgba(255, 255, 255, 0.03) 100%
              ),
              var(--glass-bg-strong);
            border: 1.5px solid rgba(255, 255, 255, 0.22);
            box-shadow:
              0 18px 42px -10px rgba(0, 0, 0, 0.55),
              0 4px 14px -3px rgba(0, 122, 255, 0.2),
              inset 0 1.5px 1px 0 rgba(255, 255, 255, 0.38),
              inset 0 -1px 2px 0 rgba(0, 0, 0, 0.4);
          }

          .ios-search-capsule:focus-within {
            background: rgba(255, 255, 255, 0.58);
            border-color: rgba(0, 122, 255, 0.65);
            box-shadow:
              0 18px 44px -10px rgba(0, 122, 255, 0.22),
              0 0 0 3px rgba(0, 122, 255, 0.16),
              inset 0 1.5px 1.5px 0 rgba(255, 255, 255, 0.98);
            transform: translateY(-1px);
          }

          .dark .ios-search-capsule:focus-within {
            background: rgba(24, 36, 62, 0.68);
            border-color: rgba(90, 200, 250, 0.65);
            box-shadow:
              0 20px 48px -10px rgba(0, 122, 255, 0.32),
              0 0 0 3px rgba(90, 200, 250, 0.22),
              inset 0 1.5px 1px 0 rgba(255, 255, 255, 0.5);
          }

          /* Nút bấm & Capsule chuẩn iOS (Default, Hover, Focus, Active, Disabled) */
          .glass-btn {
            position: relative;
            box-sizing: border-box;
            border-radius: 9999px;
            background:
              linear-gradient(
                180deg,
                rgba(255, 255, 255, 0.38) 0%,
                rgba(255, 255, 255, 0.08) 100%
              ),
              rgba(var(--alg-tint-rgb, 255, 255, 255), 0.24);
            backdrop-filter: blur(14px) saturate(185%);
            -webkit-backdrop-filter: blur(14px) saturate(185%);
            border: 1px solid rgba(255, 255, 255, 0.52);
            box-shadow:
              0 6px 18px -4px rgba(12, 34, 68, 0.1),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.82),
              inset 0 -1px 0 0 rgba(15, 23, 42, 0.06);
            color: #0f172a;
            font-weight: 600;
            text-align: center;
            cursor: pointer;
            user-select: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transition:
              transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1),
              background 0.25s ease,
              border-color 0.25s ease,
              opacity 0.2s ease;
          }

          .dark .glass-btn {
            background:
              linear-gradient(
                180deg,
                rgba(255, 255, 255, 0.14) 0%,
                rgba(255, 255, 255, 0.02) 100%
              ),
              rgba(var(--alg-tint-dark-rgb, 30, 41, 59), 0.32);
            border: 1px solid rgba(255, 255, 255, 0.2);
            color: #f8fafc;
            box-shadow:
              0 8px 20px -4px rgba(0, 0, 0, 0.42),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.28),
              inset 0 -1px 0 0 rgba(0, 0, 0, 0.35);
          }

          .glass-btn:hover:not(:disabled) {
            transform: translateY(-1.5px);
            background:
              linear-gradient(
                180deg,
                rgba(255, 255, 255, 0.56) 0%,
                rgba(255, 255, 255, 0.18) 100%
              ),
              rgba(var(--alg-tint-rgb, 255, 255, 255), 0.34);
            border-color: rgba(255, 255, 255, 0.82);
            box-shadow:
              0 10px 24px -4px rgba(12, 34, 68, 0.15),
              inset 0 1.5px 0 0 rgba(255, 255, 255, 0.95);
          }

          .dark .glass-btn:hover:not(:disabled) {
            transform: translateY(-1.5px);
            background:
              linear-gradient(
                180deg,
                rgba(255, 255, 255, 0.22) 0%,
                rgba(255, 255, 255, 0.05) 100%
              ),
              rgba(var(--alg-tint-dark-rgb, 30, 41, 59), 0.44);
            border-color: rgba(255, 255, 255, 0.36);
            box-shadow:
              0 12px 26px -4px rgba(0, 0, 0, 0.55),
              inset 0 1.5px 0 0 rgba(255, 255, 255, 0.42);
          }

          .glass-btn:focus-visible {
            outline: none;
            box-shadow:
              0 0 0 3px rgba(0, 122, 255, 0.32),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.9);
          }

          .glass-btn:active:not(:disabled) {
            transform: translateY(0px) scale(0.965);
            transition-duration: 0.1s;
          }

          .glass-btn:disabled {
            opacity: 0.48;
            cursor: not-allowed;
          }

          /* Nút chính / Trạng thái Active — Apple iOS Translucent Blue (#007AFF) */
          .glass-btn-active,
          .alg-btn-blue {
            background: linear-gradient(
              180deg,
              rgba(30, 144, 255, 0.78) 0%,
              rgba(0, 122, 255, 0.68) 100%
            ) !important;
            border: 1px solid rgba(255, 255, 255, 0.65) !important;
            color: #ffffff !important;
            box-shadow:
              0 10px 24px -6px rgba(0, 122, 255, 0.38),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.68),
              inset 0 -1px 0 0 rgba(0, 52, 128, 0.28) !important;
          }
          .glass-btn-active:hover:not(:disabled),
          .alg-btn-blue:hover:not(:disabled) {
            background: linear-gradient(
              180deg,
              rgba(56, 158, 255, 0.86) 0%,
              rgba(0, 122, 255, 0.76) 100%
            ) !important;
          }

          /* Nút Tinted Cam — Apple iOS Translucent Orange (#FF9500) */
          .alg-btn-orange {
            background: linear-gradient(
              180deg,
              rgba(255, 166, 48, 0.8) 0%,
              rgba(255, 149, 0, 0.68) 100%
            ) !important;
            border: 1px solid rgba(255, 255, 255, 0.65) !important;
            color: #ffffff !important;
            box-shadow:
              0 10px 24px -6px rgba(255, 149, 0, 0.34),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.68),
              inset 0 -1px 0 0 rgba(160, 72, 0, 0.25) !important;
          }

          /* Nút Tinted Xanh lá — Apple iOS Translucent Green (#34C759) */
          .alg-btn-green {
            background: linear-gradient(
              180deg,
              rgba(68, 212, 104, 0.78) 0%,
              rgba(52, 199, 89, 0.66) 100%
            ) !important;
            border: 1px solid rgba(255, 255, 255, 0.65) !important;
            color: #ffffff !important;
            box-shadow:
              0 10px 24px -6px rgba(52, 199, 89, 0.32),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.68),
              inset 0 -1px 0 0 rgba(16, 108, 42, 0.25) !important;
          }

          /* Nút Tinted Đỏ Hồng — Apple iOS Translucent Red/Rose (#FF3B30) */
          .alg-btn-rose {
            background: linear-gradient(
              180deg,
              rgba(255, 69, 58, 0.78) 0%,
              rgba(235, 45, 45, 0.66) 100%
            ) !important;
            border: 1px solid rgba(255, 255, 255, 0.65) !important;
            color: #ffffff !important;
            box-shadow:
              0 10px 24px -6px rgba(255, 59, 48, 0.32),
              inset 0 1px 0 0 rgba(255, 255, 255, 0.68),
              inset 0 -1px 0 0 rgba(138, 20, 20, 0.25) !important;
          }

          /* Thanh trượt iOS Liquid Slider */
          .alg-slider {
            -webkit-appearance: none;
            appearance: none;
            width: 100%;
            height: 6px;
            border-radius: 9999px;
            background: rgba(120, 120, 128, 0.24);
            outline: none;
          }
          .alg-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 28px;
            height: 20px;
            border-radius: 9999px;
            background: rgba(255, 255, 255, 0.92);
            border: 1px solid rgba(255, 255, 255, 0.95);
            box-shadow:
              0 3px 10px rgba(0, 0, 0, 0.18),
              inset 0 1px 2px rgba(255, 255, 255, 1);
            cursor: pointer;
            transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .alg-slider::-webkit-slider-thumb:hover {
            transform: scale(1.12);
          }

                    /* Ẩn triệt để nút menu mobile trên màn hình máy tính (Desktop >= 1024px) */
          @media (min-width: 1024px) {
            .mobile-menu-trigger {
              display: none !important;
            }
          }

          /* Tôn trọng tùy chọn giảm chuyển động của hệ điều hành (prefers-reduced-motion) */
          @media (prefers-reduced-motion: reduce) {
            .ios-wallpaper-orb-1,
            .ios-wallpaper-orb-2,
            .alg-card,
            .alg-surface,
            .glass-btn {
              animation: none !important;
              transition-duration: 0.01ms !important;
            }
          }
        `}</style>

        {/* =====================================================================
            WALLPAPER ĐA LỚP TINH TẾ & CÂN ĐỐI (CHIỀU SÂU QUANG HỌC TỰ NHIÊN)
            Chuyển màu xanh ngọc - xanh dương mềm mại, không chói gắt, tạo điểm tựa hoàn hảo
            để các thấu kính Liquid Glass khúc xạ ánh sáng một cách tự nhiên và cao cấp
        ===================================================================== */}
        <div
          id="liquidgl-wallpaper-stage"
          className="fixed inset-0 pointer-events-none overflow-hidden z-0"
          style={{ backgroundColor: 'var(--wallpaper-base)' }}
          aria-hidden="true"
        >
          {/* Lớp 1: Hình nền quang học nền tảng từ LGS Studio / Bộ sưu tập iOS 26 */}
          <img
            src={activeWallpaperUrl}
            alt=""
            crossOrigin="anonymous"
            className={`w-full h-full object-cover transition-all duration-700 scale-105 ${
              isDark
                ? 'opacity-50 brightness-[0.7] contrast-105 saturate-120'
                : 'opacity-85 brightness-[1.0] saturate-[1.05]'
            }`}
          />
        </div>

        {/* =====================================================================
            A. HEADER — LIQUID GLASS CAPSULE NAVIGATION BAR (KHÓA CỐ ĐỊNH KHÔNG DI CHUYỂN KHI CUỘN)
        ===================================================================== */}
        <header className="fixed top-0 left-0 right-0 z-40 px-3 sm:px-6 lg:px-8 pt-3 pb-2 pointer-events-none transition-all duration-300">
          <div
            className={`max-w-7xl mx-auto alg-surface liquidgl-nav-lens px-3.5 sm:px-5 py-2 flex items-center justify-between gap-2 lg:gap-3 transition-all duration-300 pointer-events-auto ${
              isScrolled
                ? 'shadow-2xl !bg-white/40 dark:!bg-slate-900/55'
                : ''
            }`}
            style={{ borderRadius: '9999px' }}
          >
            {/* CỤM 1 (TRÁI): Logo & Tên MH HUB (Cố định, không bị co dãn) */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('library');
                  resetFilters();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-2 sm:gap-2.5 text-left group focus:outline-none shrink-0"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white dark:bg-white/95 p-1.5 flex items-center justify-center shadow-lg border border-white/80 dark:border-white/40 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
                  <img
                    src="/images/logo-transparent.png"
                    alt="MH HUB Logo"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/logo.jpg';
                    }}
                  />
                </div>
                <div className="shrink-0 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold tracking-tight text-sm sm:text-base text-slate-950 dark:text-white drop-shadow-sm whitespace-nowrap">
                      MH HUB
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-900 dark:text-slate-200 hidden sm:block font-bold tracking-wider whitespace-nowrap">
                    TRA CỨU TÀI LIỆU EPU
                  </p>
                </div>
              </button>
            </div>

            {/* CỤM 2 (GIỮA): Thanh điều hướng Desktop (Capsule Tabs) - Ôm vừa vặn nội dung, không bao giờ tràn */}
            <nav
              className="hidden lg:flex items-center justify-center gap-1 xl:gap-1.5 p-1 rounded-full bg-white/30 dark:bg-black/25 border border-white/60 dark:border-white/15 backdrop-blur-xl select-none shrink-0"
              aria-label="Thanh điều hướng chính"
              onContextMenu={(e) => e.preventDefault()}
            >
              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => setActiveTab('library')}
                className={`glass-btn px-3 sm:px-3.5 py-1.5 text-xs gap-1.5 select-none whitespace-nowrap shrink-0 ${
                  activeTab === 'library' ? 'glass-btn-active' : ''
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Khám phá ({realStats.totalDocuments})</span>
              </button>

              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => setActiveTab('favorites')}
                className={`glass-btn px-3 sm:px-3.5 py-1.5 text-xs gap-1.5 select-none whitespace-nowrap shrink-0 ${
                  activeTab === 'favorites' ? 'alg-btn-orange' : ''
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${realStats.totalFavorites > 0 ? 'fill-current' : ''}`} />
                <span>Yêu thích ({realStats.totalFavorites})</span>
              </button>

              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => setActiveTab('recent')}
                className={`glass-btn px-3 sm:px-3.5 py-1.5 text-xs gap-1.5 select-none whitespace-nowrap shrink-0 ${
                  activeTab === 'recent' ? 'glass-btn-active' : ''
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Lịch sử mở ({historyList.length})</span>
              </button>

              {/* Mục chính ở Tab Bar: HỖ TRỢ VÀ CHIA SẺ */}
              <button
                ref={supportButtonRef}
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={toggleSupportDropdown}
                className={`glass-btn px-3 sm:px-3.5 py-1.5 text-xs gap-1.5 select-none whitespace-nowrap shrink-0 transition-all duration-200 ${
                  supportDropdownOpen
                    ? 'glass-btn-active ring-2 ring-[#007AFF]/60 shadow-md shadow-[#007AFF]/25 font-bold'
                    : 'hover:border-cyan-400/50'
                }`}
                aria-expanded={supportDropdownOpen}
                aria-haspopup="true"
                title="Hỗ trợ và Chia sẻ biểu mẫu, tài liệu EPU"
              >
                <LifeBuoy className="w-3.5 h-3.5 text-[#0066CC] dark:text-cyan-300" />
                <span>Hỗ trợ & Chia sẻ</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-300 ${
                    supportDropdownOpen ? 'rotate-180 text-[#007AFF] dark:text-cyan-300' : 'text-slate-500'
                  }`}
                />
              </button>

              {/* Mục Tab: CẬP NHẬT THÔNG TIN */}
              <button
                ref={notificationButtonRef}
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => setActiveTab('updates')}
                className={`glass-btn px-3 sm:px-3.5 py-1.5 text-xs gap-1.5 select-none whitespace-nowrap shrink-0 transition-all duration-200 relative ${
                  activeTab === 'updates' ? 'glass-btn-active font-bold ring-2 ring-amber-400/60' : ''
                }`}
                title="Cập nhật thông tin & Thông báo hệ thống"
              >
                <Bell className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span>Cập nhật</span>
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  {updatesList.length}
                </span>
                {updatesList.some((u) => u.isNew) && (
                  <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500 text-[8px] font-black text-white shadow-md ring-2 ring-white dark:ring-slate-900 animate-pulse">
                    {updatesList.filter((u) => u.isNew).length}
                  </span>
                )}
              </button>
            </nav>

            {/* CỤM 3 (PHẢI): Cụm nút công cụ chức năng (Cố định, không bao giờ đè lên Tab bar) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Nút Tìm nhanh */}
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="glass-btn gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs whitespace-nowrap shrink-0"
                title="Mở tìm kiếm nhanh (Ctrl + K hoặc Cmd + K)"
              >
                <Search className="w-3.5 h-3.5 text-[#0066CC] dark:text-cyan-300" />
                <span className="hidden xl:inline">Tìm nhanh</span>
                <kbd className="hidden 2xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-white/60 dark:bg-black/40 rounded-full border border-white/70">
                  ⌘K
                </kbd>
              </button>

              {/* Nút tròn LGS Studio */}
              <button
                type="button"
                onClick={() => setStudioModalOpen(true)}
                className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-200 shadow-lg shrink-0 ${
                  studioModalOpen
                    ? 'bg-gradient-to-b from-[#0052CC] to-[#003B99] ring-2 ring-cyan-400 scale-95 shadow-cyan-500/30'
                    : 'bg-gradient-to-b from-[#1E88FF] via-[#006CE6] to-[#0050C8] hover:from-[#3395FF] hover:to-[#005AD9] hover:scale-105 active:scale-95 shadow-blue-500/40'
                } border-2 border-white/80 dark:border-white/40`}
                title="LGS — Cài đặt hiệu ứng kính & Đổi màu kính"
                aria-label="Mở LGS (Liquid Glass Settings & Đổi màu kính)"
              >
                <Sliders className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-white drop-shadow" />
                <span className="absolute -bottom-1 -right-0.5 px-1 py-0.2 rounded-full bg-slate-950/90 text-[8px] font-black text-cyan-300 border border-cyan-400/60 leading-none shadow">
                  LGS
                </span>
              </button>

              {/* Nút Làm mới dữ liệu */}
              <button
                type="button"
                onClick={() => loadLibraryData(true)}
                disabled={isLoading}
                className="glass-btn p-2 shrink-0"
                title="Làm mới dữ liệu từ public/data/documents.json"
                aria-label="Làm mới dữ liệu JSON"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>

              {/* Nút Chế độ Sáng / Tối */}
              <button
                type="button"
                onClick={() => {
                  setIsDark((prev) => !prev);
                  addToast(
                    !isDark
                      ? 'Đã chuyển sang nền Tối (Deep Ocean Glass)'
                      : 'Đã chuyển sang nền Sáng (Android Liquid Glass gốc)',
                    'info'
                  );
                }}
                className="glass-btn p-2 shrink-0"
                title={isDark ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'}
                aria-label="Đổi giao diện sáng tối"
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-[#0055B3]" />}
              </button>

              {/* Nút Hamburger (CHỈ HIỂN THỊ TRÊN MOBILE < 1024px, ẨN HOÀN TOÀN TRÊN DESKTOP) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="glass-btn p-2 shrink-0 mobile-menu-trigger !hidden max-lg:!inline-flex"
                aria-label="Mở menu điều hướng"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
          {/* Menu Điều Hướng Trên Điện Thoại */}
          {mobileMenuOpen && (
            <div className="lg:hidden max-w-7xl mx-auto mt-2 alg-surface liquidgl-menu-lens p-3 grid grid-cols-2 gap-2">
              <div className="col-span-2 flex items-center justify-between px-2 pt-1 pb-1">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Menu Tab
                </span>
              </div>
              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => {
                  setActiveTab('library');
                  setMobileMenuOpen(false);
                }}
                className={`glass-btn p-2.5 text-xs gap-2 select-none ${
                  activeTab === 'library' ? 'glass-btn-active' : ''
                }`}
              >
                <Compass className="w-4 h-4" />
                Tất cả tài liệu ({realStats.totalDocuments})
              </button>
              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => {
                  setActiveTab('favorites');
                  setMobileMenuOpen(false);
                }}
                className={`glass-btn p-2.5 text-xs gap-2 select-none ${
                  activeTab === 'favorites' ? 'alg-btn-orange' : ''
                }`}
              >
                <Heart className="w-4 h-4" />
                Yêu thích ({realStats.totalFavorites})
              </button>
              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => {
                  setActiveTab('recent');
                  setMobileMenuOpen(false);
                }}
                className={`glass-btn p-2.5 text-xs gap-2 select-none ${
                  activeTab === 'recent' ? 'glass-btn-active' : ''
                }`}
              >
                <Clock className="w-4 h-4" />
                Lịch sử mở ({historyList.length})
              </button>
              <button
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => {
                  setActiveTab('updates');
                  setMobileMenuOpen(false);
                }}
                className={`glass-btn p-2.5 text-xs gap-2 select-none ${
                  activeTab === 'updates' ? 'glass-btn-active font-bold' : ''
                }`}
              >
                <Bell className="w-4 h-4 text-amber-500" />
                Cập nhật ({updatesList.length})
              </button>

              {/* Mục chính: HỖ TRỢ VÀ CHIA SẺ trên Mobile */}
              <div className="col-span-2 pt-1 border-t border-white/60 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setMobileSupportOpen((prev) => !prev)}
                  className="w-full glass-btn p-2.5 text-xs gap-2 justify-between font-bold"
                >
                  <div className="flex items-center gap-2">
                    <LifeBuoy className="w-4 h-4 text-[#0066CC] dark:text-cyan-300" />
                    <span>Hỗ trợ và Chia sẻ</span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-300 ${
                      mobileSupportOpen ? 'rotate-180 text-[#007AFF] dark:text-cyan-300' : 'text-slate-500'
                    }`}
                  />
                </button>

                {mobileSupportOpen && (
                  <div className="mt-1.5 space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                    <a
                      href="https://docs.google.com/forms/d/e/1FAIpQLSdcWoDpw6jqc_y0xtUTyw3ql2yr-O8fn74F9uPpNTahciNZxw/viewform?usp=dialog"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="glass-btn alg-btn-blue p-2.5 text-xs gap-2 w-full justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <LifeBuoy className="w-4 h-4" />
                        <div className="text-left">
                          <div className="font-bold">1. Hỗ trợ</div>
                          <div className="text-[10px] opacity-80 font-normal">Gửi yêu cầu trợ giúp & báo lỗi</div>
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
                    </a>
                    <a
                      href="https://docs.google.com/forms/d/e/1FAIpQLScYUtABENhAx_bXJ7dyRjOy0me4gN6890BPGrMukeOmAW-RzQ/viewform?usp=publish-editor"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="glass-btn alg-btn-green p-2.5 text-xs gap-2 w-full justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <Share2 className="w-4 h-4" />
                        <div className="text-left">
                          <div className="font-bold">2. Chia sẻ</div>
                          <div className="text-[10px] opacity-80 font-normal">Đóng góp đề thi & tài liệu mới</div>
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
                    </a>
                    <a
                      href="https://zaloapp.com/qr/p/1s3zrzv9p5emk?src=qr"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="glass-btn p-2.5 text-xs gap-2 w-full justify-between !bg-[#0068FF]/20 hover:!bg-[#0068FF]/30 !border-[#0068FF]/40 text-[#0055D4] dark:text-sky-300"
                    >
                      <div className="flex items-center gap-2.5">
                        <MessageCircle className="w-4 h-4 text-[#0068FF] dark:text-sky-400" />
                        <div className="text-left">
                          <div className="font-bold">3. Hỗ trợ Zalo</div>
                          <div className="text-[10px] opacity-80 font-normal">Nhắn tin & hỗ trợ nhanh qua Zalo</div>
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
                    </a>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStudioModalOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="col-span-2 glass-btn alg-btn-blue p-2.5 text-xs gap-2 font-bold justify-center"
              >
                <Sliders className="w-4 h-4 text-cyan-300" />
                <span>LGS (Cài đặt kính & Đổi màu)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  loadLibraryData(true);
                  setMobileMenuOpen(false);
                }}
                disabled={isLoading}
                className="glass-btn alg-btn-green p-2.5 text-xs gap-2 col-span-2"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Làm mới dữ liệu
              </button>
            </div>
          )}
        </header>

        {/* =====================================================================
            DROPDOWN HỖ TRỢ VÀ CHIA SẺ (PORTAL ĐỘC LẬP TRÊN DOCUMENT.BODY)
            Được render qua createPortal để hoàn toàn tách rời khỏi flex layout của Header/Nav.
            Không bao giờ làm phình to, kéo dãn chiều cao hay méo mó thấu kính Liquid Glass!
        ===================================================================== */}
        {supportDropdownOpen && dropdownCoords && typeof document !== 'undefined' && createPortal(
          <div
            ref={supportDropdownRef}
            data-liquid-ignore="true"
            className="fixed z-[99999] w-80 p-2.5 rounded-2xl alg-surface backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-white/80 dark:border-white/20 shadow-2xl shadow-blue-950/40 animate-in fade-in slide-in-from-top-2 duration-150 select-none pointer-events-auto"
            style={{
              position: 'fixed',
              top: `${dropdownCoords.top}px`,
              left: `${dropdownCoords.left}px`,
              transform: 'translateX(-50%)',
            }}
            role="menu"
          >
            <div className="px-3 py-1.5 border-b border-white/60 dark:border-white/10 mb-2 flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Hỗ trợ & Đóng góp EPU
              </span>
              <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Forms & Zalo
              </span>
            </div>

            <div className="space-y-1.5">
              {/* Mục phụ 1: Hỗ trợ */}
              <a
                href="https://docs.google.com/forms/d/e/1FAIpQLSdcWoDpw6jqc_y0xtUTyw3ql2yr-O8fn74F9uPpNTahciNZxw/viewform?usp=dialog"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSupportDropdownOpen(false)}
                className="group flex items-center justify-between p-2.5 rounded-xl bg-white/50 dark:bg-white/5 hover:bg-[#007AFF]/15 dark:hover:bg-[#007AFF]/25 border border-white/60 dark:border-white/10 hover:border-[#007AFF]/40 transition-all duration-150 shadow-sm"
                role="menuitem"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-blue-500/15 text-blue-600 dark:text-cyan-300 group-hover:scale-110 group-hover:bg-[#007AFF] group-hover:text-white transition-all">
                    <LifeBuoy className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-[#007AFF] dark:group-hover:text-cyan-300 transition-colors">
                      Hỗ trợ
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      Gửi yêu cầu trợ giúp & giải đáp thắc mắc
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#007AFF] dark:group-hover:text-cyan-300 transition-colors shrink-0" />
              </a>

              {/* Mục phụ 2: Chia sẻ */}
              <a
                href="https://docs.google.com/forms/d/e/1FAIpQLScYUtABENhAx_bXJ7dyRjOy0me4gN6890BPGrMukeOmAW-RzQ/viewform?usp=publish-editor"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSupportDropdownOpen(false)}
                className="group flex items-center justify-between p-2.5 rounded-xl bg-white/50 dark:bg-white/5 hover:bg-emerald-500/15 dark:hover:bg-emerald-500/25 border border-white/60 dark:border-white/10 hover:border-emerald-500/40 transition-all duration-150 shadow-sm"
                role="menuitem"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 group-hover:scale-110 group-hover:bg-emerald-500 group-hover:text-white transition-all">
                    <Share2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                      Chia sẻ
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      Đóng góp đề thi, tài liệu & đề cương mới
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500 dark:group-hover:text-emerald-300 transition-colors shrink-0" />
              </a>

              {/* Mục phụ 3: Hỗ trợ Zalo */}
              <a
                href="https://zaloapp.com/qr/p/1s3zrzv9p5emk?src=qr"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSupportDropdownOpen(false)}
                className="group flex items-center justify-between p-2.5 rounded-xl bg-white/50 dark:bg-white/5 hover:bg-[#0068FF]/15 dark:hover:bg-[#0068FF]/25 border border-white/60 dark:border-white/10 hover:border-[#0068FF]/40 transition-all duration-150 shadow-sm"
                role="menuitem"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-[#0068FF]/15 text-[#0068FF] dark:text-sky-300 group-hover:scale-110 group-hover:bg-[#0068FF] group-hover:text-white transition-all">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-[#0068FF] dark:group-hover:text-sky-300 transition-colors">
                      Hỗ trợ Zalo
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      Nhắn tin giải đáp & kết nối trực tiếp qua Zalo
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0068FF] dark:group-hover:text-sky-300 transition-colors shrink-0" />
              </a>
            </div>
          </div>,
          document.body
        )}

        {/* =====================================================================
            DROPDOWN THÔNG BÁO CẬP NHẬT THÔNG TIN (PORTAL ĐỘC LẬP TRÊN DOCUMENT.BODY)
        ===================================================================== */}
        {notificationDropdownOpen && notificationCoords && typeof document !== 'undefined' && createPortal(
          <div
            ref={notificationDropdownRef}
            data-liquid-ignore="true"
            className="fixed z-[99999] w-88 max-w-[92vw] sm:w-96 p-3 rounded-2xl alg-surface backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-white/80 dark:border-white/20 shadow-2xl shadow-blue-950/40 animate-in fade-in slide-in-from-top-2 duration-150 select-none pointer-events-auto"
            style={{
              position: 'fixed',
              top: `${notificationCoords.top}px`,
              left: `${notificationCoords.left}px`,
              transform: 'translateX(-50%)',
            }}
            role="menu"
          >
            <div className="px-3 py-2 border-b border-white/60 dark:border-white/10 mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Cập Nhật Thông Tin ({updatesList.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('updates');
                  setNotificationDropdownOpen(false);
                }}
                className="text-[11px] font-bold text-[#007AFF] dark:text-cyan-300 hover:underline"
              >
                Xem chi tiết
              </button>
            </div>

            <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
              {updatesList.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-white/50 dark:bg-white/5 border border-white/60 dark:border-white/10 hover:border-[#007AFF]/30 transition-all text-left"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                        item.badgeColor === 'emerald'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                          : item.badgeColor === 'purple'
                          ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30'
                          : item.badgeColor === 'amber'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                          : 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30'
                      }`}
                    >
                      {item.badge}
                    </span>
                    <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300 font-semibold flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3 text-[#0066CC] dark:text-cyan-300" />
                      {item.timestamp}
                    </span>
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white leading-snug mb-1">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                  {item.link && (
                    <div className="mt-2 pt-2 border-t border-white/40 dark:border-white/10 flex flex-wrap items-center justify-between gap-1.5">
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setNotificationDropdownOpen(false)}
                        className="text-[11px] font-bold text-[#007AFF] dark:text-cyan-300 hover:underline inline-flex items-center gap-1"
                      >
                        <span>{item.linkText || 'Xem liên kết'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {item.secondaryLink && (
                        <a
                          href={item.secondaryLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setNotificationDropdownOpen(false)}
                          className="text-[11px] font-bold text-amber-600 dark:text-amber-300 hover:underline inline-flex items-center gap-1"
                        >
                          <span>{item.secondaryLinkText || 'Liên kết 2'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-2.5 pt-2 border-t border-white/60 dark:border-white/10 text-center">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('updates');
                  setNotificationDropdownOpen(false);
                }}
                className="w-full glass-btn alg-btn-blue py-2 text-xs font-bold justify-center"
              >
                Mở trang Bản tin cập nhật chi tiết
              </button>
            </div>
          </div>,
          document.body
        )}

        {/* =====================================================================
            MAIN CONTENT CONTAINER (CỐ ĐỊNH PADDING-TOP ĐỂ TAB BAR KHÔNG CHE NỘI DUNG)
        ===================================================================== */}
        <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-24">
          {/* ===================================================================
              B. HERO SECTION — THIẾT KẾ CÂN ĐỐI, HIỆN ĐẠI & TINH TẾ
          =================================================================== */}
          {activeTab !== 'not-found' && (
            <section className="pt-6 pb-8 md:pt-9 md:pb-11">
              <div className="alg-surface p-6 sm:p-10 lg:p-14 relative overflow-hidden">
                <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center">
                  {/* Biểu tượng nhỏ cân đối + Đồng hồ thời gian thực */}
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/60 dark:bg-white/10 border border-white/70 dark:border-white/15 backdrop-blur-md text-slate-800 dark:text-slate-200 text-xs font-semibold mb-5 shadow-sm">
                    <div className="w-5 h-5 rounded-full bg-white dark:bg-white/95 p-0.5 shadow-sm flex items-center justify-center overflow-hidden shrink-0">
                      <img
                        src="/images/logo-transparent.png"
                        alt="Logo"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/images/logo.jpg';
                        }}
                      />
                    </div>
                    <span className="font-extrabold text-slate-950 dark:text-white">MH HUB</span>
                    <span className="text-slate-400 dark:text-slate-500 font-bold">•</span>
                    <span className="text-[11px] font-mono font-bold text-slate-800 dark:text-slate-200">
                      {currentTime}
                    </span>
                  </div>

                  {/* Tiêu đề chính cân đối, hiện đại, không ngắt chữ vụn vặt */}
                  <h1
                    className="font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.18] mb-5 max-w-2xl mx-auto"
                    style={{ fontSize: 'clamp(2.15rem, 4.2vw, 3.4rem)' }}
                  >
                    <span className="inline-block">Tra Cứu</span>{' '}
                    <span className="inline-block text-[#0070D2] dark:text-[#38BDF8]">
                      Tài Liệu EPU
                    </span>
                  </h1>

                  {/* Mô tả ngắn căn giữa, độ rộng 650-740px dễ đọc */}
                  <p className="text-sm sm:text-base md:text-[17px] text-slate-900 dark:text-slate-100 font-medium leading-relaxed mb-7 max-w-[740px] mx-auto text-balance">
                    Thư viện tập trung các đường link học tập, giáo trình đại cương, tài liệu chuyên ngành, bài giảng,
                    đề thi và công cụ nghiên cứu hỗ trợ sinh viên học tập và ôn thi hiệu quả.
                  </p>

                  {/* Thanh tìm kiếm tài liệu Capsule iOS Liquid Glass căn giữa — Hoạt ảnh biến hình (Hình tròn -> Thanh dài) */}
                  <div className="w-full max-w-2xl mx-auto mb-6 relative z-20 flex justify-center items-center min-h-[58px]">
                    <div
                      onClick={() => {
                        if (!isSearchExpanded) {
                          setIsSearchExpanded(true);
                          setTimeout(() => searchInputRef.current?.focus(), 280);
                        }
                      }}
                      style={{ borderRadius: '9999px' }}
                      className={`alg-surface ios-search-capsule liquidgl-search-lens flex items-center select-none overflow-hidden ${
                        isSearchExpanded
                          ? 'w-full max-w-2xl px-4 sm:px-5 py-2.5 sm:py-3 shadow-md focus-within:ring-2 focus-within:ring-[#007AFF]/60 dark:focus-within:ring-cyan-400/60 focus-within:border-white'
                          : 'w-[56px] h-[56px] max-w-[56px] justify-center cursor-pointer liquid-search-circle-pulsing shadow-lg hover:scale-105 active:scale-95'
                      }`}
                      title={!isSearchExpanded ? 'Nhấn để mở rộng thanh tìm kiếm Liquid Glass' : undefined}
                    >
                      {/* Biểu tượng Kính lúp Search (Tâm điểm hình tròn kính lỏng) */}
                      <div
                        className={`flex items-center justify-center shrink-0 transition-all duration-300 ${
                          isSearchExpanded
                            ? 'mr-3 text-[#0066CC] dark:text-cyan-300 pointer-events-none'
                            : 'text-[#0066CC] dark:text-cyan-300'
                        }`}
                      >
                        <Search className={`${isSearchExpanded ? 'w-5 h-5' : 'w-6 h-6 animate-pulse'}`} />
                      </div>

                      {/* Phần ruột thanh tìm kiếm: hiện dần và trượt nhẹ khi mở rộng */}
                      <div
                        className={`flex items-center w-full min-w-0 transition-all duration-400 ${
                          isSearchExpanded
                            ? 'opacity-100 translate-x-0 pointer-events-auto delay-150'
                            : 'opacity-0 -translate-x-3 pointer-events-none w-0 overflow-hidden'
                        }`}
                      >
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            if (activeTab !== 'library' && activeTab !== 'favorites') {
                              setActiveTab('library');
                            }
                          }}
                          placeholder="Tìm theo tên tài liệu, môn học (vd: 'tự động hóa', 'giải tích', 'MIT', 'PLC')..."
                          className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-950 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-300 focus:outline-none"
                          aria-label="Tìm kiếm tài liệu học tập"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSearchQuery('');
                              searchInputRef.current?.focus();
                            }}
                            className="glass-btn p-1.5 mr-2 shrink-0"
                            title="Xóa từ khóa tìm kiếm"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}

                        {/* Nút xem lại animation biến hình từ hình tròn thành thanh dài */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerSearchMorph();
                          }}
                          className="glass-btn p-1.5 mr-2 shrink-0 hidden sm:inline-flex opacity-75 hover:opacity-100"
                          title="Phát lại hoạt ảnh biến hình (Hình tròn giữa màn hình → Thanh tìm kiếm dài)"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            scrollToCatalog();
                          }}
                          className="glass-btn alg-btn-blue hidden sm:inline-flex gap-1.5 px-5 py-2 text-xs shrink-0 font-semibold"
                        >
                          Tìm ngay
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Các nút truy cập nhanh căn giữa cân đối */}
                  <div className="flex flex-wrap items-center justify-center gap-2.5 mb-8 w-full max-w-3xl mx-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('library');
                        setOnlyFeatured((prev) => !prev);
                        setOnlyNew(false);
                      }}
                      className={`glass-btn px-4 py-2 text-xs gap-1.5 ${
                        onlyFeatured ? 'alg-btn-orange' : ''
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      <span>Đã ghim lên đầu ({realStats.totalFeatured})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('library');
                        setOnlyNew((prev) => !prev);
                        setOnlyFeatured(false);
                      }}
                      className={`glass-btn px-4 py-2 text-xs gap-1.5 ${
                        onlyNew ? 'alg-btn-blue' : ''
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Tài liệu mới thêm</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('library');
                        setStatusFilter((prev) => (prev === 'active' ? 'all' : 'active'));
                        setOnlyFeatured(false);
                        setOnlyNew(false);
                      }}
                      className={`glass-btn px-4 py-2 text-xs gap-1.5 ${
                        statusFilter === 'active' ? 'alg-btn-green' : ''
                      }`}
                      title="Lọc chỉ tài liệu đang hoạt động"
                    >
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                      </span>
                      <span>Hoạt động ({realStats.totalActive})</span>
                    </button>

                    {realStats.totalInactive > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('library');
                          setStatusFilter((prev) => (prev === 'inactive' ? 'all' : 'inactive'));
                          setOnlyFeatured(false);
                          setOnlyNew(false);
                        }}
                        className={`glass-btn px-4 py-2 text-xs gap-1.5 ${
                          statusFilter === 'inactive' ? 'alg-btn-rose' : ''
                        }`}
                        title="Lọc tài liệu tạm ngừng hoạt động"
                      >
                        <span className="inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                        <span>Không hoạt động ({realStats.totalInactive})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setStudioModalOpen(true)}
                      className="glass-btn alg-btn-blue px-4 py-2 text-xs gap-1.5 font-bold shadow-sm"
                    >
                      <Sliders className="w-3.5 h-3.5 text-cyan-300" />
                      <span>LGS</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => loadLibraryData(true)}
                      disabled={isLoading}
                      className="glass-btn alg-btn-green px-4 py-2 text-xs gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Làm mới dữ liệu</span>
                    </button>
                  </div>

                  {/* Số liệu thống kê trực quan căn giữa chuẩn */}
                  <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-7 border-t border-white/50 dark:border-white/10 w-full text-center">
                    <div className="alg-surface p-4 rounded-[20px] flex flex-col items-center justify-center text-center transition-all duration-300 hover:shadow-lg">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 mb-1">
                        <BookOpen className="w-4 h-4 text-[#0066CC] dark:text-cyan-300 shrink-0" />
                        <span>Tổng số tài liệu</span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white my-0.5">
                        {realStats.totalDocuments}
                      </div>
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Tài liệu trực tuyến
                      </div>
                    </div>

                    <div className="alg-surface p-4 rounded-[20px] flex flex-col items-center justify-center text-center transition-all duration-300 hover:shadow-lg">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 mb-1">
                        <Layers className="w-4 h-4 text-purple-700 dark:text-purple-300 shrink-0" />
                        <span>Danh mục học tập</span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white my-0.5">
                        {realStats.totalCategories}
                      </div>
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Chuyên đề & học phần
                      </div>
                    </div>

                    <div className="alg-surface p-4 rounded-[20px] flex flex-col items-center justify-center text-center transition-all duration-300 hover:shadow-lg">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 mb-1">
                        <Globe className="w-4 h-4 text-[#0066CC] dark:text-cyan-300 shrink-0" />
                        <span>Nguồn học tập uy tín</span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white my-0.5">
                        {realStats.totalSources}
                      </div>
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Cổng ôn thi học thuật
                      </div>
                    </div>

                    <div className="alg-surface p-4 rounded-[20px] flex flex-col items-center justify-center text-center transition-all duration-300 hover:shadow-lg">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 mb-1">
                        <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>Đã lưu Yêu thích</span>
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white my-0.5">
                        {realStats.totalFavorites}
                      </div>
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Bộ sưu tập cá nhân
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Thông báo lỗi tải lại dữ liệu khi đang giữ dữ liệu cũ hợp lệ trước đó */}
          {loadError && allDocuments.length > 0 && (
            <div className="mb-8 alg-surface p-5 border-rose-400">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm space-y-1">
                    <p className="font-extrabold text-rose-700 dark:text-rose-300">
                      Lần tải dữ liệu mới thất bại (đang hiển thị dữ liệu hợp lệ đã tải trước đó):
                    </p>
                    <p className="font-medium text-slate-800 dark:text-slate-200">{loadError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => loadLibraryData(true)}
                  disabled={isLoading}
                  className="glass-btn alg-btn-orange px-4 py-2 text-xs gap-1.5 shrink-0 self-start sm:self-center"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>Thử lại</span>
                </button>
              </div>
            </div>
          )}

          {/* Cảnh báo nếu phát hiện mục JSON bị sai định dạng */}
          {dataWarnings.length > 0 && (
            <div className="mb-8 alg-surface p-4 border-amber-300">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-bold text-sm">
                    Hệ thống bảo vệ dữ liệu đã bỏ qua {dataWarnings.length} mục không hợp lệ để giữ giao diện hoạt động
                    an toàn:
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {dataWarnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              TAB 1 & 2: THƯ VIỆN TÀI LIỆU & DANH SÁCH YÊU THÍCH
          =================================================================== */}
          {(activeTab === 'library' || activeTab === 'favorites') && (
            <div ref={catalogSectionRef} className="space-y-7">
              {/* C. DANH MỤC TÀI LIỆU (CAPSULE LIQUID TABS TỰ ĐỘNG TỪ categories.json) */}
              <section aria-label="Danh mục tài liệu" className="alg-surface liquidgl-filter-lens p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                      <Layers className="w-5 h-5 text-[#0066CC] dark:text-cyan-300" />
                      <span>Danh Mục Tài Liệu Học Tập</span>
                    </h2>
                  </div>

                  {selectedCategory !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className="glass-btn self-start sm:self-auto px-3.5 py-1.5 text-xs gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Xem tất cả danh mục</span>
                    </button>
                  )}
                </div>

                {/* Dải nút chọn Danh mục kiểu Capsule Liquid Button */}
                <div className="flex items-center gap-2.5 overflow-x-auto pb-2 pt-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`glass-btn shrink-0 px-4 py-2.5 text-xs gap-2 font-semibold ${
                      selectedCategory === 'all' ? 'glass-btn-active' : ''
                    }`}
                  >
                    <Compass className="w-4 h-4" />
                    <span>Tất cả tài liệu</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-black/10 dark:bg-white/20 text-slate-900 dark:text-white">
                      {categoryDocCounts.all || 0}
                    </span>
                  </button>

                  {allCategories.map((cat) => {
                    const isSelected = selectedCategory === cat.id;
                    const count = categoryDocCounts[cat.id] || 0;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(isSelected ? 'all' : cat.id)}
                        className={`glass-btn shrink-0 px-4 py-2.5 text-xs gap-2 font-semibold ${
                          isSelected ? 'glass-btn-active' : ''
                        }`}
                        title={cat.description}
                      >
                        <DynamicIcon name={cat.icon} className="w-4 h-4" />
                        <span>{cat.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-black/10 dark:bg-white/20 text-slate-900 dark:text-white">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* E. THANH BỘ LỌC TAG, SẮP XẾP & CHẾ ĐỘ XEM LƯỚI/DANH SÁCH */}
              <section className="alg-surface liquidgl-filter-lens p-4 sm:p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                      {activeTab === 'favorites' ? '❤️ Tài liệu Yêu thích:' : '📚 Đang hiển thị:'}{' '}
                      <span className="text-[#0055B3] dark:text-cyan-300">{filteredDocuments.length}</span> /{' '}
                      {allDocuments.length} tài liệu
                    </span>

                    {(selectedCategory !== 'all' ||
                      selectedTag !== 'all' ||
                      searchQuery.trim() !== '' ||
                      onlyFeatured ||
                      onlyNew ||
                      statusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="glass-btn alg-btn-orange px-3.5 py-1.5 text-xs gap-1 font-semibold"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Xóa bộ lọc</span>
                      </button>
                    )}
                  </div>

                  {/* Bộ chọn Sắp xếp, Làm mới dữ liệu & Chế độ xem Lưới / Danh sách */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => loadLibraryData(true)}
                      disabled={isLoading}
                      className="glass-btn alg-btn-green px-3.5 py-1.5 text-xs gap-1.5 font-semibold"
                      title="Tải lại dữ liệu từ public/data/documents.json và categories.json"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Làm mới dữ liệu</span>
                    </button>

                    <div className="glass-btn px-3.5 py-1.5 gap-2">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#0066CC] dark:text-cyan-300" />
                      <label htmlFor="sort-select" className="text-xs font-bold text-slate-900 dark:text-white">
                        Sắp xếp:
                      </label>
                      <select
                        id="sort-select"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="bg-transparent text-xs font-extrabold text-slate-950 dark:text-white focus:outline-none cursor-pointer"
                      >
                        <option value="order" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white font-semibold">
                          Thứ tự ưu tiên (Ghim &amp; Order)
                        </option>
                        <option value="featured" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white font-semibold">
                          Tài liệu Nổi bật lên đầu
                        </option>
                        <option value="newest" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white font-semibold">
                          Mới cập nhật nhất
                        </option>
                        <option value="title-asc" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white font-semibold">
                          Tên tài liệu (A → Z)
                        </option>
                        <option value="title-desc" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white font-semibold">
                          Tên tài liệu (Z → A)
                        </option>
                      </select>
                    </div>

                    <div className="inline-flex items-center gap-1.5" role="group" aria-label="Chế độ hiển thị">
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        className={`glass-btn p-2.5 ${viewMode === 'grid' ? 'glass-btn-active' : ''}`}
                        title="Chế độ xem dạng Lưới (Grid)"
                        aria-label="Xem dạng lưới"
                      >
                        <Grid className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        className={`glass-btn p-2.5 ${viewMode === 'list' ? 'glass-btn-active' : ''}`}
                        title="Chế độ xem dạng Danh sách (List)"
                        aria-label="Xem dạng danh sách"
                      >
                        <ListIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Dải lọc nhanh theo Tag phổ biến */}
                {realStats.popularTags.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pt-3 border-t border-white/50 dark:border-white/15 no-scrollbar">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1 shrink-0 mr-1">
                      <Tag className="w-3.5 h-3.5 text-[#0066CC] dark:text-cyan-300" /> Nhãn:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTag('all')}
                      className={`glass-btn shrink-0 px-3.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-200 ${
                        selectedTag === 'all' ? 'glass-btn-active' : ''
                      }`}
                    >
                      Tất cả tag
                    </button>
                    {realStats.popularTags.slice(0, 14).map(({ tag }) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(selectedTag === tag ? 'all' : tag)}
                        className={`glass-btn shrink-0 px-3.5 py-1 text-[11px] font-bold text-slate-800 dark:text-slate-200 ${
                          selectedTag === tag ? 'glass-btn-active' : ''
                        }`}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* D. DANH SÁCH TÀI LIỆU (CARDS KÍNH TRONG SUỐT KHÚC XẠ ÁNH SÁNG) */}
              {isLoading && allDocuments.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="alg-surface p-6 animate-pulse space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="w-12 h-12 rounded-2xl bg-white/50 dark:bg-white/10" />
                        <div className="w-24 h-6 rounded-full bg-white/50 dark:bg-white/10" />
                      </div>
                      <div className="h-5 w-3/4 rounded-lg bg-white/50 dark:bg-white/10" />
                      <div className="space-y-2">
                        <div className="h-3.5 w-full rounded bg-white/40 dark:bg-white/5" />
                        <div className="h-3.5 w-5/6 rounded bg-white/40 dark:bg-white/5" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : loadError && allDocuments.length === 0 ? (
                <div className="alg-surface p-10 text-center max-w-xl mx-auto space-y-4">
                  <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
                  <h3 className="text-lg sm:text-xl font-extrabold">Không thể tải dữ liệu từ file JSON</h3>
                  <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                    {loadError}
                  </p>
                  <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">
                    Hãy kiểm tra hai file nguồn <code className="font-mono font-bold">public/data/documents.json</code>{' '}
                    và <code className="font-mono font-bold">public/data/categories.json</code> rồi nhấn nút bên dưới.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => loadLibraryData(true)}
                      disabled={isLoading}
                      className="glass-btn alg-btn-orange px-5 py-2.5 text-xs gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Thử lại</span>
                    </button>
                  </div>
                </div>
              ) : filteredDocuments.length === 0 ? (
                <div className="alg-surface p-12 text-center max-w-2xl mx-auto my-4">
                  <div className="w-16 h-16 rounded-full alg-surface flex items-center justify-center mx-auto mb-4 text-[#0066CC] dark:text-cyan-300">
                    <Search className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-extrabold mb-2">
                    {allDocuments.length === 0
                      ? 'Kho tài liệu hiện đang trống'
                      : activeTab === 'favorites'
                      ? 'Bạn chưa lưu tài liệu yêu thích nào phù hợp'
                      : 'Không tìm thấy tài liệu phù hợp'}
                  </h3>
                  <p className="text-sm text-slate-800 dark:text-slate-200 font-medium mb-6 max-w-md mx-auto">
                    {allDocuments.length === 0
                      ? 'Hiện tại chưa có tài liệu nào. Bạn có thể mở file public/data/documents.json để dán danh sách tài liệu hoặc link web của mình vào.'
                      : searchQuery
                      ? `Không có tài liệu nào khớp với từ khóa "${searchQuery}". Hãy thử tìm bằng từ khóa ngắn hơn hoặc tiếng Việt không dấu.`
                      : 'Chưa có tài liệu nào trong bộ lọc danh mục/nhãn hiện tại.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {allDocuments.length > 0 && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="glass-btn alg-btn-blue px-5 py-2.5 text-xs"
                      >
                        Khôi phục toàn bộ danh sách ({allDocuments.length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => loadLibraryData(true)}
                      disabled={isLoading}
                      className="glass-btn alg-btn-green px-5 py-2.5 text-xs gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Làm mới dữ liệu</span>
                    </button>
                  </div>
                </div>
              ) : viewMode === 'grid' ? (
                /* LƯỚI CARD LIQUID GLASS TRONG SUỐT */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDocuments.map((doc, idx) => {
                    const cat = categoryMap.get(doc.category);
                    const colorStyle = getColorStyle(cat?.color);
                    const isFav = favoriteIds.includes(doc.id);
                    const domain = extractHostname(doc.url);

                    return (
                      <article
                        key={doc.id}
                        onClick={() => handleOpenDocument(doc)}
                        onMouseMove={handleCardPointerMove}
                        onMouseLeave={handleCardPointerLeave}
                        style={{ animationDelay: `${Math.min(idx * 35, 240)}ms` }}
                        className={`group alg-surface alg-card liquidgl-card-lens ${
                          doc.featured ? "liquidgl-featured-lens ring-2 ring-[#007AFF]/60" : ""
                        } ${
                          doc.active === false ? "opacity-85 hover:opacity-100 ring-1 ring-rose-500/30" : ""
                        } p-6 flex flex-col justify-between`}
                      >
                        <div>
                          {/* Hàng đầu: Icon thấu kính + Nhãn Trạng thái + Nhãn Ghim / Mới + Nút Yêu thích */}
                          <div className="flex items-start justify-between gap-3 mb-4">
                            <div
                              className={`w-13 h-13 p-3 rounded-2xl bg-gradient-to-br ${colorStyle.iconBox} border flex items-center justify-center shrink-0 shadow-md group-hover:scale-110 transition-transform duration-300 backdrop-blur-md`}
                            >
                              <DynamicIcon name={doc.icon} className="w-6 h-6" />
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {/* Trạng thái Hoạt động / Không hoạt động */}
                              {doc.active !== false ? (
                                <span
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-950 dark:text-emerald-200 border border-emerald-500/40 backdrop-blur-md shadow-sm"
                                  title="Trạng thái: Đang hoạt động"
                                >
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                  </span>
                                  Hoạt động
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-950 dark:text-rose-200 border border-rose-500/40 backdrop-blur-md shadow-sm"
                                  title="Trạng thái: Không hoạt động / Đang bảo trì"
                                >
                                  <span className="inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                                  Không hoạt động
                                </span>
                              )}

                              {doc.featured && (
                                <span
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-[#FF8D28]/25 text-amber-950 dark:text-amber-200 border border-white/75 backdrop-blur-md"
                                  title="Tài liệu được ghim nổi bật"
                                >
                                  <Pin className="w-3 h-3" />
                                  Ghim
                                </span>
                              )}
                              {doc.isNew && (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold bg-[#0088FF]/25 text-[#004494] dark:text-cyan-200 border border-white/75 backdrop-blur-md">
                                  <Sparkles className="w-3 h-3" />
                                  Mới
                                </span>
                              )}
                              {isPdfDocument(doc) && (
                                <span
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-black bg-rose-500/25 text-rose-700 dark:text-rose-200 border border-rose-400/50 backdrop-blur-md shadow-sm"
                                  title="Tài liệu định dạng PDF"
                                >
                                  <FileText className="w-3 h-3 text-rose-500 dark:text-rose-300" />
                                  PDF
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => toggleFavorite(doc, e)}
                                className={`glass-btn p-2 ${isFav ? 'alg-btn-orange' : ''}`}
                                title={isFav ? 'Bỏ yêu thích' : 'Lưu vào yêu thích'}
                                aria-label={isFav ? 'Bỏ yêu thích' : 'Lưu vào yêu thích'}
                              >
                                <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                              </button>
                            </div>
                          </div>

                          {/* Nhãn Danh mục & Tên miền nguồn */}
                          <div className="flex flex-wrap items-center gap-2 mb-2.5">
                            <span
                              className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] font-bold border backdrop-blur-sm ${colorStyle.badge}`}
                            >
                              {cat ? cat.name : `Danh mục: ${doc.category}`}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-900 dark:text-slate-200 font-mono">
                              <Globe className="w-3 h-3 text-[#0066CC] dark:text-cyan-300" />
                              {domain}
                            </span>
                          </div>

                          {/* Tên tài liệu */}
                          <h3 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white group-hover:text-[#0066CC] dark:group-hover:text-cyan-300 transition-colors leading-snug mb-2">
                            {doc.title}
                          </h3>

                          {/* Mô tả ngắn */}
                          <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed line-clamp-3 mb-4">
                            {doc.description}
                          </p>
                        </div>

                        <div className="pt-3.5 border-t border-white/55 dark:border-white/15 space-y-3">
                          {/* Danh sách Tags */}
                          {doc.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {doc.tags.map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedTag(selectedTag === tag ? 'all' : tag);
                                  }}
                                  className="glass-btn px-2.5 py-0.5 text-[11px] font-bold text-slate-800 dark:text-slate-200"
                                >
                                  #{tag}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Cụm nút thao tác (Phân loại PDF hoặc Web thông thường) */}
                          {isPdfDocument(doc) ? (
                            <div className="space-y-2 pt-1">
                              <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-mono">
                                  <FileText className="w-3 h-3" />
                                  PDF {doc.fileSize ? `• ${doc.fileSize}` : ''} {doc.pages ? `• ${doc.pages} trang` : ''}
                                </span>
                                <span className="text-slate-700 dark:text-slate-300">
                                  ID: <code className="font-mono">{doc.id}</code>
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 pt-0.5">
                                {/* Nút 1: Xem PDF (Mở modal Iframe bên trong website) */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handlePreviewPdf(doc);
                                  }}
                                  className="flex-1 glass-btn alg-btn-blue px-3 py-2 text-xs font-bold gap-1.5 justify-center shadow-md hover:scale-[1.02] active:scale-[0.98] transition"
                                  title="Xem PDF trực tiếp bằng trình đọc nội bộ website"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Xem PDF</span>
                                </button>

                                {/* Nút 2: Mở trên tab mới Chrome */}
                                <a
                                  href={resolveDocumentUrl(doc.url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    recordDocumentVisit(doc);
                                  }}
                                  className="glass-btn px-2.5 py-2 text-xs font-bold gap-1 text-slate-800 dark:text-slate-200 hover:text-[#0066CC] dark:hover:text-cyan-300"
                                  title="Mở file PDF trên tab mới của Chrome"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Mở tab mới</span>
                                </a>

                                {/* Nút 3: Sao chép liên kết */}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopyDocumentLink(doc);
                                  }}
                                  className="glass-btn p-2 text-slate-800 dark:text-slate-200 hover:text-[#0066CC] dark:hover:text-cyan-300"
                                  title="Sao chép đường link PDF công khai (sử dụng domain thật đã deploy)"
                                  aria-label="Sao chép link PDF"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                                ID: <code className="font-mono font-bold">{doc.id}</code>
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCopyDocumentLink(doc);
                                  }}
                                  className="glass-btn p-2 text-slate-800 dark:text-slate-200 hover:text-[#0066CC] dark:hover:text-cyan-300"
                                  title="Sao chép liên kết tài liệu"
                                  aria-label="Sao chép link"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <a
                                  href={resolveDocumentUrl(doc.url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenDocument(doc);
                                  }}
                                  className={`glass-btn gap-1.5 px-4 py-2 text-xs ${
                                    doc.active !== false ? 'alg-btn-blue' : 'alg-btn-rose'
                                  }`}
                                >
                                  <span>
                                    {doc.active === false
                                      ? 'Mở (Tạm ngưng)'
                                      : doc.format === 'ppt'
                                      ? 'Tải bài giảng (.PPT)'
                                      : 'Mở tài liệu'}
                                  </span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                /* CHẾ ĐỘ XEM DANH SÁCH (LIST VIEW) */
                <div className="space-y-3.5">
                  {filteredDocuments.map((doc, idx) => {
                    const cat = categoryMap.get(doc.category);
                    const colorStyle = getColorStyle(cat?.color);
                    const isFav = favoriteIds.includes(doc.id);
                    const domain = extractHostname(doc.url);

                    return (
                      <article
                        key={doc.id}
                        onClick={() => handleOpenDocument(doc)}
                        onMouseMove={handleCardPointerMove}
                        onMouseLeave={handleCardPointerLeave}
                        style={{ animationDelay: `${Math.min(idx * 30, 210)}ms` }}
                        className={`group alg-surface alg-card liquidgl-card-lens ${
                          doc.featured ? "liquidgl-featured-lens ring-2 ring-[#007AFF]/60" : ""
                        } ${
                          doc.active === false ? "opacity-85 hover:opacity-100 ring-1 ring-rose-500/30" : ""
                        } p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${colorStyle.iconBox} border flex items-center justify-center shrink-0 mt-0.5`}
                          >
                            <DynamicIcon name={doc.icon} className="w-6 h-6" />
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-3 py-0.5 rounded-full text-[11px] font-bold border ${colorStyle.badge}`}
                              >
                                {cat ? cat.name : doc.category}
                              </span>
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-200 font-mono flex items-center gap-1">
                                <Globe className="w-3 h-3 text-[#0066CC] dark:text-cyan-300" />
                                {domain}
                              </span>
                              {/* Trạng thái Hoạt động / Không hoạt động */}
                              {doc.active !== false ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-950 dark:text-emerald-200 border border-emerald-500/40">
                                  <span className="relative flex h-1.5 w-1.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                                  </span>
                                  Hoạt động
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-950 dark:text-rose-200 border border-rose-500/40">
                                  <span className="inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
                                  Không hoạt động
                                </span>
                              )}
                              {doc.featured && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FF8D28]/25 text-amber-950 dark:text-amber-200 border border-white/70">
                                  📌 Ghim
                                </span>
                              )}
                              {doc.isNew && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0088FF]/25 text-[#004494] dark:text-cyan-200 border border-white/70">
                                  ✨ Mới
                                </span>
                              )}
                              {isPdfDocument(doc) && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/25 text-rose-700 dark:text-rose-200 border border-rose-400/50 flex items-center gap-1">
                                  <FileText className="w-3 h-3 text-rose-500 dark:text-rose-300" />
                                  PDF {doc.fileSize ? `• ${doc.fileSize}` : ''}
                                </span>
                              )}
                            </div>

                            <h3 className="text-base font-extrabold text-slate-950 dark:text-white group-hover:text-[#0066CC] dark:group-hover:text-cyan-300 transition">
                              {doc.title}
                            </h3>
                            <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 max-w-3xl leading-relaxed">
                              {doc.description}
                            </p>
                          </div>
                        </div>

                        {/* Cụm nút thao tác cho chế độ Danh sách */}
                        {isPdfDocument(doc) ? (
                          <div className="flex items-center gap-1.5 sm:gap-2 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={(e) => toggleFavorite(doc, e)}
                              className={`glass-btn p-2.5 ${isFav ? 'alg-btn-orange' : ''}`}
                              title={isFav ? 'Bỏ yêu thích' : 'Lưu vào yêu thích'}
                              aria-label="Yêu thích"
                            >
                              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                            </button>

                            {/* Nút Xem PDF */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePreviewPdf(doc);
                              }}
                              className="glass-btn alg-btn-blue gap-1.5 px-3.5 py-2 text-xs font-bold shadow-md hover:scale-105 transition"
                              title="Xem PDF trực tiếp trong website"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Xem PDF</span>
                            </button>

                            {/* Nút Mở tab mới Chrome */}
                            <a
                              href={resolveDocumentUrl(doc.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                e.stopPropagation();
                                recordDocumentVisit(doc);
                              }}
                              className="glass-btn gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-[#0066CC] dark:hover:text-cyan-300"
                              title="Mở PDF trên tab mới của Chrome"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span className="hidden md:inline">Mở tab mới</span>
                            </a>

                            {/* Nút Sao chép liên kết */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyDocumentLink(doc);
                              }}
                              className="glass-btn p-2 text-slate-800 dark:text-slate-200 hover:text-[#0066CC] dark:hover:text-cyan-300"
                              title="Sao chép liên kết PDF công khai"
                              aria-label="Sao chép link PDF"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              type="button"
                              onClick={(e) => toggleFavorite(doc, e)}
                              className={`glass-btn p-2.5 ${isFav ? 'alg-btn-orange' : ''}`}
                              aria-label="Yêu thích"
                            >
                              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopyDocumentLink(doc);
                              }}
                              className="glass-btn p-2 text-slate-800 dark:text-slate-200 hover:text-[#0066CC] dark:hover:text-cyan-300"
                              title="Sao chép liên kết"
                              aria-label="Sao chép link"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <a
                              href={resolveDocumentUrl(doc.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenDocument(doc);
                              }}
                              className={`glass-btn gap-1.5 px-4 py-2.5 text-xs ${
                                doc.active !== false ? 'alg-btn-blue' : 'alg-btn-rose'
                              }`}
                            >
                              <span>
                                {doc.active === false
                                  ? 'Mở (Tạm ngưng)'
                                  : doc.format === 'ppt'
                                  ? 'Tải bài giảng (.PPT)'
                                  : 'Mở tài liệu'}
                              </span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===================================================================
              TAB 3: LỊCH SỬ TÀI LIỆU ĐÃ MỞ GẦN ĐÂY
          =================================================================== */}
          {activeTab === 'recent' && (
            <section className="space-y-6">
              <div className="alg-surface p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/55 dark:border-white/15">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2.5">
                      <Clock className="w-6 h-6 text-[#0066CC] dark:text-cyan-300" />
                      <span>Lịch Sử Tài Liệu Đã Mở</span>
                    </h2>
                    <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 mt-1">
                      Lưu cục bộ trên trình duyệt của bạn bằng LocalStorage để tra cứu lại nhanh khi cần.
                    </p>
                  </div>

                  {historyList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryList([]);
                        addToast('Đã xóa lịch sử truy cập tài liệu', 'info');
                      }}
                      className="glass-btn alg-btn-orange self-start sm:self-auto px-4 py-2 text-xs gap-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Xóa lịch sử</span>
                    </button>
                  )}
                </div>

                {historyList.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <Clock className="w-12 h-12 mx-auto opacity-60" />
                    <p className="text-base font-bold">Chưa có tài liệu nào trong lịch sử truy cập</p>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 max-w-md mx-auto">
                      Khi bạn nhấn vào một card tài liệu hoặc nút &ldquo;Mở tài liệu&rdquo;, đường link sẽ được ghi nhận
                      tại đây để bạn dễ dàng mở lại.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('library')}
                      className="glass-btn alg-btn-blue mt-2 gap-1.5 px-5 py-2.5 text-xs"
                    >
                      Khám phá thư viện ngay
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-white/50 dark:divide-white/10 mt-4">
                    {historyList.map((item) => {
                      const cat = categoryMap.get(item.category);
                      const isPdf = isPdfDocument(item);
                      const fullUrl = resolveDocumentUrl(item.url);
                      return (
                        <div
                          key={`${item.id}-${item.visitedAt}`}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold px-3 py-0.5 rounded-full bg-white/60 dark:bg-white/15">
                                {cat ? cat.name : item.category}
                              </span>
                              {isPdf && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                                  PDF
                                </span>
                              )}
                              <span className="text-xs font-semibold opacity-75">Mở lúc: {item.visitedAt}</span>
                            </div>
                            <h3 className="text-sm sm:text-base font-extrabold">{item.title}</h3>
                            <p className="text-xs text-[#0055B3] dark:text-cyan-300 font-mono truncate max-w-xl">
                              {getPublicShareUrl(item.url)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 self-start sm:self-center">
                            {isPdf && (
                              <button
                                type="button"
                                onClick={() => handlePreviewPdf(item as any)}
                                className="glass-btn alg-btn-blue gap-1.5 px-3.5 py-2 text-xs font-bold"
                                title="Xem PDF trực tiếp trong website"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Xem PDF</span>
                              </button>
                            )}
                            <a
                              href={fullUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="glass-btn gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-[#0066CC] dark:hover:text-cyan-300"
                              title={isPdf ? 'Mở trực tiếp trên Chrome' : 'Mở lại link'}
                            >
                              <span>{isPdf ? 'Mở Chrome' : 'Mở lại link'}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleCopyDocumentLink(item as any)}
                              className="glass-btn p-2 text-slate-800 dark:text-slate-200 hover:text-[#0066CC] dark:hover:text-cyan-300"
                              title="Sao chép liên kết"
                              aria-label="Sao chép link"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ===================================================================
              TAB 4: CẬP NHẬT THÔNG TIN & THÔNG BÁO HỆ THỐNG
          =================================================================== */}
          {activeTab === 'updates' && (
            <section className="space-y-6">
              <div className="alg-surface p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/55 dark:border-white/15">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shadow-lg shadow-amber-500/10">
                      <BellRing className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                          Cập Nhật Thông Tin & Thông Báo
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          {updatesList.length} bản tin
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mt-1">
                        Nhật ký cập nhật tính năng mới, công cụ học tập và tài liệu học phần Đại học Điện Lực (EPU)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setActiveTab('library')}
                      className="glass-btn px-4 py-2 text-xs gap-1.5"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Về Thư viện</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => loadLibraryData(true)}
                      className="glass-btn alg-btn-blue px-4 py-2 text-xs gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Làm mới dữ liệu</span>
                    </button>
                  </div>
                </div>

                {/* Danh sách các bản tin cập nhật */}
                <div className="mt-6 space-y-5">
                  {updatesList.map((update) => (
                    <article
                      key={update.id}
                      className="p-5 sm:p-6 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10 hover:border-[#007AFF]/40 shadow-md transition-all duration-200"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                              update.badgeColor === 'emerald'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                : update.badgeColor === 'purple'
                                ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30'
                                : update.badgeColor === 'amber'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                                : 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30'
                            }`}
                          >
                            <Sparkles className="w-3 h-3" />
                            {update.badge}
                          </span>
                          {update.isNew && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                              Mới
                            </span>
                          )}
                          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            {update.title}
                          </h3>
                        </div>

                        {/* Ngày tháng thời gian cập nhật */}
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/60 dark:bg-black/30 border border-white/70 dark:border-white/15 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                          <Clock className="w-3.5 h-3.5 text-[#0066CC] dark:text-cyan-300" />
                          <span>{update.timestamp}</span>
                        </div>
                      </div>

                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-4">
                        {update.description}
                      </p>

                      {update.highlights && update.highlights.length > 0 && (
                        <div className="p-3.5 rounded-xl bg-white/50 dark:bg-black/20 border border-white/60 dark:border-white/10 mb-4 space-y-1.5">
                          <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-1">
                            Chi tiết nội dung cập nhật:
                          </div>
                          <ul className="space-y-1">
                            {update.highlights.map((hl, i) => (
                              <li key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                                <span className="text-emerald-500 font-bold shrink-0 mt-0.5">•</span>
                                <span>{hl}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Các nút mở liên kết trực tiếp */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-2">
                        {update.link && (
                          <a
                            href={update.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-btn alg-btn-blue px-4 py-2 text-xs gap-1.5 font-bold"
                          >
                            <span>{update.linkText || 'Xem liên kết'}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {update.secondaryLink && (
                          <a
                            href={update.secondaryLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass-btn alg-btn-green px-4 py-2 text-xs gap-1.5 font-bold"
                          >
                            <span>{update.secondaryLinkText || 'Liên kết phụ'}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ===================================================================
              TRANG 404 LIQUID GLASS
          =================================================================== */}
          {activeTab === 'not-found' && (
            <section className="py-16">
              <div className="max-w-xl mx-auto alg-surface p-10 text-center space-y-5">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full alg-surface text-[#0066CC] dark:text-cyan-300 mx-auto">
                  <HelpCircle className="w-10 h-10" />
                </div>
                <div className="text-5xl font-black text-[#0066CC] dark:text-cyan-300">404</div>
                <h2 className="text-2xl font-extrabold">Không tìm thấy khu vực yêu cầu</h2>
                <p className="text-sm font-medium leading-relaxed">
                  Đường dẫn bạn truy cập không tồn tại. Hãy quay về trang chủ <strong>MH HUB</strong> để tiếp tục
                  tra cứu kho tài liệu học tập nhé!
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('library')}
                    className="glass-btn alg-btn-blue px-6 py-3 text-xs"
                  >
                    Quay về Trang chủ Thư viện
                  </button>
                </div>
              </div>
            </section>
          )}
        </main>

        {/* =====================================================================
            BẢNG ĐIỀU KHIỂN LIQUID GLASS SETTINGS CHUYÊN NGHIỆP (STUDIO V3)
        ===================================================================== */}
        <LiquidGlassSettingsModal
          isOpen={studioModalOpen}
          onClose={() => setStudioModalOpen(false)}
          settings={studioSettings}
          onChange={handleStudioSettingsChange}
          onApply={handleStudioApply}
          onReset={handleStudioReset}
          status={liquidStatus}
        />

        {/* =====================================================================
            BẢNG ĐIỀU KHIỂN HIỆU ỨNG KÍNH THỜI GIAN THỰC (GLASS PLAYGROUND SHEET)
            Tái hiện nguyên bản màn hình GlassPlaygroundContent.kt trong AndroidLiquidGlass:
            - Corner radius
            - Blur radius
            - Refraction height
            - Refraction amount
            - Chromatic aberration
        ===================================================================== */}
        {playgroundOpen && (
          <div data-liquid-ignore="true" className="fixed bottom-5 right-5 z-50 w-[340px] sm:w-[380px] alg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/60 dark:border-white/15">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#0066CC] dark:text-cyan-300" />
                <h3 className="text-sm font-extrabold">Liquid Glass Playground</h3>
              </div>
              <button
                type="button"
                onClick={() => setPlaygroundOpen(false)}
                className="glass-btn p-1.5"
                aria-label="Đóng bảng tùy chỉnh kính"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs font-bold max-h-[75vh] overflow-y-auto pr-1">
              {/* Bộ chọn 9 màu kính Apple-Style Palette ngay trong Playground */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#007AFF] dark:text-cyan-300" />
                    <span>Màu ô kính (Apple-Style Palette)</span>
                  </span>
                  <span className="font-mono text-[11px]">{activeGlassTint.hex}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {APPLE_GLASS_TINT_PALETTE.map((preset) => {
                    const isSelected = activeGlassTint.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setGlassConfig((prev) => ({ ...prev, glassTintId: preset.id }))}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'bg-white/90 dark:bg-white/25 text-slate-950 dark:text-white border-white shadow ring-2 ring-[#007AFF]'
                            : 'bg-white/40 dark:bg-black/25 hover:bg-white/65 border-white/60'
                        }`}
                        title={`${preset.name} (${preset.hex}) — ${preset.role}`}
                      >
                        <span
                          className="w-4 h-4 rounded-md border border-white/90 shrink-0 shadow-sm"
                          style={{ backgroundColor: preset.hex }}
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] font-extrabold truncate leading-tight">{preset.name}</div>
                          <div className="text-[9px] font-mono opacity-75 leading-tight">{preset.hex}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span>Độ đậm màu kính (Surface opacity)</span>
                  <span className="font-mono">{Math.round(glassConfig.surfaceOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.14}
                  max={0.76}
                  step={0.02}
                  value={glassConfig.surfaceOpacity}
                  onChange={(e) => setGlassConfig((prev) => ({ ...prev, surfaceOpacity: Number(e.target.value) }))}
                  className="alg-slider"
                />
              </div>

              {/* Bộ chọn Backend Engine chính thức của liquidGL: auto -> webgpu -> webgl2 -> webgl */}
              <div className="pt-2 border-t border-white/40 dark:border-white/10">
                <div className="flex items-center justify-between mb-1.5">
                  <span>liquidGL Engine ({liquidStatus.backend})</span>
                  <select
                    value={glassConfig.engine || 'auto'}
                    onChange={(e) =>
                      setGlassConfig((prev) => ({ ...prev, engine: e.target.value as LiquidGLEngine }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-white/70 dark:bg-black/40 border border-white/70 text-[11px] font-mono focus:outline-none"
                  >
                    <option value="auto">auto (WebGPU → WebGL → CSS)</option>
                    <option value="webgpu">webgpu</option>
                    <option value="webgl2">webgl2</option>
                    <option value="webgl">webgl</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span>refraction (Độ bẻ cong ánh sáng nền)</span>
                  <span className="font-mono">{(glassConfig.refraction ?? 0.018).toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.005}
                  max={0.045}
                  step={0.002}
                  value={glassConfig.refraction ?? 0.018}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setGlassConfig((prev) => ({
                      ...prev,
                      refraction: val,
                      refractionAmount: Math.round(val * 2000),
                    }));
                  }}
                  className="alg-slider"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span>bevelDepth (Chiều sâu vát cạnh thấu kính)</span>
                  <span className="font-mono">{(glassConfig.bevelDepth ?? 0.075).toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.02}
                  max={0.16}
                  step={0.005}
                  value={glassConfig.bevelDepth ?? 0.075}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setGlassConfig((prev) => ({
                      ...prev,
                      bevelDepth: val,
                      refractionHeight: Math.round(val * 190),
                    }));
                  }}
                  className="alg-slider"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span>bevelWidth (Độ rộng vùng cạnh kính)</span>
                  <span className="font-mono">{(glassConfig.bevelWidth ?? 0.16).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.08}
                  max={0.28}
                  step={0.01}
                  value={glassConfig.bevelWidth ?? 0.16}
                  onChange={(e) => setGlassConfig((prev) => ({ ...prev, bevelWidth: Number(e.target.value) }))}
                  className="alg-slider"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span>frost &amp; blur (Độ tán xạ sương mờ)</span>
                  <span className="font-mono">
                    frost {(glassConfig.frost ?? 0.4).toFixed(1)} / {glassConfig.blurRadius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={28}
                  value={glassConfig.blurRadius}
                  onChange={(e) => {
                    const px = Number(e.target.value);
                    setGlassConfig((prev) => ({
                      ...prev,
                      blurRadius: px,
                      frost: Number((px / 18).toFixed(2)),
                    }));
                  }}
                  className="alg-slider"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span>aberration (Tán sắc quang học ở rìa kính)</span>
                  <span className="font-mono">{(glassConfig.aberration ?? 0.015).toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.08}
                  step={0.005}
                  value={glassConfig.aberration ?? 0.015}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setGlassConfig((prev) => ({
                      ...prev,
                      aberration: val,
                      chromaticAberration: Math.min(1, val * 12),
                    }));
                  }}
                  className="alg-slider"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span>Corner radius (Độ bo góc thấu kính)</span>
                  <span className="font-mono">{glassConfig.cornerRadius}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={44}
                  value={glassConfig.cornerRadius}
                  onChange={(e) => setGlassConfig((prev) => ({ ...prev, cornerRadius: Number(e.target.value) }))}
                  className="alg-slider"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(glassConfig.specular ?? true)}
                    onChange={(e) => setGlassConfig((prev) => ({ ...prev, specular: e.target.checked }))}
                  />
                  <span>specular (Phản chiếu)</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(glassConfig.interaction || 'none') === 'fluid'}
                    onChange={(e) =>
                      setGlassConfig((prev) => ({
                        ...prev,
                        interaction: e.target.checked ? 'fluid' : 'none',
                      }))
                    }
                  />
                  <span>interaction: &ldquo;fluid&rdquo;</span>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGlassConfig(DEFAULT_GLASS_PHYSICS);
                    addToast('Đã đặt lại thông số quang học Liquid Glass chuẩn!', 'info');
                  }}
                  className="glass-btn alg-btn-orange px-4 py-2 text-xs flex-1"
                >
                  Reset chuẩn gốc
                </button>
                <button
                  type="button"
                  onClick={() => setPlaygroundOpen(false)}
                  className="glass-btn alg-btn-blue px-4 py-2 text-xs flex-1"
                >
                  Hoàn tất
                </button>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            FOOTER LIQUID GLASS
        ===================================================================== */}
        <footer className="relative px-4 sm:px-6 lg:px-8 pb-6">
          <div className="max-w-7xl mx-auto alg-surface px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-white dark:bg-white/95 p-0.5 shadow-sm flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src="/images/logo-transparent.png"
                  alt="Logo"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/images/logo.jpg';
                  }}
                />
              </div>
              <span className="font-black">MH HUB</span>
              <span>— Tra Cứu Tài Liệu EPU (Liquid Glass Edition)</span>
              <span className="hidden md:inline opacity-75">
                | Hệ thống học liệu số sinh viên EPU
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className="glass-btn px-3.5 py-1.5 text-xs"
              >
                Thư viện ({realStats.totalDocuments})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('updates')}
                className="glass-btn px-3.5 py-1.5 text-xs gap-1.5 font-bold text-amber-500 dark:text-amber-400"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Cập nhật ({updatesList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioModalOpen(true)}
                className="glass-btn alg-btn-blue px-3.5 py-1.5 text-xs font-semibold gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5 text-cyan-300" />
                <span>LGS</span>
              </button>
              <button
                type="button"
                onClick={() => setPlaygroundOpen((prev) => !prev)}
                className="glass-btn alg-btn-orange px-3.5 py-1.5 text-xs"
              >
                Glass Playground
              </button>
              <button
                type="button"
                onClick={() => loadLibraryData(true)}
                disabled={isLoading}
                className="glass-btn alg-btn-green px-3.5 py-1.5 text-xs gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Làm mới dữ liệu</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('not-found')}
                className="glass-btn px-3.5 py-1.5 text-xs"
              >
                Trang 404
              </button>
            </div>
          </div>
        </footer>

        {/* =====================================================================
            MODAL TÌM KIẾM NHANH (COMMAND PALETTE — CTRL + K / CMD + K)
            Thiết kế theo đúng DialogContent.kt của AndroidLiquidGlass
        ===================================================================== */}
        {commandPaletteOpen && (
          <div
            data-liquid-ignore="true" className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#29293A]/30 dark:bg-black/60 backdrop-blur-md"
            onClick={() => setCommandPaletteOpen(false)}
          >
            <div
              className="w-full max-w-2xl alg-surface liquidgl-menu-lens overflow-hidden shadow-2xl"
              style={{ borderRadius: '36px' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center px-5 py-4 border-b border-white/60 dark:border-white/15">
                <Command className="w-5 h-5 text-[#0066CC] dark:text-cyan-300 mr-3 shrink-0" />
                <input
                  ref={modalSearchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Nhập tên tài liệu, danh mục, tag (hỗ trợ tiếng Việt không dấu)..."
                  className="w-full bg-transparent text-sm sm:text-base font-bold focus:outline-none placeholder:text-slate-600 dark:placeholder:text-slate-300"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="glass-btn p-1.5 mr-2"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(false)}
                  className="glass-btn px-3 py-1 text-[11px] font-mono"
                >
                  ESC
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-3 space-y-1.5">
                {filteredDocuments.length === 0 ? (
                  <div className="py-8 text-center text-xs font-bold">
                    Không tìm thấy tài liệu nào khớp với &ldquo;{searchQuery}&rdquo;
                  </div>
                ) : (
                  filteredDocuments.slice(0, 8).map((doc) => {
                    const cat = categoryMap.get(doc.category);
                    return (
                      <div
                        key={doc.id}
                        onClick={() => {
                          handleOpenDocument(doc);
                          setCommandPaletteOpen(false);
                        }}
                        className="p-3 rounded-2xl hover:bg-white/45 dark:hover:bg-white/15 cursor-pointer flex items-center justify-between gap-3 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full alg-btn-blue flex items-center justify-center shrink-0">
                            <DynamicIcon name={doc.icon} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-extrabold truncate">{doc.title}</div>
                            <div className="text-[11px] font-semibold opacity-75 truncate flex items-center gap-1.5">
                              <span>{cat ? cat.name : doc.category} • {extractHostname(doc.url)}</span>
                              <span>•</span>
                              <span className={doc.active !== false ? 'text-emerald-700 dark:text-emerald-300 font-bold' : 'text-rose-600 dark:text-rose-400 font-bold'}>
                                {doc.active !== false ? '● Hoạt động' : '● Không hoạt động'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 shrink-0" />
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            NÚT QUAY LẠI ĐẦU TRANG (BACK TO TOP)
        ===================================================================== */}
        {showBackToTop && !playgroundOpen && !studioModalOpen && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="glass-btn alg-btn-blue fixed bottom-6 right-6 z-40 p-3.5"
            title="Quay lại đầu trang"
            aria-label="Quay lại đầu trang"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        )}

        {/* =====================================================================
            TRÌNH XEM PDF TRỰC TIẾP TRÊN WEBSITE (LIQUID GLASS IFRAME VIEWER)
        ===================================================================== */}
        <PdfViewerModal
          document={previewPdfDoc}
          isOpen={previewPdfDoc !== null}
          onClose={() => setPreviewPdfDoc(null)}
          onToast={addToast}
        />

        {/* =====================================================================
            HỆ THỐNG TOAST THÔNG BÁO LIQUID GLASS
        ===================================================================== */}
        <div data-liquid-ignore="true" className="fixed bottom-6 left-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto alg-surface flex items-center gap-2.5 px-4 py-3 text-xs font-extrabold shadow-2xl"
              style={{ borderRadius: '9999px' }}
            >
              {t.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#34C759] shrink-0" />
              ) : t.type === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-[#FF8D28] shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#0088FF] shrink-0" />
              )}
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}