export const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse bg-stone-200 rounded-lg ${className}`} />
);

export const SkeletonCard = () => (
  <div className="bg-white rounded-xl p-5 border border-stone-200 space-y-3">
    <Skeleton className="h-4 w-1/3" />
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-2/3" />
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-10 px-4 text-center bg-white rounded-xl border border-stone-200">
    {Icon && <Icon className="w-10 h-10 text-stone-300 mb-3" />}
    <h3 className="text-base font-semibold text-stone-800 mb-1">{title}</h3>
    <p className="text-sm text-stone-500 max-w-md mb-4">{description}</p>
    {action}
  </div>
);

export const Badge = ({ variant = 'default', children, className = '' }) => {
  const variants = {
    critical: 'bg-red-700 text-white',
    urgent: 'bg-amber-600 text-white',
    normal: 'bg-emerald-700 text-white',
    open: 'bg-amber-100 text-amber-900 border border-amber-300',
    matched: 'bg-sky-100 text-sky-900 border border-sky-300',
    in_progress: 'bg-indigo-100 text-indigo-900 border border-indigo-300',
    fulfilled: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
    expired: 'bg-stone-200 text-stone-700',
    cancelled: 'bg-stone-200 text-stone-700',
    default: 'bg-stone-100 text-stone-700 border border-stone-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold ${
        variants[variant] || variants.default
      } ${className}`}
    >
      {children}
    </span>
  );
};

export const StatsCard = ({ icon: Icon, label, value, hint }) => (
  <div className="bg-white rounded-xl p-5 border border-stone-200">
    <div className="flex items-center justify-between mb-2">
      <span className="text-xs font-medium text-stone-500">{label}</span>
      {Icon && <Icon className="w-4 h-4 text-red-700" />}
    </div>
    <p className="text-2xl font-bold text-stone-900 tabular-nums">{value}</p>
    {hint && <p className="text-xs text-stone-500 mt-1">{hint}</p>}
  </div>
);
