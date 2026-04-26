import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";

type FollowUser = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  bio: string | null;
};

type Props = {
  title: string;
  users: FollowUser[];
  emptyText: string;
  total: number;
  currentPage: number;
  pageSize: number;
  /** Base path used to build pagination links. */
  baseHref: string;
};

function getImageUrl(src: string | null): string | undefined {
  if (!src) return undefined;
  if (src.startsWith("data:") || src.startsWith("http")) return src;
  if (src.startsWith("/uploads/")) return `/api/images${src.replace("/uploads/", "/")}`;
  return src;
}

export function FollowListCard({
  title,
  users,
  emptyText,
  total,
  currentPage,
  pageSize,
  baseHref,
}: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {title} ({total})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {users.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">{emptyText}</p>
        ) : (
          <ul className="divide-y">
            {users.map((u) => (
              <li key={u.id}>
                <Link
                  href={`/users/${u.id}`}
                  className="flex items-center gap-3 py-3 hover:bg-accent/40 -mx-2 px-2 rounded-md transition-colors"
                >
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={getImageUrl(u.image)} />
                    <AvatarFallback>
                      {u.name?.[0]?.toUpperCase() ?? "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">
                      {u.name ?? "Unknown"}
                    </p>
                    {u.bio && (
                      <p className="text-xs text-muted-foreground truncate">{u.bio}</p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination
          currentPage={currentPage}
          totalItems={total}
          pageSize={pageSize}
          buildHref={(p) => (p === 1 ? baseHref : `${baseHref}?page=${p}`)}
        />
      </CardContent>
    </Card>
  );
}
