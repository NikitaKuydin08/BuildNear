"use client";

import { useState } from "react";
import { btnSecondary } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { isNative } from "@/lib/native";

// A browser saves the file by itself. An app has no downloads, so there the iPhone share sheet offers "Save to Files".
// Two taps, because iOS only opens the sheet directly from a tap and the file takes a moment to arrive.
export function DownloadDataButton() {
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);

  async function onClick(e: React.MouseEvent) {
    if (!isNative()) return;
    e.preventDefault();
    if (file) return void navigator.share({ files: [file] }).catch(() => {});
    setFailed(false);
    const res = await fetch("/api/me/export").catch(() => null);
    if (!res?.ok) return setFailed(true);
    setFile(new File([await res.blob()], "my-data.json", { type: "application/json" }));
  }

  return (
    <a href="/api/me/export" onClick={onClick} className={btnSecondary}>
      <T>{file ? msg("Your data is ready: save it") : failed ? msg("Could not load it. Try again") : msg("Download my data")}</T>
    </a>
  );
}
