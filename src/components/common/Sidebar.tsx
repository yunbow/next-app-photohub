"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight, LayoutDashboard, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { BrandLogo } from "@/components/common/BrandLogo";
import type { PlanId } from "@/lib/plans";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ImageIcon,
  AlbumIcon,
  HeartIcon,
  UserIcon,
  SettingsIcon,
} from "./icons";
import { useTranslations } from "@/lib/i18n";
import { getUserById } from "@/features/user/server/user-actions";

type NavItem = {
  labelKey: "dashboard" | "photos" | "albums" | "favorites" | "profile" | "settings";
  href: string;
  icon: React.ReactNode;
  authRequired?: boolean;
};

const getNavItems = (userId?: string): NavItem[] => [
  { labelKey: "dashboard", href: "/dashboard", icon: <LayoutDashboard className="h-5 w-5" /> },
  { labelKey: "photos", href: "/photos", icon: <ImageIcon />, authRequired: true },
  { labelKey: "albums", href: "/albums", icon: <AlbumIcon />, authRequired: true },
  { labelKey: "favorites", href: "/favorites", icon: <HeartIcon />, authRequired: true },
  { labelKey: "profile", href: userId ? `/users/${userId}` : "/dashboard", icon: <UserIcon />, authRequired: true },
  { labelKey: "settings", href: "/settings", icon: <SettingsIcon />, authRequired: true },
];

type UserStats = { followers: number; following: number };

const PLAN_LABELS: Record<PlanId, string> = { free: "Free", basic: "Basic", premium: "Premium" };

export function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [userPlan, setUserPlan] = useState<PlanId>("free");
  const pathname = usePathname();
  const { data: session } = useSession();
  const { t } = useTranslations();

  useEffect(() => {
    if (!session?.user?.id) return;
    getUserById(session.user.id).then((user) => {
      if (user) {
        setUserStats({
          followers: user._count.followers,
          following: user._count.following,
        });
        const sub = user.subscription;
        const plan: PlanId = !sub || sub.status === "canceled" ? "free" : (sub.plan as PlanId);
        setUserPlan(plan);
      }
    });
  }, [session?.user?.id]);

  const filteredNavItems = getNavItems(session?.user?.id).filter((item) => {
    if (item.authRequired && !session) return false;
    return true;
  });

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/" });
    setShowLogoutDialog(false);
  };

  const getUserInitial = () => {
    if (session?.user?.name) return session.user.name.charAt(0).toUpperCase();
    if (session?.user?.email) return session.user.email.charAt(0).toUpperCase();
    return "U";
  };

  return (
    <>
      <aside
        className={cn(
          "hidden md:flex flex-col border-r bg-background transition-all duration-300",
          isCollapsed ? "w-16" : "w-64"
        )}
        aria-label="Sidebar navigation"
      >
        {/* Header */}
        <div
          className={cn(
            "flex items-center justify-between border-b p-4",
            isCollapsed && "flex-col gap-2 p-2",
          )}
        >
          <Link
            href="/dashboard"
            aria-label={t("common.appName")}
            className={cn(isCollapsed && "mx-auto")}
          >
            <BrandLogo className="text-lg" showText={!isCollapsed} />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? t("sidebar.expand") : t("sidebar.collapse")}
            className={cn(isCollapsed && "mx-auto")}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 space-y-1" aria-label="Main navigation">
          {filteredNavItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md transition-colors",
                pathname === item.href
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-accent hover:text-accent-foreground",
                isCollapsed && "justify-center"
              )}
              aria-label={t(`nav.${item.labelKey}`)}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              <span aria-hidden="true">{item.icon}</span>
              {!isCollapsed && <span>{t(`nav.${item.labelKey}`)}</span>}
            </Link>
          ))}
        </nav>

        {/* User Info */}
        {session && (
          <div className="p-3 border-t space-y-1">
            {/* Profile link */}
            <Link
              href={`/users/${session.user.id}`}
              className={cn(
                "flex items-center gap-3 p-2 rounded-md hover:bg-accent transition-colors",
                isCollapsed && "justify-center"
              )}
              aria-label={t("accessibility.userMenu")}
            >
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback>{getUserInitial()}</AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-medium truncate">
                      {session.user?.name || t("common.nameNotSet")}
                    </p>
                    <Badge
                      variant={userPlan === "free" ? "secondary" : "default"}
                      className="text-[10px] px-1.5 py-0 shrink-0"
                    >
                      {PLAN_LABELS[userPlan]}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {session.user?.email}
                  </p>
                  {userStats && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      <span className="font-medium text-foreground">{userStats.following}</span>
                      {" フォロー · "}
                      <span className="font-medium text-foreground">{userStats.followers}</span>
                      {" フォロワー"}
                    </p>
                  )}
                </div>
              )}
            </Link>

            {/* Logout button */}
            <button
              onClick={() => setShowLogoutDialog(true)}
              className={cn(
                "flex items-center gap-2 w-full px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent transition-colors",
                isCollapsed && "justify-center px-2"
              )}
              aria-label={t("sidebar.logout")}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!isCollapsed && <span>{t("sidebar.logout")}</span>}
            </button>
          </div>
        )}
      </aside>

      {/* Logout Dialog */}
      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("sidebar.logoutConfirm")}</DialogTitle>
            <DialogDescription>{t("sidebar.logoutDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLogoutDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleLogout} className="gap-2">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {t("sidebar.logout")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
