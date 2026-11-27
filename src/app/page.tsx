import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthenticatedShell } from "@/components/auth/authenticated-shell";
import { createClient } from "@/lib/supabase/server";

function HomeFallback() {
  return (
    <div className="flex flex-1 items-center justify-center bg-[radial-gradient(ellipse_at_top,_#ecfdf5_0%,_#fafafa_55%,_#f4f4f5_100%)] px-4 py-16">
      <div className="w-full max-w-md animate-pulse rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="mx-auto h-3 w-16 rounded bg-zinc-200" />
        <div className="mx-auto mt-4 h-7 w-48 rounded bg-zinc-200" />
        <div className="mx-auto mt-3 h-4 w-56 rounded bg-zinc-100" />
        <div className="mt-8 h-10 rounded-lg bg-zinc-100" />
        <div className="mt-4 h-10 rounded-lg bg-zinc-100" />
        <div className="mt-4 h-10 rounded-lg bg-zinc-100" />
        <div className="mt-6 h-10 rounded-lg bg-zinc-200" />
      </div>
    </div>
  );
}

async function HomeContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const displayName =
      typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : null;

    return (
      <AuthenticatedShell
        email={user.email ?? "Unknown user"}
        displayName={displayName}
      />
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-[radial-gradient(ellipse_at_top,_#ecfdf5_0%,_#fafafa_55%,_#f4f4f5_100%)] px-4 py-16">
      <AuthForm />
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}
