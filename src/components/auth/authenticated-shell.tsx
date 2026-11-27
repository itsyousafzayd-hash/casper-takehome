"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type AuthenticatedShellProps = {
  email: string;
  displayName: string | null;
};

export function AuthenticatedShell({
  email,
  displayName,
}: AuthenticatedShellProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setError(null);
    setSigningOut(true);

    const supabase = createClient();
    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setError(signOutError.message);
      setSigningOut(false);
      return;
    }

    router.refresh();
  }

  const label = displayName?.trim() || email;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-6 py-4">
          <div className="min-w-0">
            <p className="text-sm font-medium tracking-wide text-emerald-700">
              Casper
            </p>
            <p className="truncate text-sm text-zinc-600">
              Signed in as{" "}
              <span className="font-medium text-zinc-900">{label}</span>
              {displayName ? (
                <span className="text-zinc-400"> · {email}</span>
              ) : null}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            {signingOut ? "Signing out…" : "Sign Out"}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-10">
        {error && (
          <p
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {/* Phase 3: groups dashboard slot */}
        <section className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-zinc-900">Your groups</h2>
          <p className="mt-2 max-w-sm text-sm text-zinc-500">
            Create or join a group to start tracking shared expenses. This
            dashboard lands in Phase 3.
          </p>
        </section>
      </main>
    </div>
  );
}
