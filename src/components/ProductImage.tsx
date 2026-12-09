import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
}

export function ProductImage({ src, alt, title, className = '' }: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full flex flex-col items-center justify-center gap-gutter-sm p-gutter-lg text-center bg-gradient-to-br from-light-secondary-container via-light-surface to-light-primary-container text-light-on-secondary-container ${className}`}
      >
        <span className="material-symbols-outlined text-[32px] text-light-primary" aria-hidden="true">
          smartphone
        </span>
        <span className="font-title text-label-lg text-light-on-surface">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
