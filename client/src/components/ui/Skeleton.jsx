export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse bg-gray-200 dark:bg-gray-800 rounded-xl ${className}`}
      aria-hidden="true"
    />
  );
}

const HEIGHT_CLASSES = ['h-52', 'h-72', 'h-60', 'h-80', 'h-56', 'h-64'];

export function PinGridSkeleton({ count = 12 }) {
  return (
    <div className="columns-2 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="break-inside-avoid rounded-2xl overflow-hidden bg-white dark:bg-gray-900 shadow-sm p-2 space-y-2.5"
        >
          <Skeleton className={`w-full ${HEIGHT_CLASSES[idx % HEIGHT_CLASSES.length]}`} />
          <div className="flex items-center justify-between px-1 pb-1">
            <div className="flex items-center gap-2">
              <Skeleton className="w-6 h-6 rounded-full" />
              <Skeleton className="w-20 h-3 rounded" />
            </div>
            <Skeleton className="w-8 h-3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
