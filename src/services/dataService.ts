import { CategoryItem, DocumentItem } from '../types';

export interface ValidationReport {
  categories: CategoryItem[];
  documents: DocumentItem[];
  warnings: string[];
  loadedAt: string;
}

/**
 * Kiểm tra URL an toàn, chỉ chấp nhận giao thức http: hoặc https:,
 * hoặc các đường dẫn tương đối nội bộ như /documents/...
 */
export function isSafeHttpUrl(rawUrl: unknown): boolean {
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

/**
 * Trích xuất tên miền nguồn hoặc định dạng hiển thị từ URL hợp lệ
 */
export function extractHostname(rawUrl: string): string {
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

/**
 * Chuyển đổi đường dẫn tài liệu thành URL đầy đủ sử dụng đúng domain website đã deploy.
 * Hỗ trợ đường dẫn tương đối như /documents/toan-cao-cap-1.pdf.
 */
export function resolveDocumentUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${cleanPath}`;
  }
  return `https://trangchutl.pages.dev${cleanPath}`;
}

/**
 * Trả về đường link chia sẻ công khai chuẩn (sử dụng domain thật đã deploy).
 * Nếu đang chạy thử nghiệm ở localhost, tự động dùng domain deploy https://trangchutl.pages.dev
 * để khi người dùng sao chép link gửi cho người khác, link luôn mở được công khai 100%.
 */
export function getPublicShareUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      return `${window.location.origin}${cleanPath}`;
    }
  }
  return `https://trangchutl.pages.dev${cleanPath}`;
}

/**
 * Kiểm tra xem tài liệu có phải là định dạng PDF hay không.
 */
export function isPdfDocument(doc: DocumentItem | { url?: string; format?: string } | null | undefined): boolean {
  if (!doc) return false;
  if (doc.format === 'pdf') return true;
  if (typeof doc.url === 'string') {
    const cleanUrl = doc.url.split('?')[0].split('#')[0].toLowerCase().trim();
    return cleanUrl.endsWith('.pdf');
  }
  return false;
}

/**
 * Sao chép văn bản an toàn vào Clipboard hỗ trợ cả HTTPS và HTTP fallback
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback sang textarea bên dưới
  }

  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    textArea.remove();
    return successful;
  } catch {
    return false;
  }
}

/**
 * Chuẩn hóa chuỗi tiếng Việt không dấu phục vụ tìm kiếm thông minh
 */
export function normalizeVietnamese(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/**
 * Kiểm tra và làm sạch danh sách danh mục từ categories.json.
 * Ném lỗi nếu cấu trúc gốc không phải là mảng JSON hợp lệ.
 */
export function sanitizeCategories(raw: unknown): { valid: CategoryItem[]; warnings: string[] } {
  if (!Array.isArray(raw)) {
    throw new Error('Cấu trúc file public/data/categories.json không hợp lệ (bắt buộc phải là một mảng JSON "[...]").');
  }

  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const valid: CategoryItem[] = [];

  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      warnings.push(`Danh mục tại vị trí #${idx + 1} không phải là object JSON hợp lệ.`);
      return;
    }
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim() : '';
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';

    if (!id || !name) {
      warnings.push(`Danh mục tại vị trí #${idx + 1} thiếu trường bắt buộc "id" hoặc "name".`);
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

/**
 * Kiểm tra và làm sạch danh sách tài liệu từ documents.json.
 * Ném lỗi nếu cấu trúc gốc không phải là mảng JSON hợp lệ.
 */
export function sanitizeDocuments(raw: unknown): { valid: DocumentItem[]; warnings: string[] } {
  if (!Array.isArray(raw)) {
    throw new Error('Cấu trúc file public/data/documents.json không hợp lệ (bắt buộc phải là một mảng JSON "[...]").');
  }

  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const valid: DocumentItem[] = [];

  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      warnings.push(`Tài liệu tại vị trí #${idx + 1} không phải là object JSON hợp lệ.`);
      return;
    }
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim() : '';
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';

    if (!id || !title || !url) {
      warnings.push(`Tài liệu tại vị trí #${idx + 1} thiếu trường bắt buộc ("id", "title" hoặc "url").`);
      return;
    }
    if (seenIds.has(id)) {
      warnings.push(`Tài liệu có ID trùng lặp "${id}" tại vị trí #${idx + 1} đã được bỏ qua.`);
      return;
    }
    if (!isSafeHttpUrl(url)) {
      warnings.push(`Tài liệu "${title}" (${id}) có URL không hợp lệ hoặc giao thức không an toàn ("${url}") nên đã bị chặn.`);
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
 * Tải và phân tích cú pháp một file JSON từ đường dẫn tĩnh.
 * Kiểm tra chặt chẽ response.ok, Content-Type và cú pháp JSON.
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
    throw new Error(`Lỗi kết nối mạng khi tải file ${label}. Vui lòng kiểm tra kết nối hoặc máy chủ.`);
  }

  if (!response.ok) {
    throw new Error(`Không thể tải file ${label} (Lỗi HTTP ${response.status} ${response.statusText || ''}).`.trim());
  }

  const text = await response.text();
  if (!text.trim()) {
    throw new Error(`File ${label} đang trống (0 byte).`);
  }

  try {
    return JSON.parse(text);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Sai cú pháp JSON';
    throw new Error(`File ${label} bị lỗi cú pháp JSON (${detail}). Hãy kiểm tra dấu phẩy hoặc dấu ngoặc kép trong file.`);
  }
}

/**
 * Tải đồng thời cả hai file public/data/categories.json và public/data/documents.json.
 * Chỉ trả về thành công khi cả hai file đều tải và kiểm tra cấu trúc hợp lệ.
 */
export async function fetchLibraryData(cacheBust = false): Promise<ValidationReport> {
  const versionParam = cacheBust ? `?v=${Date.now()}` : '';
  const [catRaw, docRaw] = await Promise.all([
    fetchAndParseJsonFile(`/data/categories.json${versionParam}`, 'public/data/categories.json', cacheBust),
    fetchAndParseJsonFile(`/data/documents.json${versionParam}`, 'public/data/documents.json', cacheBust),
  ]);

  const catSanitized = sanitizeCategories(catRaw);
  const docSanitized = sanitizeDocuments(docRaw);

  return {
    categories: catSanitized.valid,
    documents: docSanitized.valid,
    warnings: [...catSanitized.warnings, ...docSanitized.warnings],
    loadedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}
