"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

import { HEADER_NAVIGATION, isActiveRoute } from "./header.config";

// ==========================================
// MAIN NAVIGATION
// ==========================================

export default function MainNavigation() {
  const pathname = usePathname();

  const navigationRef = useRef<HTMLElement>(null);

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // ========================================
  // CLOSE ON OUTSIDE CLICK
  // ========================================

  useEffect(() => {
    if (!openDropdown) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !navigationRef.current?.contains(event.target)
      ) {
        setOpenDropdown(null);
      }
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

  // ========================================
  // TOGGLE DROPDOWN
  // ========================================

  function toggleDropdown(label: string) {
    setOpenDropdown((previous) => (previous === label ? null : label));
  }

  // ========================================
  // CLOSE DROPDOWN
  // ========================================

  function closeDropdown() {
    setOpenDropdown(null);
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <nav
      ref={navigationRef}
      aria-label="Main navigation"
      className="hidden items-center gap-5 xl:flex 2xl:gap-7"
    >
      {HEADER_NAVIGATION.map((item, index) => {
        const active = isActiveRoute(pathname, item.href);

        const expanded = openDropdown === item.label;

        const hasChildren = Boolean(item.children?.length);

        const dropdownId = `header-navigation-${index}`;

        return (
          <div key={item.href} className="relative">
            {/* =================================
                NAVIGATION ITEM
            ================================= */}

            <div className="flex items-center">
              <Link
                href={item.href}
                onClick={closeDropdown}
                aria-current={pathname === item.href ? "page" : undefined}
                className={`
                  relative whitespace-nowrap py-3
                  text-sm font-semibold transition-colors
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-violet-500
                  ${
                    active
                      ? "text-violet-700"
                      : "text-slate-600 hover:text-violet-700"
                  }
                `}
              >
                {item.label}

                {active && (
                  <span className="absolute inset-x-0 bottom-1 mx-auto h-0.5 w-5 rounded-full bg-violet-600" />
                )}
              </Link>

              {/* DROPDOWN BUTTON */}

              {hasChildren && (
                <button
                  type="button"
                  onClick={() => toggleDropdown(item.label)}
                  aria-expanded={expanded}
                  aria-controls={expanded ? dropdownId : undefined}
                  aria-label={`Toggle ${item.label} submenu`}
                  className={`
                    ml-0.5 rounded-md p-1
                    transition-colors
                    hover:bg-violet-50
                    focus-visible:outline-none
                    focus-visible:ring-2
                    focus-visible:ring-violet-500
                    ${expanded || active ? "text-violet-700" : "text-slate-500"}
                  `}
                >
                  <ChevronDown
                    size={15}
                    className={`transition-transform duration-200 ${
                      expanded ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}
            </div>

            {/* =================================
                DROPDOWN CONTENT
            ================================= */}

            {hasChildren && expanded && (
              <div
                id={dropdownId}
                className="absolute left-0 top-full z-50 min-w-[220px] pt-3"
              >
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_15px_45px_rgba(15,23,42,0.12)]">
                  {item.children?.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      onClick={closeDropdown}
                      className="block rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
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
