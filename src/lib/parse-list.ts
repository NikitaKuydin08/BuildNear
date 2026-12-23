import { isObjectionable } from "@/lib/objectionable";

// "React, Go, react " -> clean list for the profile: trimmed, at most 30 characters each, no exact duplicates.
// Text that is not allowed is dropped, the rest is kept.
export function parseList(value: FormDataEntryValue | null, max = 12): string[] {
  const items = String(value ?? "")
    .split(",")
    .map((x) => x.trim().slice(0, 30))
    .filter((x) => x && !isObjectionable(x));
  return [...new Set(items)].slice(0, max);
}
