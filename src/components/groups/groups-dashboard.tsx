import { CreateGroupForm } from "@/components/groups/create-group-form";
import { JoinGroupForm } from "@/components/groups/join-group-form";
import {
  GroupsList,
  type GroupListItem,
} from "@/components/groups/groups-list";

export type GroupsDashboardProps = {
  groups: GroupListItem[];
  groupsError?: string;
  defaultDisplayName: string;
};

export function GroupsDashboard(props: GroupsDashboardProps) {
  const { groups, groupsError, defaultDisplayName } = props;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
          Your groups
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Create a group or join with an invite code, then open a group to track
          expenses.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <CreateGroupForm defaultDisplayName={defaultDisplayName} />
        <JoinGroupForm defaultDisplayName={defaultDisplayName} />
      </div>

      {groupsError ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          Could not load groups: {groupsError}
        </p>
      ) : (
        <GroupsList groups={groups} />
      )}
    </div>
  );
}
