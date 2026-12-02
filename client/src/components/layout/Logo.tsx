import { cn } from '@/lib/utils';

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <defs>
          <linearGradient id="tb-logo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6366f1" />
            <stop offset="1" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill="url(#tb-logo)" />
        <rect x="7" y="8" width="5" height="16" rx="1.5" fill="#fff" />
        <rect x="13.5" y="8" width="5" height="11" rx="1.5" fill="#fff" opacity=".85" />
        <rect x="20" y="8" width="5" height="7" rx="1.5" fill="#fff" opacity=".7" />
      </svg>
      <span className={cn('text-lg font-bold tracking-tight', light ? 'text-white' : 'text-slate-900 dark:text-white')}>
        TeamBoard
      </span>
    </span>
  );
}
