import { Users } from "lucide-react";

export type RosterMember = {
  userId: string;
  displayName: string;
};

type MemberRosterProps = {
  members: RosterMember[];
};

export function MemberRoster({ members }: MemberRosterProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Users className="h-4 w-4 text-zinc-500" aria-hidden />
        <h2 className="text-sm font-semibold text-zinc-900">Members</h2>
        <span className="text-sm text-zinc-500">({members.length})</span>
      </div>
      <ul className="flex flex-wrap gap-2">
        {members.map((member) => (
          <li
            key={member.userId}
            className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-sm text-zinc-800"
          >
            {member.displayName}
          </li>
        ))}
      </ul>
    </section>
  );
}