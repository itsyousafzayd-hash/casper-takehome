import { Suspense } from "react";
import { connection } from "next/server";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthenticatedShell } from "@/components/auth/authenticated-shell";
import {
  GroupsDashboard,
  type GroupsDashboardProps,
} from "@/components/groups/groups-dashboard";
import type { GroupListItem } from "@/components/groups/groups-list";
import { createClient } from "@/lib/supabase/server";

type GroupRow = {
  id: string;
  name: string;
  invite_code: string;
  group_members: { count: number }[] | null;
};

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

async function fetchUserGroups(): Promise<{
  groups: GroupListItem[];
  error?: string;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("groups")
    .select("id, name, invite_code, group_members(count)")
    .order("created_at", { ascending: false });

  if (error) {
    return { groups: [], error: error.message };
  }

  return {
    groups: ((data ?? []) as GroupRow[]).map((group) => ({
      id: group.id,
      name: group.name,
      invite_code: group.invite_code,
      memberCount: group.group_members?.[0]?.count ?? 0,
    })),
  };
}

async function HomeContent() {
  // Supabase auth/session code can touch Date.now(); bind this tree to the request.
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const displayName =
      typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : null;

    const { groups, error: groupsError } = await fetchUserGroups();

    const dashboardProps: GroupsDashboardProps = {
      groups,
      groupsError,
      defaultDisplayName: displayName ?? "",
    };

    return (
      <AuthenticatedShell
        email={user.email ?? "Unknown user"}
        displayName={displayName}
      >
        <GroupsDashboard {...dashboardProps} />
      </AuthenticatedShell>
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
