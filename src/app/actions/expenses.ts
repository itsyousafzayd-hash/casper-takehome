"use server";

import { revalidatePath } from "next/cache";
import { splitEquallyCents } from "@/lib/debt-simplification";
import { parseDollarsInput } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import type { SplitType } from "@/types/expenses";

export type ExpenseActionResult = { error?: string };

function readTrimmed(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readMemberIds(formData: FormData): string[] {
  return formData
    .getAll("member_ids")
    .filter((value): value is string => typeof value === "string")
    .map((id) => id.trim())
    .filter(Boolean);
}

async function verifyGroupMember(
  groupId: string,
  userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("group_members")
    .select("id")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }
  if (!data) {
    return { ok: false, error: "You are not a member of this group." };
  }
  return { ok: true };
}

export async function createExpense(
  formData: FormData,
): Promise<ExpenseActionResult> {
  const groupId = readTrimmed(formData, "group_id");
  const description = readTrimmed(formData, "description");
  const amountInput = readTrimmed(formData, "amount");
  const paidBy = readTrimmed(formData, "paid_by");
  const splitTypeRaw = readTrimmed(formData, "split_type");
  const memberIds = readMemberIds(formData);

  if (!groupId) {
    return { error: "Group is required." };
  }
  if (!description) {
    return { error: "Description is required." };
  }
  if (!amountInput) {
    return { error: "Amount is required." };
  }
  if (splitTypeRaw !== "equal" && splitTypeRaw !== "exact") {
    return { error: "Split type must be equal or exact." };
  }
  const splitType = splitTypeRaw as SplitType;

  const amountParsed = parseDollarsInput(amountInput);
  if (!amountParsed.ok) {
    return { error: amountParsed.error };
  }
  const amountCents = amountParsed.cents;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "You must be signed in to add an expense." };
  }

  if (paidBy !== user.id) {
    return { error: "You can only record expenses you paid for." };
  }

  const membership = await verifyGroupMember(groupId, user.id);
  if (!membership.ok) {
    return membership;
  }

  const { data: roster, error: rosterError } = await supabase
    .from("group_members")
    .select("user_id")
    .eq("group_id", groupId);

  if (rosterError || !roster) {
    return { error: rosterError?.message ?? "Could not load group members." };
  }

  const rosterIds = new Set(roster.map((row) => row.user_id));
  if (!memberIds.every((id) => rosterIds.has(id))) {
    return { error: "All selected members must belong to this group." };
  }
  if (!rosterIds.has(paidBy)) {
    return { error: "Payer must be a group member." };
  }

  const splitMemberIds = memberIds.includes(paidBy)
    ? memberIds
    : [...memberIds, paidBy];

  if (splitMemberIds.length === 0) {
    return { error: "Select at least one member to split with." };
  }

  let splitRows: { user_id: string; owed_cents: number }[];

  if (splitType === "equal") {
    try {
      splitRows = splitEquallyCents(amountCents, splitMemberIds).map((share) => ({
        user_id: share.userId,
        owed_cents: share.owedCents,
      }));
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "Invalid equal split.",
      };
    }
  } else {
    splitRows = [];
    let sumCents = 0;

    for (const userId of splitMemberIds) {
      const centsKey = `exact_cents_${userId}`;
      const raw = readTrimmed(formData, centsKey);
      if (!raw) {
        return { error: "Enter an exact split amount for each selected member." };
      }
      const owedParsed = parseDollarsInput(raw, { allowZero: true });
      if (!owedParsed.ok) {
        return {
          error: `Invalid split for member: ${owedParsed.error}`,
        };
      }
      const owedCents = owedParsed.cents;
      splitRows.push({ user_id: userId, owed_cents: owedCents });
      sumCents += owedCents;
    }

    if (sumCents !== amountCents) {
      return {
        error: `Exact splits must sum to ${amountCents} cents (currently ${sumCents} cents).`,
      };
    }
  }

  const { data: expense, error: expenseError } = await supabase
    .from("expenses")
    .insert({
      group_id: groupId,
      paid_by: paidBy,
      description,
      amount_cents: amountCents,
      split_type: splitType,
    })
    .select("id")
    .single();

  if (expenseError || !expense) {
    return { error: expenseError?.message ?? "Could not create expense." };
  }

  const { error: splitsError } = await supabase.from("expense_splits").insert(
    splitRows.map((row) => ({
      expense_id: expense.id,
      user_id: row.user_id,
      owed_cents: row.owed_cents,
    })),
  );

  if (splitsError) {
    await supabase.from("expenses").delete().eq("id", expense.id);
    return { error: splitsError.message };
  }

  revalidatePath(`/groups/${groupId}`);
  return {};
}

export async function recordSettlement(
  groupId: string,
  fromUserId: string,
  toUserId: string,
  amountCents: number,
): Promise<ExpenseActionResult> {
  if (!groupId || !fromUserId || !toUserId) {
    return { error: "Settlement details are incomplete." };
  }
  if (fromUserId === toUserId) {
    return { error: "Settlement requires two different people." };
  }
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    return { error: "Settlement amount must be a positive integer number of cents." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "You must be signed in to record a settlement." };
  }

  if (user.id !== fromUserId) {
    return {
      error: "Only the person paying can record this settlement (you must be the debtor).",
    };
  }

  const membership = await verifyGroupMember(groupId, user.id);
  if (!membership.ok) {
    return membership;
  }

  const { data: roster, error: rosterError } = await supabase
    .from("group_members")
    .select("user_id, display_name")
    .eq("group_id", groupId);

  if (rosterError || !roster) {
    return { error: rosterError?.message ?? "Could not load group members." };
  }

  const rosterIds = new Set(roster.map((row) => row.user_id));
  if (!rosterIds.has(fromUserId) || !rosterIds.has(toUserId)) {
    return { error: "Both people must be members of this group." };
  }

  const nameFor = (id: string) =>
    roster.find((row) => row.user_id === id)?.display_name ?? "Member";

  const description = `Settlement: ${nameFor(fromUserId)} → ${nameFor(toUserId)}`;

  const { data: expense, error: expenseError } = await supabase
    .from("expenses")
    .insert({
      group_id: groupId,
      paid_by: fromUserId,
      description,
      amount_cents: amountCents,
      split_type: "exact",
    })
    .select("id")
    .single();

  if (expenseError || !expense) {
    return { error: expenseError?.message ?? "Could not record settlement." };
  }

  const { error: splitsError } = await supabase.from("expense_splits").insert({
    expense_id: expense.id,
    user_id: toUserId,
    owed_cents: amountCents,
  });

  if (splitsError) {
    await supabase.from("expenses").delete().eq("id", expense.id);
    return { error: splitsError.message };
  }

  revalidatePath(`/groups/${groupId}`);
  return {};
}

export async function deleteExpense(
  expenseId: string,
  groupId: string,
): Promise<ExpenseActionResult> {
  if (!expenseId || !groupId) {
    return { error: "Expense and group are required." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "You must be signed in to delete an expense." };
  }

  const membership = await verifyGroupMember(groupId, user.id);
  if (!membership.ok) {
    return membership;
  }

  const { data: expense, error: fetchError } = await supabase
    .from("expenses")
    .select("id, paid_by, group_id")
    .eq("id", expenseId)
    .eq("group_id", groupId)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }
  if (!expense) {
    return { error: "Expense not found." };
  }
  if (expense.paid_by !== user.id) {
    return { error: "Only the payer can delete this expense." };
  }

  const { error: deleteError } = await supabase
    .from("expenses")
    .delete()
    .eq("id", expenseId);

  if (deleteError) {
    return { error: deleteError.message };
  }

  revalidatePath(`/groups/${groupId}`);
  return {};
}