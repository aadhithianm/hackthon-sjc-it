import { cn } from '../../lib/utils';

export function Skeleton({ className }) {
  return <div className={cn('bg-[var(--rule)] rounded-[2px]', className)} />;
}

export function SkeletonRows({ count = 4 }) {
  return (
    <div className="border-t-2 border-[var(--rule-structural)] bg-[var(--surface)] divide-y divide-[var(--rule)] overflow-hidden">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3.5"
        >
          <Skeleton className="h-8 w-11" />
          <div className="min-w-0 space-y-2">
            <Skeleton className="h-4 w-36 max-w-full" />
            <Skeleton className="h-3 w-24 max-w-full" />
          </div>
          <Skeleton className="h-6 w-14 shrink-0" />
        </div>
      ))}
    </div>
  );
}
