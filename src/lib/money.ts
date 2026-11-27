type ParseOptions = {
  /** When true, zero is accepted (e.g. exact split shares). */
  allowZero?: boolean;
};

/** Client- and server-safe dollar string → integer cents validation. */
export function parseDollarsInput(
  input: string,
  options?: ParseOptions,
): { ok: true; cents: number } | { ok: false; error: string } {
  const allowZero = options?.allowZero ?? false;
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: "Amount is required." };
  }

  const normalized = trimmed.replace(/[$,\s]/g, "");
  if (!/^-?\d*(\.\d{0,2})?$/.test(normalized) || normalized === "." || normalized === "-") {
    return { ok: false, error: "Enter a valid dollar amount (e.g. 12.50)." };
  }

  const dollars = Number.parseFloat(normalized);
  if (!Number.isFinite(dollars)) {
    return { ok: false, error: "Enter a valid dollar amount." };
  }
  if (dollars < 0 || (!allowZero && dollars === 0)) {
    return {
      ok: false,
      error: allowZero
        ? "Amount cannot be negative."
        : "Amount must be greater than zero.",
    };
  }

  const cents = Math.round(dollars * 100);
  if (cents < 0 || (!allowZero && cents === 0)) {
    return {
      ok: false,
      error: allowZero
        ? "Amount cannot be negative."
        : "Amount must be greater than zero.",
    };
  }

  return { ok: true, cents };
}