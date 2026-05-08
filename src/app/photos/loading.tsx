import { Skeleton } from "@/components/ui/skeleton";

export default function PhotosLoading() {
  return (
    <div className="container max-w-4xl py-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-28 rounded-lg" />
          <Skeleton className="h-5 w-10" />
        </div>

        {/* Search input */}
        <Skeleton className="h-10 w-full rounded-lg" />

        {/* Photo grid */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
