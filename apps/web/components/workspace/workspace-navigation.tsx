"use client";

import {
  CalendarDotsIcon,
  ChartLineIcon,
  ClipboardTextIcon,
  ClockCounterClockwiseIcon,
  GaugeIcon,
  GearIcon,
  NotePencilIcon,
  PencilSimpleLineIcon,
  UserGearIcon,
  UsersThreeIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar";
import { Skeleton } from "@workspace/ui/components/skeleton";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

interface NavigationItem {
  href:
    | "/dashboard"
    | "/compare"
    | "/sessions"
    | "/schedule"
    | "/athletes"
    | "/scorers"
    | "/corrections"
    | "/activity"
    | "/notes"
    | "/settings"
    | "/trash";
  icon: PhosphorIcon;
  label: string;
}

const items: NavigationItem[] = [
  { href: "/dashboard", icon: GaugeIcon, label: "Performance" },
  { href: "/compare", icon: ChartLineIcon, label: "Compare" },
  { href: "/sessions", icon: ClipboardTextIcon, label: "Sessions" },
  { href: "/schedule", icon: CalendarDotsIcon, label: "Schedule" },
  { href: "/athletes", icon: UsersThreeIcon, label: "Athletes" },
  { href: "/scorers", icon: UserGearIcon, label: "Coaches" },
  { href: "/corrections", icon: PencilSimpleLineIcon, label: "Corrections" },
  { href: "/notes", icon: NotePencilIcon, label: "Coach notes" },
  { href: "/activity", icon: ClockCounterClockwiseIcon, label: "Activity" },
  { href: "/trash", icon: TrashIcon, label: "Trash" },
  { href: "/settings", icon: GearIcon, label: "Settings" },
];

const isNavigationItemActive = (
  pathname: string,
  href: NavigationItem["href"]
) => pathname === href || pathname.startsWith(`${href}/`);

/** Must render inside a `Link`; shows a quiet dot while that link's route loads. */
const NavigationPending = () => {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className="ml-auto size-1.5 rounded-full bg-current opacity-0 transition-opacity data-[pending]:animate-pulse data-[pending]:opacity-60 motion-reduce:animate-none"
      data-pending={pending ? "" : undefined}
    />
  );
};

export const WorkspaceNavigation = () => {
  const pathname = usePathname();
  return (
    <>
      {items.map(({ href, icon: Icon, label }) => (
        <SidebarMenuItem key={href}>
          <SidebarMenuButton
            aria-label={label}
            isActive={isNavigationItemActive(pathname, href)}
            render={
              <Link
                href={href}
                aria-current={
                  isNavigationItemActive(pathname, href) ? "page" : undefined
                }
                transitionTypes={["nav-forward"]}
              />
            }
            tooltip={label}
          >
            {/* Outline by default, filled for the current page. */}
            <Icon
              aria-hidden
              weight={
                isNavigationItemActive(pathname, href) ? "fill" : "regular"
              }
            />
            <span>{label}</span>
            <NavigationPending />
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </>
  );
};

/**
 * Placeholders only. Labelling them would announce navigation that is not
 * there yet, and `aria-label` is prohibited on a span with no role.
 */
export const WorkspaceNavigationSkeleton = () => (
  <>
    {items.map(({ href }) => (
      <SidebarMenuItem aria-hidden="true" key={href}>
        <SidebarMenuButton render={<span />}>
          <Skeleton className="size-4" />
          <Skeleton className="h-4 w-20" />
        </SidebarMenuButton>
      </SidebarMenuItem>
    ))}
  </>
);
