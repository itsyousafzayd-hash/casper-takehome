"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { joinGroupByInviteCode } from "@/app/actions/groups";

type JoinGroupFormProps = {
  defaultDisplayName?: string;
};

export function JoinGroupForm({
  defaultDisplayName = "",
}: JoinGroupFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    setError(null);
    setSuccess(null);
    setPending(true);

    const form = event.currentTarget;
    const result = await joinGroupByInviteCode(new FormData(form));

    setPending(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setSuccess("Joined the group successfully.");
    form.reset();
    router.refresh();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
    >
      <div>
        <h3 className="text-base font-semibold text-zinc-900">
          Join with invite code
        </h3>
        <p className="mt-1 text-sm text-zinc-500">
          Enter the code shared by a group member.
        </p>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-zinc-700">Invite code</span>
        <input
          name="invite_code"
          type="text"
          required
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="A1B2C3D4"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-mono text-sm uppercase tracking-wider text-zinc-900 outline-none transition placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-zinc-700">
          Your display name
        </span>
        <input
          name="display_name"
          type="text"
          required
          defaultValue={defaultDisplayName}
          placeholder="Alex"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
        />
      </label>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Joining…" : "Join group"}
      </button>
    </form>
  );
}
