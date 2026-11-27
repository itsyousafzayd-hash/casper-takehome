"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Users } from "lucide-react";

export type GroupListItem = {
  id: string;
  name: string;
  invite_code: string;
  memberCount: number;
};

type GroupsListProps = {
  groups: GroupListItem[];
};

function InviteCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-xs tracking-wider text-zinc-700 transition hover:bg-zinc-100"
      aria-label={`Copy invite code ${code}`}
    >
      {code}
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
      ) : (
        <Copy className="h-3.5 w-3.5 text-zinc-400" aria-hidden />
      )}
    </button>
  );
}

export function GroupsList({ groups }: GroupsListProps) {
  if (groups.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 px-6 py-12 text-center">
        <h3 className="text-base font-semibold text-zinc-900">No groups yet</h3>
        <p className="mt-2 text-sm text-zinc-500">
          Create a group or join one with an invite code to get started.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      {groups.map((group) => (
        <li key={group.id}>
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <Link
                href={`/groups/${group.id}`}
                className="text-base font-semibold text-zinc-900 transition hover:text-emerald-700"
              >
                {group.name}
              </Link>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" aria-hidden />
                  {group.memberCount}{" "}
                  {group.memberCount === 1 ? "member" : "members"}
                </span>
                <InviteCodeButton code={group.invite_code} />
              </div>
            </div>

            <Link
              href={`/groups/${group.id}`}
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Open
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
