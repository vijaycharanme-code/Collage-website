import { useEffect, useState } from 'react';
import { Briefcase, Calendar, Code2, Globe } from 'lucide-react';
import { CATEGORY_LABELS, isSafeImageSrc, type PostCategory } from '../types/campus';

interface CoverBannerProps {
  src: string;
  alt: string;
  category: PostCategory;
  className?: string;
}

const FALLBACK_GRADIENTS: Record<PostCategory, string> = {
  hackathon: 'from-zinc-900 via-zinc-800 to-slate-900',
  'in-college': 'from-stone-800 via-zinc-800 to-neutral-900',
  external: 'from-slate-800 via-zinc-800 to-zinc-900',
  opening: 'from-neutral-800 via-stone-800 to-zinc-900',
};

function CategoryFallbackIcon({ category }: { category: PostCategory }) {
  switch (category) {
    case 'hackathon':
      return <Code2 className="h-8 w-8 text-white/60" aria-hidden="true" />;
    case 'in-college':
      return <Calendar className="h-8 w-8 text-white/60" aria-hidden="true" />;
    case 'external':
      return <Globe className="h-8 w-8 text-white/60" aria-hidden="true" />;
    case 'opening':
      return <Briefcase className="h-8 w-8 text-white/60" aria-hidden="true" />;
  }
}

export function CoverBanner({ src, alt, category, className = '' }: CoverBannerProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const validSrc = !failed && isSafeImageSrc(src) ? src : '';

  if (!validSrc) {
    return (
      <div
        className={`flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 bg-gradient-to-br ${FALLBACK_GRADIENTS[category]} px-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <CategoryFallbackIcon category={category} />
        <span className="text-xs font-medium text-white/75">
          HITS Campus · {CATEGORY_LABELS[category]}
        </span>
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`aspect-[16/9] w-full object-cover ${className}`}
    />
  );
}
