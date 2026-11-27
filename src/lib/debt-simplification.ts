import type {
  ExpenseWithSplits,
  MemberBalance,
  SettlementTransfer,
} from "@/types/expenses";

export type EqualSplitShare = {
  userId: string;
  owedCents: number;
};

function assertPositiveIntegerCents(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive integer number of cents`);
  }
}

/**
 * Split totalCents equally across memberIds (in order).
 * Any remainder cents are assigned one at a time to the first members.
 */
export function splitEquallyCents(
  totalCents: number,
  memberIds: string[],
): EqualSplitShare[] {
  assertPositiveIntegerCents(totalCents, "totalCents");

  if (memberIds.length === 0) {
    throw new Error("memberIds must be non-empty");
  }

  const memberCount = memberIds.length;
  const baseCents = Math.trunc(totalCents / memberCount);
  const remainderCents = totalCents % memberCount;

  return memberIds.map((userId, index) => ({
    userId,
    owedCents: baseCents + (index < remainderCents ? 1 : 0),
  }));
}

function isMemberBalanceArray(
  input: MemberBalance[] | ExpenseWithSplits[],
): input is MemberBalance[] {
  if (input.length === 0) {
    return true;
  }
  const first = input[0];
  return "netCents" in first && "userId" in first && !("paid_by" in first);
}

function netBalancesFromExpenses(
  expenses: ExpenseWithSplits[],
): Map<string, number> {
  const netByUser = new Map<string, number>();

  function add(userId: string, deltaCents: number) {
    netByUser.set(userId, (netByUser.get(userId) ?? 0) + deltaCents);
  }

  for (const expense of expenses) {
    add(expense.paid_by, expense.amount_cents);
    for (const split of expense.splits) {
      add(split.user_id, -split.owed_cents);
    }
  }

  return netByUser;
}

function netBalancesFromMembers(balances: MemberBalance[]): Map<string, number> {
  const netByUser = new Map<string, number>();
  for (const balance of balances) {
    netByUser.set(balance.userId, balance.netCents);
  }
  return netByUser;
}

/**
 * Greedy settlement: match largest debtors with largest creditors until nets clear.
 * All amounts are strictly integer cents.
 */
export function simplifyDebts(
  balancesOrExpenses: MemberBalance[] | ExpenseWithSplits[],
): SettlementTransfer[] {
  const netByUser = isMemberBalanceArray(balancesOrExpenses)
    ? netBalancesFromMembers(balancesOrExpenses)
    : netBalancesFromExpenses(balancesOrExpenses);

  const creditors: { userId: string; cents: number }[] = [];
  const debtors: { userId: string; cents: number }[] = [];

  for (const [userId, netCents] of netByUser) {
    if (netCents > 0) {
      creditors.push({ userId, cents: netCents });
    } else if (netCents < 0) {
      debtors.push({ userId, cents: -netCents });
    }
  }

  creditors.sort((a, b) => b.cents - a.cents || a.userId.localeCompare(b.userId));
  debtors.sort((a, b) => b.cents - a.cents || a.userId.localeCompare(b.userId));

  const transfers: SettlementTransfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const transferCents = Math.min(
      debtors[debtorIndex].cents,
      creditors[creditorIndex].cents,
    );

    if (transferCents > 0) {
      transfers.push({
        fromUserId: debtors[debtorIndex].userId,
        toUserId: creditors[creditorIndex].userId,
        amountCents: transferCents,
      });
    }

    debtors[debtorIndex].cents -= transferCents;
    creditors[creditorIndex].cents -= transferCents;

    if (debtors[debtorIndex].cents === 0) {
      debtorIndex += 1;
    }
    if (creditors[creditorIndex].cents === 0) {
      creditorIndex += 1;
    }
  }

  return transfers;
}

/** Sum owed cents from an equal split (for tests and callers). */
export function sumSplitShares(shares: EqualSplitShare[]): number {
  return shares.reduce((sum, share) => sum + share.owedCents, 0);
}