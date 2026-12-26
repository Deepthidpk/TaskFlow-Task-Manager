export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-9 h-9 border-[3px]',
  };

  return (
    <div
      className={`inline-block rounded-full border-[#6F4E37] border-t-transparent animate-spin ${sizes[size] || sizes.md} ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function FullPageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F0E8] gap-3">
      <LoadingSpinner size="lg" />
      <p className="text-sm font-medium text-[#817366]">Loading TaskFlow...</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-5 shadow-card animate-pulse">
      <div className="flex items-center justify-between mb-3">
        <div className="h-3.5 w-20 bg-[#EAE0D2] rounded" />
        <div className="h-8 w-8 bg-[#F5F0E8] rounded-lg" />
      </div>
      <div className="h-7 w-14 bg-[#EAE0D2] rounded" />
    </div>
  );
}

export function SkeletonTaskRow() {
  return (
    <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] px-5 py-4 shadow-card animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/5 bg-[#EAE0D2] rounded" />
          <div className="flex gap-2">
            <div className="h-4 w-16 bg-[#F5F0E8] rounded-full" />
            <div className="h-4 w-20 bg-[#F5F0E8] rounded-full" />
          </div>
        </div>
        <div className="h-8 w-28 bg-[#F5F0E8] rounded-lg" />
      </div>
    </div>
  );
}
