import React, { useEffect, useState } from 'react';
import {
  X,
  ExternalLink,
  Copy,
  Check,
  Download,
  FileText,
  Maximize2,
  Minimize2,
  Sparkles,
} from 'lucide-react';
import { DocumentItem } from '../types';
import { resolveDocumentUrl, getPublicShareUrl, copyToClipboard } from '../services/dataService';

interface PdfViewerModalProps {
  document: DocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onToast?: (message: string, type?: 'info' | 'success' | 'warning') => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  document: doc,
  isOpen,
  onClose,
  onToast,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setIsFullscreen(false);
      setCopied(false);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !doc) return null;

  // Đường dẫn mở nội bộ trên iframe (relative hoặc absolute)
  const embedUrl = resolveDocumentUrl(doc.url);
  // Đường link công khai để chia sẻ cho người khác (sử dụng domain thật đã deploy)
  const publicShareUrl = getPublicShareUrl(doc.url);

  const handleCopyLink = async () => {
    const success = await copyToClipboard(publicShareUrl);
    if (success) {
      setCopied(true);
      if (onToast) {
        onToast('Đã sao chép liên kết PDF công khai!', 'success');
      }
      setTimeout(() => setCopied(false), 2200);
    } else if (onToast) {
      onToast('Không thể sao chép liên kết vào bộ nhớ tạm.', 'warning');
    }
  };

  const handleOpenInNewTab = () => {
    window.open(embedUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 select-none"
      onClick={onClose}
    >
      {/* Lớp nền mờ Liquid Glass (Backdrop) */}
      <div className="absolute inset-0 bg-slate-950/75 dark:bg-black/85 backdrop-blur-md transition-opacity animate-in fade-in duration-200" />

      {/* Cửa sổ xem trước PDF */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 w-full flex flex-col alg-surface rounded-2xl sm:rounded-3xl border border-white/60 dark:border-white/15 shadow-2xl transition-all duration-300 overflow-hidden ${
          isFullscreen
            ? 'w-full h-full max-w-none max-h-none rounded-none'
            : 'max-w-6xl h-[92vh] sm:h-[88vh]'
        }`}
        style={{
          background: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(28px) saturate(180%)',
          WebkitBackdropFilter: 'blur(28px) saturate(180%)',
        }}
      >
        {/* ===================================================================
            HEADER: Tiêu đề + Huy hiệu + Nút điều khiển Chrome / Copy / Đóng
        =================================================================== */}
        <header className="px-4 sm:px-6 py-3.5 border-b border-white/15 flex flex-wrap items-center justify-between gap-3 bg-white/5 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500/30 to-amber-500/20 border border-rose-400/40 flex items-center justify-center shrink-0 text-rose-400 shadow-md">
              <FileText className="w-5 h-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/25 text-rose-200 border border-rose-400/40">
                  PDF CHROME
                </span>
                {doc.fileSize && (
                  <span className="text-[11px] font-medium text-slate-300 hidden sm:inline">
                    {doc.fileSize}
                  </span>
                )}
                {doc.pages && (
                  <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
                    • {doc.pages} trang
                  </span>
                )}
              </div>
              <h2
                id="pdf-viewer-title"
                className="text-sm sm:text-base font-extrabold text-white truncate drop-shadow-sm mt-0.5"
                title={doc.title}
              >
                {doc.title}
              </h2>
            </div>
          </div>

          {/* Cụm nút công cụ thao tác */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Nút sao chép liên kết */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="glass-btn px-3 py-1.5 text-xs font-bold gap-1.5 text-slate-200 hover:text-white"
              title="Sao chép đường link công khai (sử dụng domain website đã deploy)"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Đã sao chép' : 'Sao chép link'}</span>
            </button>

            {/* Nút mở trực tiếp trên tab mới của Chrome */}
            <button
              type="button"
              onClick={handleOpenInNewTab}
              className="glass-btn alg-btn-blue px-3 sm:px-3.5 py-1.5 text-xs font-bold gap-1.5 shadow-md"
              title="Mở PDF trên tab mới của Google Chrome để đọc toàn màn hình"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Mở trên Chrome</span>
            </button>

            {/* Tùy chọn phóng to / thu nhỏ khung */}
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="glass-btn p-2 text-slate-300 hover:text-white hidden md:inline-flex"
              title={isFullscreen ? 'Thu nhỏ lại' : 'Mở rộng tối đa'}
              aria-label="Chuyển chế độ xem toàn màn hình"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Nút Đóng */}
            <button
              type="button"
              onClick={onClose}
              className="glass-btn p-2 text-slate-300 hover:text-rose-400 transition"
              title="Đóng (phím Esc)"
              aria-label="Đóng trình xem PDF"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* ===================================================================
            BODY: IFRAME XEM TRỰC TIẾP PDF TRÊN TRÌNH DUYỆT
        =================================================================== */}
        <div className="relative flex-1 w-full bg-slate-950 flex flex-col overflow-hidden">
          <iframe
            src={`${embedUrl}#toolbar=1&navpanes=1&scrollbar=1`}
            title={`Trình đọc PDF: ${doc.title}`}
            className="w-full h-full border-0 bg-slate-900"
            allow="fullscreen"
          />

          {/* Dải thông báo hỗ trợ người dùng ở đáy trình xem */}
          <div className="px-4 py-2 bg-slate-900/90 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-2 truncate max-w-xl">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">
                Link trực tiếp: <code className="font-mono text-cyan-300 select-all">{publicShareUrl}</code>
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <a
                href={embedUrl}
                download
                className="hover:text-slate-200 inline-flex items-center gap-1 font-semibold transition"
                title="Tải tệp PDF về máy nếu cần xem ngoại tuyến"
              >
                <Download className="w-3 h-3" />
                <span>Tải về máy</span>
              </a>
              <button
                type="button"
                onClick={handleOpenInNewTab}
                className="hover:text-cyan-300 inline-flex items-center gap-1 font-bold text-cyan-400 transition"
              >
                <span>Mở tab mới</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
