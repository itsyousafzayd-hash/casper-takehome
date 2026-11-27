import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DeleteGroupButton } from "@/components/groups/delete-group-button";
import { InviteCodeButton } from "@/components/groups/invite-code-button";

type GroupHeaderProps = {
  groupId: string;
  name: string;
  inviteCode: string;
  isOwner: boolean;
};

export function GroupHeader({
  groupId,
  name,
  inviteCode,
  isOwner,
}: GroupHeaderProps) {
  return (
    <div className="space-y-3">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to groups
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-700">Group</p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            {name}
          </h1>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Invite code
          </p>
          <div className="mt-1">
            <InviteCodeButton code={inviteCode} />
          </div>
        </div>
      </div>
      {isOwner ? (
        <DeleteGroupButton groupId={groupId} groupName={name} />
      ) : null}
    </div>
  );
}