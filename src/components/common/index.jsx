import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export { Badge, Card };

export const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse bg-[#DFE5EE] dark:bg-[#222B3A] rounded-[8px] ${className}`} />
);

export const SkeletonCard = () => (
  <Card className="p-5 space-y-3">
    <Skeleton className="h-4 w-1/3" />
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-2/3" />
  </Card>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <Card className="flex flex-col items-center justify-center py-10 px-5 text-center">
    {Icon && <Icon className="w-8 h-8 text-[#4B5563] dark:text-[#94A3B8] mb-3" strokeWidth={1.6} />}
    <h3 className="text-base font-medium text-[#111827] dark:text-[#F3F4F6] mb-1">{title}</h3>
    <p className="text-sm text-[#374151] dark:text-[#CBD5E1] max-w-md mb-4">{description}</p>
    {action}
  </Card>
);

export const StatsCard = ({ label, value, hint, tone = 'neutral' }) => {
  const accentRing =
    tone === 'crimson'
      ? 'border-l-[3px] border-l-[#A3122D] dark:border-l-[#FB7185]'
      : tone === 'teal'
        ? 'border-l-[3px] border-l-[#0F766E] dark:border-l-[#14B8A6]'
        : '';

  return (
    <Card className={`p-4 sm:p-5 ${accentRing}`}>
      <p className="text-xs font-medium text-[#4B5563] dark:text-[#94A3B8] mb-1.5">{label}</p>
      <p className="text-2xl font-semibold text-[#111827] dark:text-[#F3F4F6] tabular-nums">
        {value}
      </p>
      {hint && <p className="text-xs text-[#374151] dark:text-[#CBD5E1] mt-1">{hint}</p>}
    </Card>
  );
};
