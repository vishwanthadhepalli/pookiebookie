// The server says whether Firebase sign-in is on. Without it (local use only) each browser
// makes up its own id.
import { startTracking, track } from "./track.js";

let auth, firebase, tell;
export let judgeShelf = false; // does this server have the judge's ready-made books?

export async function start(onUser) {
  const { firebase: config, posthog, judge } = await (await fetch("/api/config")).json();
  judgeShelf = !!judge;
  startTracking(posthog);
  if (!config) return onUser({ name: "Guest", email: "", local: true });
  const [{ initializeApp }, sdk] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  firebase = sdk;
  auth = sdk.getAuth(initializeApp(config));
  tell = () => {
    const u = auth.currentUser;
    // A guest who links Google keeps a blank name of their own: Google's is in providerData.
    const from = u?.providerData?.find((p) => p.displayName || p.email);
    onUser(u && { name: u.isAnonymous ? "Guest" : u.displayName || from?.displayName || "Learner",
                  email: u.email || from?.email || "", guest: u.isAnonymous,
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

// Closing the Google window is a choice, not a fault: say nothing. Other failures get plain words.
export async function signIn() {
  try {
    return await withGoogle();
  } catch (e) {
    if (["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e.code)) return;
    if (e.code === "auth/popup-blocked") throw new Error("Your browser blocked the Google window. Allow pop-ups, or use email and password.");
    throw new Error("Couldn't sign in with Google. Try again, or use email and password.");
  }
}

async function withGoogle() {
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
  // The judge's shelf is a second local user, so your own books are never touched.
  let id = localStorage.getItem("judgeUser") || localStorage.getItem("user");
  if (!id) localStorage.setItem("user", (id = crypto.randomUUID()));
  return { "X-Local-User": id };
}
