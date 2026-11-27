"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Group } from "@/types/expenses";

export type GroupActionResult = {
  error?: string;
  groupId?: string;
};

function readTrimmed(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function createGroup(
  formData: FormData,
): Promise<GroupActionResult> {
  const name = readTrimmed(formData, "name");
  const displayName = readTrimmed(formData, "display_name");

  if (!name) {
    return { error: "Group name is required." };
  }
  if (!displayName) {
    return { error: "Display name is required." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "You must be signed in to create a group." };
  }

  const { data, error } = await supabase.rpc("create_group_with_member", {
    p_name: name,
    p_display_name: displayName,
  });

  if (error) {
    return { error: error.message };
  }

  const group = data as Group | null;
  if (!group?.id) {
    return { error: "Group was created but no id was returned." };
  }

  revalidatePath("/");
  return { groupId: group.id };
}

export async function joinGroupByInviteCode(
  formData: FormData,
): Promise<GroupActionResult> {
  const inviteCode = readTrimmed(formData, "invite_code");
  const displayName = readTrimmed(formData, "display_name");

  if (!inviteCode) {
    return { error: "Invite code is required." };
  }
  if (!displayName) {
    return { error: "Display name is required." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "You must be signed in to join a group." };
  }

  const { data, error } = await supabase.rpc("join_group_by_invite_code", {
    p_invite_code: inviteCode,
    p_display_name: displayName,
  });

  if (error) {
    return { error: error.message };
  }

  const group = data as Group | null;
  if (!group?.id) {
    return { error: "Joined group but no id was returned." };
  }

  revalidatePath("/");
  return { groupId: group.id };
}

export async function deleteGroup(groupId: string): Promise<GroupActionResult> {
  if (!groupId) {
    return { error: "Group is required." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "You must be signed in to delete a group." };
  }

  const { data: group, error: fetchError } = await supabase
    .from("groups")
    .select("id, created_by")
    .eq("id", groupId)
    .maybeSingle();

  if (fetchError) {
    return { error: fetchError.message };
  }
  if (!group) {
    return { error: "Group not found." };
  }
  if (group.created_by !== user.id) {
    return { error: "Only the group owner can delete this group." };
  }

  const { error: deleteError } = await supabase
    .from("groups")
    .delete()
    .eq("id", groupId);

  if (deleteError) {
    return { error: deleteError.message };
  }

  revalidatePath("/");
  return {};
}
