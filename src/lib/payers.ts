"use client";

import { useEffect, useMemo, useState } from "react";
import { BUILT_IN_PAYERS, payerName, type Payer } from "@/lib/payer-names";

/** The user's payer groups. Shows the two built-ins until (or unless) the list loads. */
export function usePayers() {
  const [groups, setGroups] = useState<Payer[]>(BUILT_IN_PAYERS);

  useEffect(() => {
    fetch("/api/payer-groups")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((list: Payer[]) => { if (Array.isArray(list) && list.length) setGroups(list); })
      .catch(() => {});
  }, []);

  return useMemo(() => {
    const nameOf = (key: string) => payerName(key, groups);
    return {
      nameOf,
      /** "I pay", "Parents pay", "Grandma pays" */
      payText: (key: string) => {
        const name = nameOf(key);
        return name === "Me" ? "I pay" : name === "Parents" ? "Parents pay" : `${name} pays`;
      },
      /** What a picker offers: active groups, plus `current` even if it has since been archived. */
      options: (current?: string): Payer[] => {
        const active = groups.filter((g) => !g.isArchived);
        if (!current || active.some((g) => g.key === current)) return active;
        return [...active, { key: current, name: nameOf(current) }];
      },
    };
  }, [groups]);
}

export function payerBadgeStyle(key: string) {
  if (key === "SELF") return { background: "var(--md-primary-container)", color: "var(--md-on-primary-container)" };
  if (key === "PARENTS") return { background: "var(--md-tertiary-container)", color: "var(--md-on-surface)" };
  return { background: "var(--md-surface-container-high)", color: "var(--md-on-surface)" };
}

const EXTRA_COLORS = ["#e8a33d", "#4fa3a5", "#b56576", "#7d8cc4", "#8a9a5b"];
/** Solid chart colour for a payer; `index` is its position in the list being drawn. */
export function payerColor(key: string, index: number): string {
  if (key === "SELF") return "var(--md-primary)";
  if (key === "PARENTS") return "var(--md-tertiary)";
  return EXTRA_COLORS[index % EXTRA_COLORS.length];
}
