import { T } from "@/i18n/client";
import { FIELDS } from "@/lib/fields";

// Tappable field chips. Each one is a checkbox named "field", so it works in any plain form.
export function FieldPicker({ chosen }: { chosen: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {FIELDS.map((f) => (
        <label key={f.key} className="cursor-pointer">
          <input type="checkbox" name="field" value={f.key} defaultChecked={chosen.includes(f.key)} className="peer sr-only" />
          <span
            style={{ ["--c" as string]: f.color }}
            className="flex h-[34px] items-center rounded-[8px] border border-line bg-card px-3 text-[13px] text-muted peer-checked:border-transparent peer-checked:bg-(--c) peer-checked:font-semibold peer-checked:text-black peer-focus-visible:ring-2"
          >
            <T>{f.label}</T>
          </span>
        </label>
      ))}
    </div>
  );
}
