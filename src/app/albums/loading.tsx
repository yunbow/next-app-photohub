import { Skeleton } from "@/components/ui/skeleton";

export default function AlbumsLoading() {
  return (
    <div className="container max-w-4xl py-6">
      <div className="space-y-6">
        {/* Header with group-by buttons */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-28 rounded-lg" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-14 rounded-lg" />
            <Skeleton className="h-8 w-16 rounded-lg" />
          </div>
        </div>

        {/* Album card grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-0 overflow-hidden rounded-xl border border-border">
              <Skeleton className="aspect-square rounded-none" />
              <div className="space-y-1.5 px-3 py-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
