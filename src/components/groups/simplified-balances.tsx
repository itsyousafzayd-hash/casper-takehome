"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { recordSettlement } from "@/app/actions/expenses";
import { simplifyDebts } from "@/lib/debt-simplification";
import { formatCents } from "@/types/expenses";
import type { ExpenseWithSplits, SettlementTransfer } from "@/types/expenses";

export type RosterMember = {
  userId: string;
  displayName: string;
};

type SimplifiedBalancesProps = {
  groupId: string;
  currentUserId: string;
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

function SettlementRow({
  groupId,
  transfer,
  members,
  currentUserId,
  settlingKey,
  onSettleStart,
  onSettleEnd,
}: {
  groupId: string;
  transfer: SettlementTransfer;
  members: RosterMember[];
  currentUserId: string;
  settlingKey: string | null;
  onSettleStart: (key: string) => void;
  onSettleEnd: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const rowKey = `${transfer.fromUserId}-${transfer.toUserId}-${transfer.amountCents}`;
  const canRecord = currentUserId === transfer.fromUserId;
  const isSettling = settlingKey === rowKey;

  async function handleRecord() {
    if (isSettling || settlingKey !== null) {
      return;
    }
    setError(null);
    onSettleStart(rowKey);

    const result = await recordSettlement(
      groupId,
      transfer.fromUserId,
      transfer.toUserId,
      transfer.amountCents,
    );

    onSettleEnd();

    if (result.error) {
      setError(result.error);
      return;
    }

    router.refresh();
  }

  return (
    <li className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-sm text-zinc-800">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>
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
        </p>
        {canRecord ? (
          <button
            type="button"
            onClick={handleRecord}
            disabled={isSettling || settlingKey !== null}
            className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSettling ? "Recording…" : "Record payment"}
          </button>
        ) : (
          <span className="text-xs text-zinc-500">
            {displayNameFor(transfer.fromUserId, members)} can record when they
            pay.
          </span>
        )}
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </li>
  );
}

export function SimplifiedBalances({
  groupId,
  currentUserId,
  expenses,
  members,
}: SimplifiedBalancesProps) {
  const [settlingKey, setSettlingKey] = useState<string | null>(null);

  const transfers: SettlementTransfer[] =
    expenses.length > 0 ? simplifyDebts(expenses) : [];

  const netByUser = computeNetByUser(
    expenses,
    members.map((m) => m.userId),
  );

  const nets = members.map((member) => ({
    ...member,
    netCents: netByUser.get(member.userId) ?? 0,
  }));

  const unsettledNets = nets.filter((row) => row.netCents !== 0);
  const allSettled =
    expenses.length > 0 && transfers.length === 0 && unsettledNets.length === 0;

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
          No expenses yet. Everyone is at {formatCents(0)}.
        </p>
      ) : (
        <>
          {unsettledNets.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {unsettledNets.map((row) => (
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
          ) : (
            <p className="mt-4 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
              All members are settled at {formatCents(0)}.
            </p>
          )}

          {transfers.length > 0 ? (
            <div className="mt-5 border-t border-zinc-100 pt-4">
              <h3 className="text-sm font-semibold text-zinc-800">
                Suggested transfers
              </h3>
              <ul className="mt-2 space-y-2">
                {transfers.map((transfer, index) => (
                  <SettlementRow
                    key={`${transfer.fromUserId}-${transfer.toUserId}-${index}`}
                    groupId={groupId}
                    transfer={transfer}
                    members={members}
                    currentUserId={currentUserId}
                    settlingKey={settlingKey}
                    onSettleStart={setSettlingKey}
                    onSettleEnd={() => setSettlingKey(null)}
                  />
                ))}
              </ul>
            </div>
          ) : allSettled ? (
            <p className="mt-4 text-sm font-medium text-emerald-700">
              Everyone is settled up ({formatCents(0)} owed).
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}