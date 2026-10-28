export interface CategoryItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: 'blue' | 'purple' | 'cyan' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | string;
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

export type SortOption = 'order' | 'title-asc' | 'title-desc' | 'newest' | 'featured';
export type ViewMode = 'grid' | 'list';
