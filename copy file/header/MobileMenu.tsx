"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Menu, X, ChevronDown, LogOut, Loader2 } from "lucide-react";

import type { AuthUser } from "@/modules/auth/auth.types";

import {
  HEADER_NAVIGATION,
  ROLE_LABELS,
  ROLE_BADGE_STYLES,
  getAccountMenu,
  getInitials,
  isActiveRoute,
} from "./header.config";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface MobileMenuProps {
  isInitialized: boolean;
  user: AuthUser | null;
  loggingOut: boolean;
  onLogout: () => Promise<void>;
}

// ==========================================
// MOBILE MENU
// ==========================================

export default function MobileMenu({
  isInitialized,
  user,
  loggingOut,
  onLogout,
}: MobileMenuProps) {
  const pathname = usePathname();

  const menuRef = useRef<HTMLDivElement>(null);

  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);

  const [expanded, setExpanded] = useState<string | null>(null);

  // ========================================
  // ACCOUNT MENU
  // ========================================

  const accountMenu = user ? getAccountMenu(user.role) : [];

  // ========================================
  // CLOSE MENU
  // ========================================

  function closeMenu() {
    setOpen(false);
    setExpanded(null);
  }

  // ========================================
  // TOGGLE MENU
  // ========================================

  function toggleMenu() {
    if (open) {
      closeMenu();
    } else {
      setOpen(true);
    }
  }

  // ========================================
  // TOGGLE SUBMENU
  // ========================================

  function toggleExpanded(label: string) {
    setExpanded((current) => (current === label ? null : label));
  }

  // ========================================
  // OUTSIDE CLICK AND ESCAPE
  // ========================================

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false);
        setExpanded(null);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      setOpen(false);
      setExpanded(null);

      menuButtonRef.current?.focus();
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);

      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  // ========================================
  // HANDLE LOGOUT
  // ========================================

  async function handleLogout() {
    if (loggingOut) return;

    await onLogout();

    closeMenu();
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div ref={menuRef} className="xl:hidden">
      {/* =====================================
          MOBILE MENU BUTTON
      ===================================== */}

      <button
        ref={menuButtonRef}
        type="button"
        onClick={toggleMenu}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls={open ? "mobile-header-navigation" : undefined}
        className={`
          flex h-10 w-10 items-center justify-center
          rounded-xl border transition-colors
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-violet-500
          ${
            open
              ? "border-violet-200 bg-violet-50 text-violet-700"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }
        `}
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* =====================================
          MOBILE MENU CONTENT
      ===================================== */}

      {open && (
        <div
          id="mobile-header-navigation"
          className="absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-76px)] overflow-y-auto overscroll-contain border-t border-slate-100 bg-white shadow-xl"
        >
          <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
            {/* =================================
                USER INFORMATION
            ================================= */}

            {isInitialized && user && (
              <div className="mb-5 flex items-center gap-3 rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-sm font-bold text-white">
                  {getInitials(user.name)}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-bold text-slate-900">
                    {user.name}
                  </h3>

                  <p className="mt-1 truncate text-xs text-slate-500">
                    {user.email}
                  </p>

                  <span
                    className={`mt-2 inline-flex rounded-md px-2 py-1 text-[10px] font-semibold ${
                      ROLE_BADGE_STYLES[user.role]
                    }`}
                  >
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>
              </div>
            )}

            {/* =================================
                PUBLIC NAVIGATION
            ================================= */}

            <nav aria-label="Mobile navigation" className="space-y-1">
              {HEADER_NAVIGATION.map((item, index) => {
                const active = isActiveRoute(pathname, item.href);

                const hasChildren = Boolean(item.children?.length);

                const isExpanded = expanded === item.label;

                const submenuId = `mobile-header-submenu-${index}`;

                return (
                  <div key={item.href}>
                    <div
                      className={`flex items-center justify-between rounded-xl ${
                        active
                          ? "bg-violet-50 text-violet-700"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Link
                        href={item.href}
                        onClick={closeMenu}
                        aria-current={
                          pathname === item.href ? "page" : undefined
                        }
                        className="flex-1 rounded-xl px-4 py-3 text-sm font-semibold"
                      >
                        {item.label}
                      </Link>

                      {hasChildren && (
                        <button
                          type="button"
                          onClick={() => toggleExpanded(item.label)}
                          aria-expanded={isExpanded}
                          aria-controls={isExpanded ? submenuId : undefined}
                          aria-label={`Toggle ${item.label} submenu`}
                          className="mr-2 rounded-lg p-2.5 transition hover:bg-violet-100"
                        >
                          <ChevronDown
                            size={18}
                            className={`transition-transform duration-200 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {/* SUBMENU */}

                    {hasChildren && isExpanded && (
                      <div
                        id={submenuId}
                        className="mb-2 ml-5 mt-1 space-y-1 border-l-2 border-violet-100 pl-3"
                      >
                        {item.children?.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={closeMenu}
                            className="block rounded-lg px-3 py-2.5 text-sm text-slate-500 transition hover:bg-violet-50 hover:text-violet-700"
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* =================================
                AUTHENTICATION SECTION
            ================================= */}

            <div className="mt-5 border-t border-slate-100 pt-5">
              {/* AUTH LOADING */}

              {!isInitialized ? (
                <div
                  role="status"
                  className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-500"
                >
                  <Loader2 size={18} className="animate-spin" />
                  Checking your session...
                </div>
              ) : user ? (
                <>
                  {/* ACCOUNT NAVIGATION */}

                  <p className="mb-2 px-3 text-xs font-semibold text-slate-400">
                    YOUR ACCOUNT
                  </p>

                  <nav aria-label="Account navigation" className="space-y-1">
                    {accountMenu.map((item) => {
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={closeMenu}
                          className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
                        >
                          <Icon size={18} className="shrink-0" />

                          {item.label}
                        </Link>
                      );
                    })}
                  </nav>

                  {/* LOGOUT */}

                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    disabled={loggingOut}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loggingOut ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <LogOut size={18} />
                    )}

                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : (
                /* GUEST ACTIONS */

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/login"
                    onClick={closeMenu}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-violet-500 hover:text-violet-700"
                  >
                    Login
                  </Link>

                  <Link
                    href="/register"
                    onClick={closeMenu}
                    className="rounded-xl bg-violet-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-violet-700"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
