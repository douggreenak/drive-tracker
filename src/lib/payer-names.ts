// Payer lookups shared by the pages and the API routes. A `paidBy` value is a `PayerGroup.key`; the
// iPhone app lets the user add groups beyond the two built-ins, so never assume it is one of those.
export interface Payer {
  key: string;
  name: string;
  isArchived?: boolean;
}

export const BUILT_IN_PAYERS: Payer[] = [
  { key: "SELF", name: "Me" },
  { key: "PARENTS", name: "Parents" },
];

export function payerName(key: string, groups: Payer[]): string {
  return groups.find((g) => g.key === key)?.name ?? BUILT_IN_PAYERS.find((g) => g.key === key)?.name ?? "Unknown payer";
}

/** Spending per payer, largest first, leaving out those with none. */
export function payerTotals(rows: { paidBy: string; spent: number }[], groups: Payer[]): { key: string; name: string; spent: number }[] {
  const sums = new Map<string, number>();
  for (const r of rows) sums.set(r.paidBy, (sums.get(r.paidBy) ?? 0) + r.spent);
  return [...sums.entries()]
    .filter(([, spent]) => spent > 0)
    .map(([key, spent]) => ({ key, name: payerName(key, groups), spent: Math.round(spent * 100) / 100 }))
    .sort((a, b) => b.spent - a.spent);
}
