import React from 'react';
import {
  BookOpen,
  Cpu,
  Code2,
  Presentation,
  FileCheck2,
  Wrench,
  Globe,
  Library,
  GraduationCap,
  Sparkles,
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
  ShieldCheck,
  FlaskConical,
  BarChart2,
  Landmark,
  Flag,
  CircuitBoard,
  HardDrive,
} from 'lucide-react';
import { BRAND_ICONS } from '../data/brandIcons';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  'book-open': BookOpen,
  'cpu': Cpu,
  'code-2': Code2,
  'presentation': Presentation,
  'file-check-2': FileCheck2,
  'wrench': Wrench,
  'globe': Globe,
  'library': Library,
  'graduation-cap': GraduationCap,
  'sparkles': Sparkles,
  'zap': Zap,
  'terminal': Terminal,
  'folder': Folder,
  'compass': Compass,
  'database': Database,
  'layers': Layers,
  'atom': Atom,
  'calculator': Calculator,
  'award': Award,
  'bookmark': Bookmark,
  'file-text': FileText,
  'shield-check': ShieldCheck,
  'flask-conical': FlaskConical,
  'bar-chart-2': BarChart2,
  'landmark': Landmark,
  'flag': Flag,
  'circuit-board': CircuitBoard,
  'hard-drive': HardDrive,
};

interface DynamicIconProps {
  name?: string;
  className?: string;
}

/**
 * Tự động ánh xạ tên icon trong JSON sang Simple Icons (SVG Brand/Tech) hoặc Lucide Icon.
 * Nếu là brand icon từ simple-icons (mdnwebdocs, leetcode, overleaf, siemens, wolfram, etc.), hiển thị chuẩn vector SVG.
 * Nếu là Lucide icon, render component Lucide tương ứng.
 * Nếu không tồn tại, tự động fallback về BookOpen an toàn.
 */
export const DynamicIcon: React.FC<DynamicIconProps> = ({ name, className = 'w-5 h-5' }) => {
  const key = (name || '').toLowerCase().trim();

  // 1. Kiểm tra Brand Icon từ Simple Icons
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

  // 2. Lucide Icon
  const IconComponent = ICON_MAP[key] || BookOpen;
  return <IconComponent className={className} />;
};
