export default function EmailListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="divide-y divide-gray-100">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-6 py-4 animate-pulse">
          <div className="h-9 w-9 rounded-full bg-gray-100 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 bg-gray-100 rounded" />
            <div className="h-3 w-72 bg-gray-100 rounded" />
          </div>
          <div className="h-5 w-16 bg-gray-100 rounded-full shrink-0" />
        </div>
      ))}
    </div>
  );
}