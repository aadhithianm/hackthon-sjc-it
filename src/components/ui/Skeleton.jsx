import { cn } from '../../lib/utils';

export function Skeleton({ className }) {
  return <div className={cn('bg-[var(--rule)] rounded-[2px]', className)} />;
}

export function SkeletonRows({ count = 4 }) {
  return (
    <div className="border-t-2 border-[var(--rule-structural)] bg-[var(--surface)] divide-y divide-[var(--rule)]">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="grid grid-cols-[64px_1fr_auto] items-center gap-4 px-4 py-4"
        >
          <Skeleton className="h-9 w-12" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-3 w-32 max-w-full" />
          </div>
          <Skeleton className="h-7 w-20" />
        </div>
      ))}
    </div>
  );
}
