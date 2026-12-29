"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function ImportButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const router = useRouter();

  async function upload(files: File[]) {
    if (busy || !files.length) return;
    if (files.length > 100 || files.reduce((total,f) => total + f.size, 0) > 25 * 1024 * 1024) {
      setMessage("Choose up to 100 files totaling 25 MB or less.");
      return;
    }
    setBusy(true);
    setMessage("Importing…");
    const body = new FormData();
    files.forEach(file => body.append("files", file));
    try {
      const response = await fetch("/api/import", {
        method: "POST", headers: { "X-Poker-Import": "1" }, body,
      });
      if (response.status === 401) return router.refresh();
      if (!response.ok) throw new Error();
      const { hands, results, skipped } = await response.json();
      const counts = hands || results
        ? `New hands: ${hands} · Results updated: ${results}`
        : "No new data.";
      setMessage(counts + (skipped.length ? "\nUnsupported or incomplete files: " + skipped.join(", ") : ""));
      router.refresh();
    } catch {
      setMessage("Import failed. Check the database connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button className="import" onClick={() => {
      setMessage("");
      dialog.current?.showModal();
    }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6"/>
      </svg>
      Import
    </button>
    <dialog ref={dialog} aria-labelledby="import-title" onCancel={e => { if (busy) e.preventDefault(); }}>
      <h2 id="import-title">Import from GGPoker</h2>
      <p>Choose hand histories, tournament results, or both. Duplicates are skipped.</p>
      <input hidden ref={input} type="file" accept=".txt" multiple onChange={e => {
        upload(Array.from(e.target.files ?? []));
        e.target.value = "";
      }} />
      <button disabled={busy} className={dragging ? "drop active" : "drop"}
        onClick={() => input.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          upload(Array.from(e.dataTransfer.files));
        }}>Drop .txt files here or click to browse</button>
      <div className="report" role="status">{message}</div>
      <button className="close" disabled={busy} onClick={() => dialog.current?.close()}>Close</button>
    </dialog>
  </>;
}
