import { cn, initials } from '@/lib/utils';
import type { User } from '@/types';

type Size = 'xs' | 'sm' | 'md' | 'lg';
const sizes: Record<Size, string> = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
};

interface AvatarProps {
  user: Pick<User, 'name' | 'avatarColor'>;
  size?: Size;
  online?: boolean;
  className?: string;
}

export function Avatar({ user, size = 'md', online, className }: AvatarProps) {
  return (
    <span className={cn('relative inline-flex shrink-0', className)} title={user.name}>
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-slate-900',
          sizes[size],
        )}
        style={{ backgroundColor: user.avatarColor }}
        aria-label={user.name}
      >
        {initials(user.name)}
      </span>
      {online && (
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
      )}
    </span>
  );
}

interface AvatarStackProps {
  users: Pick<User, 'id' | 'name' | 'avatarColor'>[];
  max?: number;
  size?: Size;
  onlineIds?: Set<string>;
}

export function AvatarStack({ users, max = 4, size = 'sm', onlineIds }: AvatarStackProps) {
  const visible = users.slice(0, max);
  const extra = users.length - visible.length;
  return (
    <div className="flex -space-x-1.5">
      {visible.map((u) => (
        <Avatar key={u.id} user={u} size={size} online={onlineIds?.has(u.id)} />
      ))}
      {extra > 0 && (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-slate-200 font-semibold text-slate-600 ring-2 ring-white dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-900',
            sizes[size],
          )}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}
