import { useRef, useState } from "react";
import { FileText, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { localBackend } from "@/api/localClient";
import Btn from "@/components/Btn";

export default function CourseSources({ courseId, sources, reload }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [link, setLink] = useState({ name: "", url: "" });

  const upload = async (files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    setBusy(true);
    try {
      for (const file of list) {
        const { file_uri } = await localBackend.integrations.Core.UploadPrivateFile({ file });
        await localBackend.entities.Source.create({
          course_id: courseId,
          name: file.name,
          file_uri,
          size: file.size,
          mime: file.type,
        });
      }
      await reload();
      toast.success(list.length === 1 ? "File added" : `${list.length} files added`);
    } catch {
      toast.error("Upload failed. Try a smaller file.");
    } finally {
      setBusy(false);
    }
  };

  const open = async (source) => {
    if (source.url) {
      window.open(source.url, "_blank", "noopener");
      return;
    }
    const { signed_url } = await localBackend.integrations.Core.CreateFileSignedUrl({ file_uri: source.file_uri });
    window.open(signed_url, "_blank", "noopener");
  };

  const addLink = async (e) => {
    e.preventDefault();
    if (!link.url.trim()) return;
    await localBackend.entities.Source.create({
      course_id: courseId,
      name: link.name.trim() || link.url.trim(),
      url: link.url.trim(),
    });
    setLink({ name: "", url: "" });
    await reload();
  };

  const remove = async (source) => {
    await localBackend.entities.Source.delete(source.id);
    await reload();
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files);
        }}
        className="rounded-2xl border border-dashed p-5 text-center transition"
        style={{ borderColor: dragging ? "var(--brand)" : "var(--line)", background: dragging ? "var(--soft)" : "transparent" }}
      >
        <input ref={inputRef} type="file" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
        <span className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full" style={{ background: "var(--soft)", color: "var(--brand)" }}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        </span>
        <p className="text-[13px]">Drop files here, or</p>
        <Btn variant="outline" size="sm" className="mt-2" onClick={() => inputRef.current?.click()} disabled={busy}>
          Choose files
        </Btn>
        <p className="mt-2 text-[11px] text-muted">Files are stored privately — only you can open them.</p>
      </div>

      {sources.length > 0 && (
        <ul className="overflow-hidden rounded-xl border border-line bg-surface">
          {sources.map((s) => (
            <li key={s.id} className="flex items-center gap-3 border-b border-line px-3 py-2.5 last:border-b-0">
              {s.url ? <Link2 className="h-4 w-4 shrink-0 text-muted" /> : <FileText className="h-4 w-4 shrink-0 text-muted" />}
              <button type="button" onClick={() => open(s)} className="min-w-0 flex-1 truncate text-left text-[13px] hover:underline">
                {s.name}
              </button>
              <button type="button" onClick={() => remove(s)} aria-label="Delete source" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={addLink} className="flex flex-col gap-2 sm:flex-row">
        <input className="field flex-1" placeholder="Link title" value={link.name} onChange={(e) => setLink((l) => ({ ...l, name: e.target.value }))} />
        <input className="field flex-1" placeholder="https://…" value={link.url} onChange={(e) => setLink((l) => ({ ...l, url: e.target.value }))} />
        <Btn variant="outline" type="submit" disabled={!link.url.trim()}>
          Add link
        </Btn>
      </form>
    </div>
  );
}
