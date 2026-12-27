// The server says whether Firebase sign-in is on. Without it (local use only) each browser
// makes up its own id.
import { startTracking, track } from "./track.js";

let auth, firebase, tell;

export async function start(onUser) {
  const { firebase: config, posthog } = await (await fetch("/api/config")).json();
  startTracking(posthog);
  if (!config) return onUser({ name: "Guest", email: "", local: true });
  const [{ initializeApp }, sdk] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  firebase = sdk;
  auth = sdk.getAuth(initializeApp(config));
  tell = () => {
    const u = auth.currentUser;
    onUser(u && { name: u.isAnonymous ? "Guest" : u.displayName || "Learner", email: u.email || "", guest: u.isAnonymous,
                  unverified: !u.isAnonymous && !u.emailVerified });
  };
  sdk.onAuthStateChanged(auth, async (u) => {
    if (u && !u.isAnonymous && !u.emailVerified) await refresh().catch(() => {}); // verified since last time?
    tell();
  });
}

// Use the app without signing up.
export const continueAsGuest = () => firebase.signInAnonymously(auth).catch(() => {
  throw new Error("Guest access isn't available right now. Please continue with Google.");
});

export async function signIn() {
  const google = new firebase.GoogleAuthProvider();
  if (!auth.currentUser?.isAnonymous) {
    const made = await firebase.signInWithPopup(auth, google);
    if (firebase.getAdditionalUserInfo(made)?.isNewUser) track("signed_up", { with: "google" });
    return made;
  }
  try { // a guest signing up keeps the same account, so nothing is lost
    await firebase.linkWithPopup(auth.currentUser, google);
    track("signed_up", { with: "google", was_guest: true });
    await auth.currentUser.getIdToken(true);
    tell(); // linking doesn't announce itself
  } catch (e) {
    if (e.code !== "auth/credential-already-in-use") throw e;
    // This Google account already has its own work: go to that one.
    await firebase.signInWithCredential(auth, firebase.GoogleAuthProvider.credentialFromError(e));
  }
}
export const signOut = () => firebase.signOut(auth);

// Ask Firebase again, so a just-verified email counts straight away.
async function refresh() {
  await auth.currentUser.reload();
  await auth.currentUser.getIdToken(true);
}

export async function createAccount(name, email, password) {
  const guest = auth.currentUser?.isAnonymous;
  const made = guest // a guest signing up keeps the same account, so nothing is lost
    ? await firebase.linkWithCredential(auth.currentUser, firebase.EmailAuthProvider.credential(email, password))
    : await firebase.createUserWithEmailAndPassword(auth, email, password);
  await firebase.updateProfile(made.user, { displayName: name });
  await firebase.sendEmailVerification(made.user).catch(() => {}); // can be sent again later
  track("signed_up", { with: "email", was_guest: !!guest });
  await refresh();
  tell();
}

export const emailSignIn = (email, password) => firebase.signInWithEmailAndPassword(auth, email, password);
export const resetPassword = (email) => firebase.sendPasswordResetEmail(auth, email);
export const resendVerification = () => firebase.sendEmailVerification(auth.currentUser);
export async function checkVerified() {
  await refresh();
  tell();
  return auth.currentUser.emailVerified;
}

export async function authHeaders() {
  if (auth) return { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` };
  let id = localStorage.getItem("user");
  if (!id) localStorage.setItem("user", (id = crypto.randomUUID()));
  return { "X-Local-User": id };
}
