import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AddExpenseForm } from "@/components/groups/add-expense-form";
import { ExpenseFeed } from "@/components/groups/expense-feed";
import { GroupHeader } from "@/components/groups/group-header";
import { MemberRoster } from "@/components/groups/member-roster";
import { SimplifiedBalances } from "@/components/groups/simplified-balances";
import { createClient } from "@/lib/supabase/server";
import type { ExpenseWithSplits, Group, GroupMember } from "@/types/expenses";

type PageParams = { groupId: string };

type ExpenseRow = {
  id: string;
  group_id: string;
  paid_by: string;
  description: string;
  amount_cents: number;
  split_type: "equal" | "exact";
  created_at: string;
  expense_splits: Array<{
    id: string;
    expense_id: string;
    user_id: string;
    owed_cents: number;
    created_at: string;
  }>;
};

function GroupPageFallback() {
  return (
    <div className="mx-auto w-full max-w-3xl animate-pulse space-y-6 px-6 py-10">
      <div className="h-8 w-48 rounded bg-zinc-200" />
      <div className="h-32 rounded-2xl bg-zinc-100" />
      <div className="h-64 rounded-2xl bg-zinc-100" />
    </div>
  );
}

function GroupAccessError({ message }: { message: string }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <h1 className="text-lg font-semibold text-red-900">Cannot open group</h1>
        <p className="mt-2 text-sm text-red-800">{message}</p>
        <Link
          href="/"
          className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:underline"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}

async function GroupWorkspace({ groupId }: PageParams) {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: membership, error: membershipError } = await supabase
    .from("group_members")
    .select("id")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membershipError) {
    return <GroupAccessError message={membershipError.message} />;
  }
  if (!membership) {
    return (
      <GroupAccessError message="You are not a member of this group, or it does not exist." />
    );
  }

  const { data: group, error: groupError } = await supabase
    .from("groups")
    .select("*")
    .eq("id", groupId)
    .maybeSingle();

  if (groupError || !group) {
    return (
      <GroupAccessError
        message={groupError?.message ?? "Group could not be found."}
      />
    );
  }

  const groupRecord = group as Group;

  const { data: memberRows, error: membersError } = await supabase
    .from("group_members")
    .select("*")
    .eq("group_id", groupId)
    .order("joined_at", { ascending: true });

  if (membersError || !memberRows) {
    return (
      <GroupAccessError
        message={membersError?.message ?? "Could not load members."}
      />
    );
  }

  const members = (memberRows as GroupMember[]).map((row) => ({
    userId: row.user_id,
    displayName: row.display_name,
  }));

  const { data: expenseRows, error: expensesError } = await supabase
    .from("expenses")
    .select(
      "id, group_id, paid_by, description, amount_cents, split_type, created_at, expense_splits(id, expense_id, user_id, owed_cents, created_at)",
    )
    .eq("group_id", groupId)
    .order("created_at", { ascending: false });

  if (expensesError) {
    return <GroupAccessError message={expensesError.message} />;
  }

  const expenses: ExpenseWithSplits[] = ((expenseRows ?? []) as ExpenseRow[]).map(
    (row) => ({
      id: row.id,
      group_id: row.group_id,
      paid_by: row.paid_by,
      description: row.description,
      amount_cents: row.amount_cents,
      split_type: row.split_type,
      created_at: row.created_at,
      splits: row.expense_splits ?? [],
    }),
  );

  return (
    <div className="min-h-full flex-1 bg-[radial-gradient(ellipse_at_top,_#ecfdf5_0%,_#fafafa_45%,_#f4f4f5_100%)]">
      <main className="mx-auto w-full max-w-3xl space-y-6 px-6 py-10">
        <GroupHeader
          groupId={groupId}
          name={groupRecord.name}
          inviteCode={groupRecord.invite_code}
          isOwner={groupRecord.created_by === user.id}
        />

        <MemberRoster members={members} />

        <div className="grid gap-6 lg:grid-cols-2">
          <AddExpenseForm
            groupId={groupId}
            currentUserId={user.id}
            members={members}
          />
          <SimplifiedBalances
            groupId={groupId}
            currentUserId={user.id}
            expenses={expenses}
            members={members}
          />
        </div>

        <ExpenseFeed
          groupId={groupId}
          currentUserId={user.id}
          expenses={expenses}
          members={members}
        />
      </main>
    </div>
  );
}

async function GroupPageContent({
  params,
}: {
  params: Promise<PageParams>;
}) {
  const { groupId } = await params;
  return <GroupWorkspace groupId={groupId} />;
}

export default function GroupPage({
  params,
}: {
  params: Promise<PageParams>;
}) {
  return (
    <Suspense fallback={<GroupPageFallback />}>
      <GroupPageContent params={params} />
    </Suspense>
  );
}