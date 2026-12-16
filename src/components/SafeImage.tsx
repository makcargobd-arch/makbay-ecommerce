import { useState } from 'react';
import { Zap, Fish, Code2 } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  division?: 'generator' | 'fish' | 'tech';
  className?: string;
}

export function SafeImage({ src, alt, division = 'generator', className = '' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        {division === 'fish' ? (
          <Fish className="w-8 h-8 mb-2 text-emerald-700/70" />
        ) : division === 'tech' ? (
          <Code2 className="w-8 h-8 mb-2 text-emerald-700/70" />
        ) : (
          <Zap className="w-8 h-8 mb-2 text-blue-700/70" />
        )}
        <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[180px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
