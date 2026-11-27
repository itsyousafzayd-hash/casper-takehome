"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createExpense } from "@/app/actions/expenses";
import { parseDollarsInput } from "@/lib/money";
import type { SplitType } from "@/types/expenses";

export type ExpenseFormMember = {
  userId: string;
  displayName: string;
};

type AddExpenseFormProps = {
  groupId: string;
  currentUserId: string;
  members: ExpenseFormMember[];
};

export function AddExpenseForm({
  groupId,
  currentUserId,
  members,
}: AddExpenseFormProps) {
  const router = useRouter();
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [paidBy, setPaidBy] = useState(currentUserId);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(members.map((m) => m.userId)),
  );

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const selectedMembers = useMemo(
    () => members.filter((m) => selectedIds.has(m.userId)),
    [members, selectedIds],
  );

  function toggleMember(userId: string) {
    if (userId === paidBy) {
      return;
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    setError(null);
    setSuccess(null);

    if (selectedMembers.length === 0) {
      setError("Select at least one member.");
      return;
    }

    const form = event.currentTarget;
    const amountField = form.elements.namedItem(
      "amount",
    ) as HTMLInputElement | null;
    const amountRaw = amountField?.value ?? "";
    const amountParsed = parseDollarsInput(amountRaw);
    if (!amountParsed.ok) {
      setError(amountParsed.error);
      return;
    }

    if (splitType === "exact") {
      let splitSum = 0;
      for (const member of selectedMembers) {
        const field = form.elements.namedItem(
          `exact_cents_${member.userId}`,
        ) as HTMLInputElement | null;
        const raw = field?.value ?? "";
        const splitParsed = parseDollarsInput(raw, { allowZero: true });
        if (!splitParsed.ok) {
          setError(`${member.displayName}: ${splitParsed.error}`);
          return;
        }
        splitSum += splitParsed.cents;
      }
      if (splitSum !== amountParsed.cents) {
        setError(
          `Exact splits must sum to the total amount (${splitSum}¢ vs ${amountParsed.cents}¢).`,
        );
        return;
      }
    }

    setPending(true);
    const formData = new FormData(form);
    formData.set("group_id", groupId);
    formData.set("split_type", splitType);
    formData.delete("member_ids");
    for (const member of selectedMembers) {
      formData.append("member_ids", member.userId);
    }

    const result = await createExpense(formData);
    setPending(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setSuccess("Expense added.");
    form.reset();
    setSplitType("equal");
    setPaidBy(currentUserId);
    setSelectedIds(new Set(members.map((m) => m.userId)));
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
    >
      <div>
        <h2 className="text-base font-semibold text-zinc-900">Add expense</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Split costs equally or enter exact amounts per member (integer cents
          under the hood).
        </p>
      </div>

      <input type="hidden" name="group_id" value={groupId} />

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-zinc-700">Description</span>
        <input
          name="description"
          required
          placeholder="Groceries, rent, dinner…"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-zinc-700">Amount (USD)</span>
        <input
          name="amount"
          required
          inputMode="decimal"
          placeholder="24.50"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-zinc-700">Paid by</span>
        <select
          name="paid_by"
          value={paidBy}
          onChange={(e) => {
            const nextPayer = e.target.value;
            setPaidBy(nextPayer);
            setSelectedIds((prev) => {
              const next = new Set(prev);
              next.add(nextPayer);
              return next;
            });
          }}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        >
          {members.map((member) => (
            <option key={member.userId} value={member.userId}>
              {member.displayName}
              {member.userId === currentUserId ? " (you)" : ""}
            </option>
          ))}
        </select>
        <p className="text-xs text-zinc-500">
          Only expenses you paid for can be saved (must match your account).
        </p>
      </label>

      <fieldset>
        <legend className="text-sm font-medium text-zinc-700">Split type</legend>
        <div className="mt-2 flex gap-4 text-sm">
          <label className="inline-flex items-center gap-2">
            <input
              type="radio"
              name="split_type_ui"
              checked={splitType === "equal"}
              onChange={() => setSplitType("equal")}
            />
            Equal
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="radio"
              name="split_type_ui"
              checked={splitType === "exact"}
              onChange={() => setSplitType("exact")}
            />
            Exact
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-zinc-700">
          Split with members
        </legend>
        <div className="mt-2 space-y-2">
          {members.map((member) => {
            const isPayer = member.userId === paidBy;
            return (
              <label
                key={member.userId}
                className="flex items-center gap-2 text-sm text-zinc-800"
              >
                <input
                  type="checkbox"
                  checked={selectedIds.has(member.userId)}
                  disabled={isPayer}
                  onChange={() => toggleMember(member.userId)}
                />
                {member.displayName}
                {isPayer ? (
                  <span className="text-xs font-medium text-emerald-700">
                    (payer — always included)
                  </span>
                ) : null}
              </label>
            );
          })}
        </div>
      </fieldset>

      {splitType === "exact" && (
        <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <p className="text-xs font-medium text-zinc-600">
            Exact split (USD) — must sum to total amount
          </p>
          {selectedMembers.map((member) => {
            const isPayer = member.userId === paidBy;
            return (
              <label key={member.userId} className="block space-y-1">
                <span className="text-xs text-zinc-600">
                  {member.displayName}
                  {isPayer ? " (their share of the bill)" : " (owes)"}
                </span>
                <input
                  name={`exact_cents_${member.userId}`}
                  required
                  inputMode="decimal"
                  placeholder="0.00"
                  className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm"
                />
              </label>
            );
          })}
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Add expense"}
      </button>
    </form>
  );
}