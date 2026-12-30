import Link from "next/link";
import { ArrowLeft, BarChart3, Clock, Trophy, UserCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { AppHeader } from "@/components/AppHeader";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-dvh flex flex-col">
      <AppHeader user={user} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6"
      >
        <div className="mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-display text-base text-[#efe1bd] hover:text-[#f2c86b] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Union Depot Lobby</span>
          </Link>
        </div>

        <div className="frontier-plaque rounded-xl p-6 sm:p-8">
          <div className="border-b border-[#8a6424]/50 pb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8a6424] bg-[#f4ebd2] px-3 py-1 font-display text-xs italic text-[#7a2a1e]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reserved for Phase 2</span>
            </span>
            <h1 className="mt-3 font-display text-4xl text-[#2a1d10]">
              Conductor&apos;s Ledger &amp; Dashboard
            </h1>
            <p className="mt-1.5 text-sm text-[#59442b]">
              Your account authentication is active and ready. Career match
              history, ELO standings, route completion rates, and stats charts
              will be added here next.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="frontier-inset rounded-lg p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#59442b]">
                <UserCheck
                  className="h-4 w-4 text-[#7a2a1e]"
                  aria-hidden="true"
                />
                <span>Account Status</span>
              </div>
              <div className="mt-2 font-display text-xl text-[#2a1d10]">
                {user ? user.displayName : "Not Signed In"}
              </div>
              <div className="mt-0.5 text-xs text-[#59442b]">
                {user
                  ? user.isGuest
                    ? "Guest Session"
                    : `@${user.username} · ${user.email}`
                  : "Sign in from the depot to register."}
              </div>
            </div>

            <div className="frontier-inset rounded-lg p-4 opacity-80">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#59442b]">
                <Trophy
                  className="h-4 w-4 text-[#8a6424]"
                  aria-hidden="true"
                />
                <span>Career Record</span>
              </div>
              <div className="mt-2 font-display text-xl text-[#2a1d10]">
                Coming Soon
              </div>
              <div className="mt-0.5 text-xs text-[#59442b]">
                Wins, Longest Path awards &amp; average fare
              </div>
            </div>

            <div className="frontier-inset rounded-lg p-4 opacity-80">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#59442b]">
                <BarChart3
                  className="h-4 w-4 text-[#8a6424]"
                  aria-hidden="true"
                />
                <span>Dispatch Analytics</span>
              </div>
              <div className="mt-2 font-display text-xl text-[#2a1d10]">
                Coming Soon
              </div>
              <div className="mt-0.5 text-xs text-[#59442b]">
                Recent rooms, replays &amp; leaderboard
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <Link
              href="/"
              className="btn-brass inline-flex min-h-11 items-center gap-2 rounded-lg px-5 py-2.5 font-display text-base tracking-wide transition"
            >
              <span>Return to the Rails</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
