import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { sanitizeMediaUrl } from '../lib/security';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const safeSrc = sanitizeMediaUrl(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(safeSrc) && failedSrc === safeSrc;

  if (!safeSrc || failed) {
    return (
      <div
        className={`bg-gradient-to-br from-slate-100 via-blue-50 to-slate-200 flex flex-col items-center justify-center text-slate-500 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-7 h-7 text-blue-500/70 mb-2" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[200px]">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(safeSrc)}
      className={className}
    />
  );
}
