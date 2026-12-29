"use client";

import { useActionState, useState } from "react";
import { UserRound } from "lucide-react";
import { changeStudentPassword, studentSignIn, updateStudentProfile, type FormState } from "@/app/student/actions";
import { Button } from "./ui/button";

function Message({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="error">{state.error}</p>;
  return state.saved ? <p role="status" className="notice">{state.saved}</p> : null;
}

export function StudentLoginForm() {
  const [state, action, pending] = useActionState(studentSignIn, {});
  const [rollNumber, setRollNumber] = useState("");
  return <form action={action} className="stack">
    <label>Roll number<input name="rollNumber" autoComplete="username" autoCapitalize="characters" placeholder="e.g. CSD241001" maxLength={80} required value={rollNumber} onChange={event => setRollNumber(event.target.value)} /></label>
    <label>Password<input type="password" name="password" autoComplete="current-password" maxLength={256} required /></label>
    <Message state={state} />
    <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
  </form>;
}

export function StudentPasswordForm({ first = false }: { first?: boolean }) {
  const [state, action, pending] = useActionState(changeStudentPassword, {});
  return <form action={action} className="stack">
    {!first && <label>Current password<input type="password" name="currentPassword" autoComplete="current-password" maxLength={256} required /></label>}
    <label>New password<input type="password" name="password" autoComplete="new-password" minLength={8} maxLength={256} required /></label>
    <label>Confirm new password<input type="password" name="confirmPassword" autoComplete="new-password" minLength={8} maxLength={256} required /></label>
    <Message state={state} />
    <Button type="submit" disabled={pending}>{pending ? "Saving…" : first ? "Save and continue" : "Change password"}</Button>
  </form>;
}

// Crop to a small square in the browser, which also removes camera and location details.
async function squarePhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 256, 256);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function StudentAvatar({ photo, name, large = false }: { photo: string | null; name: string; large?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element -- Stored as a small inline image, so there is nothing to optimize.
  return <span className={"student-avatar" + (large ? " student-avatar-large" : "")}>{photo ? <img src={photo} alt={name} /> : <UserRound size={large ? 44 : 22} aria-hidden="true" />}</span>;
}

export function StudentProfileForm({ name: savedName, photo: savedPhoto, rollNumber }: { name: string; photo: string | null; rollNumber: string }) {
  const [state, action, pending] = useActionState(updateStudentProfile, {});
  const [name, setName] = useState(savedName);
  const [photo, setPhoto] = useState(savedPhoto ?? "");
  const [photoError, setPhotoError] = useState("");
  return <form action={action} className="stack">
    <div className="row wrap"><StudentAvatar large photo={photo || null} name={name} />
      <div className="stack student-photo-controls"><label>Picture<input type="file" accept="image/*" onChange={async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        try { setPhoto(await squarePhoto(file)); setPhotoError(""); }
        catch { setPhotoError("This picture could not be opened. Try a JPG or PNG."); }
      }} /></label>{photo && <button type="button" onClick={() => setPhoto("")}>Remove picture</button>}</div></div>
    {photoError && <p role="alert" className="error">{photoError}</p>}
    <input type="hidden" name="photo" value={photo} />
    <label>Name<input name="name" autoComplete="name" maxLength={150} required value={name} onChange={event => setName(event.target.value)} /></label>
    <label>Roll number<input value={rollNumber} disabled /><span className="studio-optional">Your roll number cannot be changed. Ask your lecturer if it is wrong.</span></label>
    <Message state={state} />
    <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save profile"}</Button>
  </form>;
}
