export type SplitType = "equal" | "exact";

export interface Group {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  created_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  display_name: string;
  joined_at: string;
}

export interface Expense {
  id: string;
  group_id: string;
  paid_by: string;
  description: string;
  amount_cents: number;
  split_type: SplitType;
  created_at: string;
}

export interface ExpenseSplit {
  id: string;
  expense_id: string;
  user_id: string;
  owed_cents: number;
  created_at: string;
}

export interface ExpenseWithSplits extends Expense {
  splits: ExpenseSplit[];
}

export interface MemberBalance {
  userId: string;
  displayName: string;
  netCents: number;
}

export interface SettlementTransfer {
  fromUserId: string;
  toUserId: string;
  amountCents: number;
}

/** Convert a dollar amount (string or number) to integer cents. */
export function dollarsToCents(input: string | number): number {
  const dollars = typeof input === "string" ? Number.parseFloat(input) : input;
  if (!Number.isFinite(dollars)) {
    return 0;
  }
  return Math.round(dollars * 100);
}

/** Format integer cents as a dollar string (e.g. 1234 → "$12.34"). */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(cents);
  const dollars = Math.floor(absolute / 100);
  const remainder = absolute % 100;
  return `${sign}$${dollars}.${remainder.toString().padStart(2, "0")}`;
}
