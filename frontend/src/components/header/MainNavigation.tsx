"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { HEADER_NAVIGATION, isActiveRoute } from "./header.config";

export default function MainNavigation() {
  const pathname = usePathname();
  const navigationRef = useRef<HTMLElement>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  useEffect(() => {
    setOpenDropdown(null);
  }, [pathname]);
  useEffect(() => {
    if (!openDropdown) return;
    function handleOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !navigationRef.current?.contains(event.target)
      )
        setOpenDropdown(null);
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      navigationRef.current
        ?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')
        ?.focus();
      setOpenDropdown(null);
    }
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openDropdown]);
  return (
    <nav
      ref={navigationRef}
      aria-label="Main navigation"
      className="hidden items-center gap-4 xl:flex 2xl:gap-6"
    >
      {HEADER_NAVIGATION.map((item, index) => {
        const active = isActiveRoute(pathname, item.href);
        const expanded = openDropdown === item.label;
        const id = `header-navigation-${index}`;
        return (
          <div key={item.href} className="relative">
            <div className="flex items-center gap-0.5">
              <Link
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                onClick={() => setOpenDropdown(null)}
                className={
                  "rounded-md px-1.5 py-2 text-sm font-semibold whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-violet-500 " +
                  (active
                    ? "text-violet-700"
                    : "text-slate-600 hover:text-violet-700")
                }
              >
                {item.label}
              </Link>
              {!!item.children?.length && (
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={expanded ? id : undefined}
                  aria-label={`Toggle ${item.label} submenu`}
                  onClick={() =>
                    setOpenDropdown((previous) =>
                      previous === item.label ? null : item.label,
                    )
                  }
                  className="rounded-md p-1 text-slate-500 transition hover:bg-violet-50 focus-visible:ring-2 focus-visible:ring-violet-500"
                >
                  <ChevronDown
                    size={15}
                    className={expanded ? "rotate-180" : ""}
                  />
                </button>
              )}
            </div>
            {!!item.children?.length && expanded && (
              <div
                id={id}
                className="absolute left-0 top-full z-50 min-w-[220px] pt-3"
              >
                <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-900/10">
                  {item.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      onClick={() => setOpenDropdown(null)}
                      className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-violet-50 hover:text-violet-700 focus-visible:ring-2 focus-visible:ring-violet-500"
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
