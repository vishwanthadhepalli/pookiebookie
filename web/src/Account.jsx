import { useState } from "react";
import { createAccount, emailSignIn, resetPassword } from "./auth.js";

// Firebase's error codes, in words a student understands.
const SAID = {
  "auth/email-already-in-use": "That email already has an account. Sign in instead.",
  "auth/invalid-email": "That email doesn't look right.",
  "auth/weak-password": "Use at least 6 characters for the password.",
  "auth/invalid-credential": "Wrong email or password.",
  "auth/too-many-requests": "Too many tries. Wait a bit and try again.",
  "auth/operation-not-allowed": "Email accounts aren't available right now. Please continue with Google.",
};

// Create an account or sign in with email and password.
export default function Account({ signingIn = false, onSwitch }) {
  const [creating, setCreating] = useState(!signingIn);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const email = form.email.trim();

  async function run(task, done = "") {
    setBusy(true);
    setNote("");
    try {
      await task();
      setNote(done);
    } catch (e) {
      setNote(SAID[e.code] || "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    run(() => (creating ? createAccount(form.name.trim(), email, form.password) : emailSignIn(email, form.password)));
  }

  return (
    <form className="account" onSubmit={submit}>
      <strong>{creating ? "Create your account" : "Sign in"}</strong>
      {creating && <input value={form.name} onChange={set("name")} required maxLength={60} autoComplete="name"
                          placeholder="Your name" aria-label="Your name" />}
      <input type="email" value={form.email} onChange={set("email")} required autoComplete="email"
             placeholder="Email" aria-label="Email" />
      <input type="password" value={form.password} onChange={set("password")} required minLength={6}
             autoComplete={creating ? "new-password" : "current-password"} placeholder="Password" aria-label="Password" />
      <button className="primary" disabled={busy}>{creating ? "Create account" : "Sign in"}</button>
      {note && <p className="status" role="status">{note}</p>}
      <button type="button" className="link" onClick={() => (onSwitch ? onSwitch() : (setCreating(!creating), setNote("")))}>
        {creating ? "I already have an account" : "Create a new account"}
      </button>
      {!creating && (
        <button type="button" className="link" disabled={!email}
                onClick={() => run(() => resetPassword(email), "If that email has an account, a reset link is on its way.")}>
          Forgot password?
        </button>
      )}
    </form>
  );
}
