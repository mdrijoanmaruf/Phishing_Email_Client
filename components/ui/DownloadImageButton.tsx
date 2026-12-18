'use client';

import React, { useState } from 'react';
import { domToPng } from 'modern-screenshot';
import { Download, Loader2, Check } from 'lucide-react';
import { showErrorAlert } from '@/lib/alerts';

interface DownloadImageButtonProps {
  targetRef: React.RefObject<HTMLElement | null>;
  fileName: string;
  label?: string;
  backgroundColor?: string;
}

export default function DownloadImageButton({
  targetRef,
  fileName,
  label = 'Download PNG',
  backgroundColor = '#ffffff',
}: DownloadImageButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = async () => {
    const node = targetRef.current;
    if (!node || downloading) return;

    setDownloading(true);
    try {
      if (typeof document !== 'undefined' && document.fonts?.ready) {
        await document.fonts.ready;
      }

      const rect = node.getBoundingClientRect();
      const width = Math.ceil(Math.max(rect.width, node.scrollWidth));
      const height = Math.ceil(Math.max(rect.height, node.scrollHeight));

      const dataUrl = await domToPng(node, {
        scale: 2,
        width,
        height,
        backgroundColor,
        style: {
          margin: '0',
          width: `${width}px`,
          height: `${height}px`,
          boxSizing: 'border-box',
        },
        onCloneNode: (cloned) => {
          if (cloned instanceof HTMLElement) {
            cloned.querySelectorAll<HTMLElement>('[data-export-ignore="true"]').forEach((el) => {
              el.style.visibility = 'hidden';
            });
            cloned.querySelectorAll<HTMLElement>('.overflow-x-auto').forEach((el) => {
              el.style.overflow = 'visible';
            });
          }
        },
      });

      const link = document.createElement('a');
      link.download = `${fileName}.png`;
      link.href = dataUrl;
      link.click();

      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to export image';
      showErrorAlert('Download Error', msg);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      type="button"
      data-export-ignore="true"
      onClick={handleDownload}
      disabled={downloading}
      title={label}
      aria-label={label}
      className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-gray-200 bg-white hover:bg-indigo-50 hover:border-indigo-200 text-gray-500 hover:text-indigo-700 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
    >
      {downloading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
      ) : downloaded ? (
        <Check className="w-3.5 h-3.5 text-emerald-600" />
      ) : (
        <Download className="w-3.5 h-3.5" />
      )}
    </button>
  );
}
