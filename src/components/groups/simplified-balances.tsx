import { simplifyDebts } from "@/lib/debt-simplification";
import { formatCents } from "@/types/expenses";
import type { ExpenseWithSplits, SettlementTransfer } from "@/types/expenses";

export type RosterMember = {
  userId: string;
  displayName: string;
};

type SimplifiedBalancesProps = {
  expenses: ExpenseWithSplits[];
  members: RosterMember[];
};

function displayNameFor(userId: string, members: RosterMember[]): string {
  return (
    members.find((m) => m.userId === userId)?.displayName ??
    userId.slice(0, 8)
  );
}

function computeNetByUser(
  expenses: ExpenseWithSplits[],
  memberIds: string[],
): Map<string, number> {
  const net = new Map<string, number>();
  for (const id of memberIds) {
    net.set(id, 0);
  }
  for (const expense of expenses) {
    net.set(
      expense.paid_by,
      (net.get(expense.paid_by) ?? 0) + expense.amount_cents,
    );
    for (const split of expense.splits) {
      net.set(
        split.user_id,
        (net.get(split.user_id) ?? 0) - split.owed_cents,
      );
    }
  }
  return net;
}

export function SimplifiedBalances({
  expenses,
  members,
}: SimplifiedBalancesProps) {
  const transfers: SettlementTransfer[] =
    expenses.length > 0 ? simplifyDebts(expenses) : [];

  const netByUser = computeNetByUser(
    expenses,
    members.map((m) => m.userId),
  );

  const nets = members
    .map((member) => ({
      ...member,
      netCents: netByUser.get(member.userId) ?? 0,
    }))
    .filter((row) => row.netCents !== 0);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-zinc-900">
        Simplified balances
      </h2>
      <p className="mt-1 text-sm text-zinc-500">
        Net position after all expenses, plus minimal settlement transfers.
      </p>

      {expenses.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">
          Add an expense to see balances.
        </p>
      ) : (
        <>
          {nets.length > 0 && (
            <ul className="mt-4 space-y-2">
              {nets.map((row) => (
                <li
                  key={row.userId}
                  className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-sm"
                >
                  <span className="font-medium text-zinc-800">
                    {row.displayName}
                  </span>
                  <span
                    className={
                      row.netCents > 0
                        ? "font-semibold text-emerald-700"
                        : "font-semibold text-red-600"
                    }
                  >
                    {row.netCents > 0 ? "+" : ""}
                    {formatCents(row.netCents)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {transfers.length > 0 ? (
            <div className="mt-5 border-t border-zinc-100 pt-4">
              <h3 className="text-sm font-semibold text-zinc-800">
                Suggested transfers
              </h3>
              <ul className="mt-2 space-y-2">
                {transfers.map((transfer, index) => (
                  <li
                    key={`${transfer.fromUserId}-${transfer.toUserId}-${index}`}
                    className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-sm text-zinc-800"
                  >
                    <span className="font-medium">
                      {displayNameFor(transfer.fromUserId, members)}
                    </span>{" "}
                    pays{" "}
                    <span className="font-semibold text-emerald-800">
                      {formatCents(transfer.amountCents)}
                    </span>{" "}
                    to{" "}
                    <span className="font-medium">
                      {displayNameFor(transfer.toUserId, members)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-500">Everyone is settled up.</p>
          )}
        </>
      )}
    </section>
  );
}