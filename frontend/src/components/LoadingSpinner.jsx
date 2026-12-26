export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-9 h-9 border-[3px]',
  };

  return (
    <div
      className={`inline-block rounded-full border-tf-brown border-t-transparent animate-spin ${sizes[size] || sizes.md} ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function FullPageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-tf-bg gap-3">
      <LoadingSpinner size="lg" />
      <p className="text-sm font-medium text-tf-muted">Loading TaskFlow...</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-tf-card rounded-xl border border-tf-border p-5 shadow-card animate-pulse">
      <div className="flex items-center justify-between mb-3">
        <div className="h-3.5 w-20 bg-tf-secondary rounded" />
        <div className="h-7 w-7 bg-tf-secondary rounded-lg" />
      </div>
      <div className="h-7 w-12 bg-tf-secondary rounded" />
    </div>
  );
}

export function SkeletonTaskRow() {
  return (
    <div className="bg-tf-card rounded-xl border border-tf-border px-5 py-4 shadow-card animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="h-4 w-2/5 bg-tf-secondary rounded" />
        <div className="flex items-center gap-3">
          <div className="h-5 w-16 bg-tf-secondary rounded-full" />
          <div className="h-5 w-20 bg-tf-secondary rounded-full" />
          <div className="h-7 w-24 bg-tf-secondary rounded-lg" />
        </div>
      </div>
    </div>
  );
}
