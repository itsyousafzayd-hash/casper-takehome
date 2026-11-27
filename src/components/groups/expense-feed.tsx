"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteExpense } from "@/app/actions/expenses";
import { formatCents } from "@/types/expenses";
import type { ExpenseWithSplits } from "@/types/expenses";

export type ExpenseFeedMember = {
  userId: string;
  displayName: string;
};

type ExpenseFeedProps = {
  groupId: string;
  currentUserId: string;
  expenses: ExpenseWithSplits[];
  members: ExpenseFeedMember[];
};

function nameFor(userId: string, members: ExpenseFeedMember[]): string {
  return members.find((m) => m.userId === userId)?.displayName ?? "Member";
}

export function ExpenseFeed({
  groupId,
  currentUserId,
  expenses,
  members,
}: ExpenseFeedProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(expenseId: string) {
    if (deletingId) {
      return;
    }
    setError(null);
    setDeletingId(expenseId);
    const result = await deleteExpense(expenseId, groupId);
    setDeletingId(null);

    if (result.error) {
      setError(result.error);
      return;
    }

    router.refresh();
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-zinc-900">Expenses</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Recent shared costs and how they were split.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {expenses.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-zinc-200 bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-500">
          No expenses yet. Add one above to start tracking splits — balances
          show {formatCents(0)} until then.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {expenses.map((expense) => {
            const canDelete = expense.paid_by === currentUserId;
            return (
              <li
                key={expense.id}
                className="rounded-xl border border-zinc-100 bg-zinc-50/80 px-4 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-900">
                      {expense.description}
                    </p>
                    <p className="mt-0.5 text-sm text-zinc-600">
                      Paid by{" "}
                      <span className="font-medium">
                        {nameFor(expense.paid_by, members)}
                      </span>
                      {" · "}
                      <span className="font-semibold text-zinc-900">
                        {formatCents(expense.amount_cents)}
                      </span>
                      {" · "}
                      <span className="capitalize">{expense.split_type}</span>
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(expense.id)}
                      disabled={deletingId === expense.id}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                      aria-label={`Delete ${expense.description}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      {deletingId === expense.id ? "…" : "Delete"}
                    </button>
                  )}
                </div>
                <ul className="mt-2 space-y-0.5 border-t border-zinc-200/80 pt-2">
                  <li className="flex justify-between text-xs text-zinc-600">
                    <span>
                      {nameFor(expense.paid_by, members)}{" "}
                      <span className="font-medium text-emerald-700">paid</span>
                    </span>
                    <span className="font-semibold text-emerald-800">
                      {formatCents(expense.amount_cents)}
                    </span>
                  </li>
                  {expense.splits
                    .filter((split) => split.user_id !== expense.paid_by)
                    .map((split) => (
                      <li
                        key={split.id}
                        className="flex justify-between text-xs text-zinc-600"
                      >
                        <span>
                          {nameFor(split.user_id, members)}{" "}
                          <span className="text-zinc-500">owes</span>
                        </span>
                        <span className="font-medium text-zinc-800">
                          {formatCents(split.owed_cents)}
                        </span>
                      </li>
                    ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}