"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, CloudUpload, Loader2, ShieldAlert, ShieldCheck, Trash2, XCircle } from "lucide-react";
import type { KindKey } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { finishUploadAction, listMyFilesAction, removeFileAction, startUploadAction, type MyFile } from "./actions";

/** Mirrors the database allow-list (platform_settings files.allowed_extensions) for the file picker only. */
const ACCEPT: Record<KindKey, string[]> = {
  desktop: [".exe", ".msi", ".zip", ".dmg", ".pkg", ".appimage", ".deb", ".rpm", ".tar.gz"],
  mobile: [".apk"],
  web: [".zip", ".tar.gz"],
  templates: [".zip", ".tar.gz", ".md", ".json", ".pdf"],
  ai: [".zip", ".tar.gz", ".md", ".json", ".pdf", ".exe", ".msi", ".dmg", ".appimage", ".deb"],
  extensions: [".zip", ".crx"],
  scripts: [".zip", ".tar.gz", ".md", ".json"],
};

type Local = { key: string; name: string; progress: number; error?: string };
const mb = (n: number) => `${(n / 1048576).toFixed(n < 10485760 ? 1 : 0)} MB`;

/** Upload files into quarantine and watch them through the scanner. */
export function FileUploader({ kinds, ensureProduct, onChange, scanRequired = true }: { scanRequired?: boolean; kinds: KindKey[]; ensureProduct: () => Promise<string | null>; onChange?: (files: MyFile[]) => void }) {
  const t = useTranslations("files");
  const [productId, setProductId] = useState<string | null>(null);
  const [files, setFiles] = useState<MyFile[]>([]);
  const [uploads, setUploads] = useState<Local[]>([]);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const accept = [...new Set(kinds.flatMap((k) => ACCEPT[k]))];

  const refresh = useCallback(
    async (pid: string) => {
      const list = await listMyFilesAction(pid);
      setFiles(list);
      onChange?.(list);
    },
    [onChange],
  );

  // load existing files once we know the product, then poll while anything is being scanned
  useEffect(() => {
    let alive = true;
    (async () => {
      const pid = await ensureProduct();
      if (alive && pid) {
        setProductId(pid);
        await refresh(pid);
      }
    })();
    return () => {
      alive = false;
    };
    // run once: ensureProduct only saves a draft when one doesn't exist
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const busy = scanRequired && files.some((f) => f.scanStatus === "queued" || f.scanStatus === "scanning");
  useEffect(() => {
    if (!busy || !productId) return;
    const id = setInterval(() => refresh(productId), 3000);
    return () => clearInterval(id);
  }, [busy, productId, refresh]);

  async function upload(file: File) {
    setError(null);
    const key = `${file.name}-${Date.now()}`;
    setUploads((u) => [...u, { key, name: file.name, progress: 0 }]);
    const pid = productId ?? (await ensureProduct());
    if (!pid) {
      setUploads((u) => u.map((x) => (x.key === key ? { ...x, error: t("saveFirst") } : x)));
      return;
    }
    setProductId(pid);
    const start = await startUploadAction({ productId: pid, name: file.name, size: file.size, type: file.type });
    if (!start.ok) {
      setUploads((u) => u.map((x) => (x.key === key ? { ...x, error: start.error } : x)));
      return;
    }
    const ok = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", start.data.url);
      xhr.setRequestHeader("Content-Type", start.data.contentType);
      xhr.upload.onprogress = (e) => e.lengthComputable && setUploads((u) => u.map((x) => (x.key === key ? { ...x, progress: Math.round((e.loaded / e.total) * 100) } : x)));
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(file);
    });
    if (!ok) {
      setUploads((u) => u.map((x) => (x.key === key ? { ...x, error: t("uploadFailed") } : x)));
      await removeFileAction(start.data.fileId);
      return;
    }
    await finishUploadAction(start.data.fileId);
    setUploads((u) => u.filter((x) => x.key !== key));
    await refresh(pid);
  }

  async function remove(id: string) {
    const res = await removeFileAction(id);
    if (!res.ok) setError(res.error);
    if (productId) await refresh(productId);
  }

  return (
    <div className="space-y-3">
      <label
        className={cn("grid cursor-pointer place-items-center gap-2 rounded-lg border border-dashed border-line-strong bg-surface-muted px-6 py-8 text-center transition-colors hover:border-primary-border", !kinds.length && "pointer-events-none opacity-60")}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          [...e.dataTransfer.files].forEach(upload);
        }}
      >
        <CloudUpload className="size-7 text-ink-muted" aria-hidden />
        <span className="text-sm text-ink">{t("drop")}</span>
        <span className="text-xs text-ink-muted">{t("allowed", { list: accept.join(" ") })}</span>
        <input ref={input} type="file" className="sr-only" accept={accept.join(",")} multiple onChange={(e) => [...(e.target.files ?? [])].forEach(upload)} />
      </label>
      {error && <p className="text-[13px] text-error">{error}</p>}

      {(uploads.length > 0 || files.length > 0) && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface" aria-live="polite">
          {uploads.map((u) => (
            <li key={u.key} className="flex items-center gap-3 px-4 py-3 text-sm">
              {u.error ? <XCircle className="size-4 shrink-0 text-error" aria-hidden /> : <Loader2 className="size-4 shrink-0 animate-spin text-primary" aria-hidden />}
              <span className="min-w-0 flex-1 truncate text-ink">{u.name}</span>
              {u.error ? (
                <span className="text-xs text-error">{u.error}</span>
              ) : (
                <span className="flex w-32 items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                    <span className="block h-full rounded-full bg-primary transition-[width]" style={{ width: `${u.progress}%` }} />
                  </span>
                  <span className="w-9 text-right text-xs text-ink-muted tabular">{u.progress}%</span>
                </span>
              )}
            </li>
          ))}
          {files.map((f) => {
            const s = status(f, scanRequired);
            return (
              <li key={f.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <s.icon className={cn("size-4 shrink-0", s.tone, s.spin && "animate-spin")} aria-hidden />
                <span className="min-w-0 flex-1 truncate text-ink">{f.name}</span>
                <span className="text-xs text-ink-muted tabular">{mb(f.size)}</span>
                <span className={cn("text-xs font-medium", s.tone)}>{t(`status.${s.key}`)}</span>
                {f.approval !== "approved" && f.scanStatus !== "malicious" && (
                  <button type="button" onClick={() => remove(f.id)} className="rounded p-1 text-ink-muted hover:text-error" aria-label={t("remove", { name: f.name })}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-ink-muted">{t(scanRequired ? "never" : "neverNoScan")}</p>
    </div>
  );
}

function status(f: MyFile, scanRequired: boolean) {
  if (f.scanStatus === "malicious") return { key: "malicious", icon: ShieldAlert, tone: "text-error", spin: false };
  if (f.approval === "rejected") return { key: "rejected", icon: XCircle, tone: "text-error", spin: false };
  if (f.approval === "approved") return { key: "approved", icon: CheckCircle2, tone: "text-emerald", spin: false };
  if (f.scanStatus === "uploading") return { key: "uploading", icon: Loader2, tone: "text-ink-muted", spin: true };
  if (!scanRequired && (f.scanStatus === "queued" || f.scanStatus === "scanning")) return { key: "waitingModerator", icon: ShieldAlert, tone: "text-copper", spin: false };
  if (f.scanStatus === "queued") return { key: "queued", icon: Loader2, tone: "text-ink-muted", spin: true };
  if (f.scanStatus === "scanning") return { key: "scanning", icon: Loader2, tone: "text-primary-text", spin: true };
  if (f.scanStatus === "suspicious" || f.scanStatus === "error") return { key: "review", icon: ShieldAlert, tone: "text-copper", spin: false };
  return { key: "cleanReview", icon: ShieldCheck, tone: "text-emerald", spin: false };
}
