import { useEffect, useState } from "react";
import { Download, Image as ImageIcon } from "lucide-react";

/**
 * Logo 下載 — every brand / product logo, read live from the public GitHub repo
 * BlulumaHQ/brand-assets (the single source of truth). New files appear here
 * automatically; nothing to maintain in HQ.
 */
const REPO = "BlulumaHQ/brand-assets";
const SKIP = new Set(["board-robots"]);
type Entry = { name: string; path: string; type: string; download_url: string | null };

export function LogoKitPanel({ focus }: { focus?: string }) {
  const [folders, setFolders] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(focus ?? null);
  const [files, setFiles] = useState<Record<string, Entry[]>>({});
  const [err, setErr] = useState(false);

  useEffect(() => {
    fetch(`https://api.github.com/repos/${REPO}/contents/`)
      .then((r) => r.json())
      .then((d: Entry[]) => setFolders(d.filter((e) => e.type === "dir" && !SKIP.has(e.name)).map((e) => e.name)))
      .catch(() => setErr(true));
  }, []);
  useEffect(() => {
    if (focus) setOpen(focus);
  }, [focus]);
  useEffect(() => {
    if (!open || files[open]) return;
    fetch(`https://api.github.com/repos/${REPO}/contents/${open}`)
      .then((r) => r.json())
      .then((d: Entry[]) => setFiles((f) => ({ ...f, [open]: d.filter((e) => e.type === "file" && !e.name.endsWith(".md")) })))
      .catch(() => setErr(true));
  }, [open, files]);

  return (
    <section className="panel p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Logo 下載 · 所有公司和產品</h2>
        <a href={`https://github.com/${REPO}`} target="_blank" rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-primary hover:bg-accent">
          <ImageIcon className="h-3.5 w-3.5" />
          全部檔案
        </a>
      </div>
      {err && <p className="text-sm text-muted-foreground">讀不到 logo 清單，請按「全部檔案」直接打開。</p>}
      <div className="flex flex-wrap gap-2">
        {folders.map((f) => (
          <button key={f} type="button" onClick={() => setOpen(open === f ? null : f)}
            className={`h-9 rounded-full border px-3 text-[13px] font-semibold ${open === f ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
            {f}
          </button>
        ))}
      </div>
      {open && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(files[open] ?? []).map((e) => (
            <a key={e.path} href={e.download_url ?? "#"} target="_blank" rel="noreferrer"
              className="group flex flex-col items-center gap-1 rounded-lg border border-border bg-card p-2 text-center hover:bg-accent">
              {/\.(png|svg|webp)$/i.test(e.name) ? (
                <img src={e.download_url ?? ""} alt="" loading="lazy"
                  className={`h-14 w-full object-contain ${e.name.includes("white") || e.name.includes("reversed") ? "rounded bg-slate-800" : ""}`} />
              ) : (
                <Download className="h-6 w-6 text-muted-foreground" />
              )}
              <span className="break-all text-[11px] text-muted-foreground">{e.name}</span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
