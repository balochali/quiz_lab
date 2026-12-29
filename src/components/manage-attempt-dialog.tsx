"use client";

import { useEffect, useRef, useState } from "react";
import { Save, Trash2, UserRoundPen, X } from "lucide-react";
import { deleteAttempt, updateAttemptIdentity } from "@/app/admin/manage-attempt";
import type { ResultRow } from "./results-browser";

export function ManageAttemptDialog({ row, mode, onClose, onSaved }: { row: ResultRow; mode: "identity" | "delete"; onClose: () => void; onSaved: (message: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [studentName, setStudentName] = useState(row.studentName);
  const [rollNumber, setRollNumber] = useState(row.rollNumber);
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const removing = mode === "delete";
  useEffect(() => { dialog.current?.showModal(); }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = removing
        ? await deleteAttempt({ attemptId: row.id, confirmation })
        : await updateAttemptIdentity({ attemptId: row.id, studentName, rollNumber, expectedName: row.studentName, expectedRollNumber: row.rollNumber });
      if (result.error) setError(result.error);
      else onSaved(removing ? "Duplicate attempt removed." : "Student name and roll number updated.");
    } catch { setError(removing ? "Could not remove this attempt. Refresh results and try again." : "Could not update student details. Refresh results and try again."); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} className={"attempt-management-dialog " + (removing ? "attempt-delete-dialog" : "attempt-identity-dialog")} aria-labelledby="attempt-management-title" onCancel={event => { if (busy) event.preventDefault(); }} onClose={onClose} onClick={event => { if (!busy && event.target === event.currentTarget) dialog.current?.close(); }}>
    <header><span className="attempt-dialog-icon">{removing ? <Trash2 size={26} /> : <UserRoundPen size={26} />}</span><button type="button" disabled={busy} onClick={() => dialog.current?.close()} aria-label="Close dialog"><X size={20} /></button><p className="eyebrow">{removing ? "Remove duplicate" : "Correct student details"}</p><h2 id="attempt-management-title">{removing ? "Delete this attempt?" : "Edit submission identity"}</h2><p>{row.studentName} · {row.rollNumber} · Semester {row.semester}</p></header>
    <form className="stack" onSubmit={submit}>
      {removing ? <><p className="attempt-delete-warning">This permanently removes this one attempt, including its answers, score, and monitoring events. It does not change the student’s other submissions.</p><label>Type <strong>DELETE</strong> to confirm<input autoComplete="off" value={confirmation} onChange={event => setConfirmation(event.target.value)} required /></label></> : <><p className="muted">This correction applies only to this quiz attempt. Other attempts remain unchanged.</p><label>Student name<input autoComplete="off" maxLength={150} required value={studentName} onChange={event => setStudentName(event.target.value)} /></label><label>Roll number<input autoComplete="off" maxLength={80} required value={rollNumber} onChange={event => setRollNumber(event.target.value)} /></label></>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row wrap"><button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button><button className={removing ? "danger" : "primary"} disabled={busy || (removing && confirmation !== "DELETE")}>{removing ? <><Trash2 size={17} />{busy ? "Removing…" : "Permanently remove attempt"}</> : <><Save size={17} />{busy ? "Saving…" : "Save student details"}</>}</button></div>
    </form>
  </dialog>;
}
