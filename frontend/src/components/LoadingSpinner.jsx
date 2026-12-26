export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-10 h-10 border-[3px]',
  };

  return (
    <div
      className={`inline-block rounded-full border-indigo-600 border-t-transparent animate-spin ${sizes[size] || sizes.md} ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function FullPageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3">
      <LoadingSpinner size="lg" />
      <p className="text-sm font-medium text-slate-500">Loading TaskFlow...</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-card animate-pulse">
      <div className="flex items-center justify-between mb-3">
        <div className="h-4 w-24 bg-slate-200 rounded" />
        <div className="h-8 w-8 bg-slate-100 rounded-lg" />
      </div>
      <div className="h-8 w-16 bg-slate-200 rounded mb-2" />
      <div className="h-3 w-32 bg-slate-100 rounded" />
    </div>
  );
}

export function SkeletonTaskRow() {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-card animate-pulse">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2.5">
          <div className="h-5 w-2/5 bg-slate-200 rounded" />
          <div className="h-4 w-4/5 bg-slate-100 rounded" />
          <div className="flex gap-2 pt-1">
            <div className="h-5 w-16 bg-slate-100 rounded-full" />
            <div className="h-5 w-20 bg-slate-100 rounded-full" />
            <div className="h-5 w-24 bg-slate-100 rounded-full" />
          </div>
        </div>
        <div className="h-8 w-28 bg-slate-100 rounded-lg" />
      </div>
    </div>
  );
}
