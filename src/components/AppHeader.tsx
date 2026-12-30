"use client";

import Link from "next/link";
import { LayoutDashboard, LogOut, TrainFront, User } from "lucide-react";
import type { PublicUser } from "@/lib/auth";

interface AppHeaderProps {
  user: PublicUser | null;
  onSignOut?: () => void;
  rightSlot?: React.ReactNode;
}

export function AppHeader({ user, onSignOut, rightSlot }: AppHeaderProps) {
  return (
    <header className="border-b-2 border-[#2a1d10] bg-gradient-to-b from-[#e8d6a8] to-[#d9c393] text-[#2a1d10] shadow-[0_4px_18px_rgba(10,6,2,0.45)]">
      <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 text-[#2a1d10] no-underline hover:opacity-90"
        >
          {/* Brass Rivet Medallion Emblem */}
          <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#2a1d10] bg-[#b98f43] text-[#2a1d10] shadow-[inset_0_0_0_2px_#e9d7a6]">
            <TrainFront className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-2xl leading-none tracking-wide text-[#2a1d10]">
              The Iron Frontier
            </span>
            <span className="font-display text-xs italic tracking-[0.14em] text-[#7a2a1e]">
              Ticket to Ride · Railways of the United States
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="flex flex-wrap items-center gap-2 sm:gap-2.5"
        >
          {rightSlot}
          <Link
            href="/dashboard"
            className="btn-parchment inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition"
          >
            <LayoutDashboard
              className="h-4 w-4 text-[#7a2a1e]"
              aria-hidden="true"
            />
            <span>Dashboard</span>
          </Link>

          {user && (
            <div className="frontier-inset flex min-h-10 items-center gap-2 rounded-lg px-3 py-1 text-sm">
              <User className="h-4 w-4 text-[#8a6424]" aria-hidden="true" />
              <span className="max-w-[140px] truncate font-display text-base text-[#2a1d10]">
                {user.displayName}
              </span>
              {user.isGuest && (
                <span className="rounded border border-[#8a6424] bg-[#d9c393] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#2a1d10]">
                  Guest
                </span>
              )}
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-[#59442b] transition hover:bg-[#2a1d10]/10 hover:text-[#7a2a1e] cursor-pointer"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
