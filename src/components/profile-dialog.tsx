"use client";

import { useRef, type ReactNode } from "react";
import { UserRound, X } from "lucide-react";

export function ProfileDialog({ title, subtitle, status, trigger, triggerClassName, children }: { title: string; subtitle: string; status: string; trigger: ReactNode; triggerClassName: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className={triggerClassName} onClick={() => dialog.current?.showModal()} aria-label={"View profile: " + title}>{trigger}</button>
    <dialog ref={dialog} className="admin-profile-modal" aria-label={"Profile: " + title} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <header className="admin-profile-header"><span className="admin-avatar"><UserRound size={28} /></span><div><small>{subtitle}</small><h2>{title}</h2><span>{status}</span></div><button type="button" className="admin-profile-close" onClick={() => dialog.current?.close()} aria-label="Close profile"><X size={21} /></button></header>
      <div className="admin-profile-content stack">{children}</div>
    </dialog>
  </>;
}
