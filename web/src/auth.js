// The server says whether Firebase sign-in is on. Without it (local use only) each browser
// makes up its own id.
let auth, firebase, tell;

export async function start(onUser) {
  const config = (await (await fetch("/api/config")).json()).firebase;
  if (!config) return onUser({ name: "Guest", email: "", local: true });
  const [{ initializeApp }, sdk] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  firebase = sdk;
  auth = sdk.getAuth(initializeApp(config));
  tell = () => {
    const u = auth.currentUser;
    onUser(u && { name: u.isAnonymous ? "Guest" : u.displayName || "Learner", email: u.email || "", guest: u.isAnonymous });
  };
  sdk.onAuthStateChanged(auth, tell);
}

// Use the app without signing up.
export const continueAsGuest = () => firebase.signInAnonymously(auth).catch(() => {
  throw new Error("Guest access isn't available right now. Please continue with Google.");
});

export async function signIn() {
  const google = new firebase.GoogleAuthProvider();
  if (!auth.currentUser?.isAnonymous) return firebase.signInWithPopup(auth, google);
  try { // a guest signing up keeps the same account, so nothing is lost
    await firebase.linkWithPopup(auth.currentUser, google);
    await auth.currentUser.getIdToken(true);
    tell(); // linking doesn't announce itself
  } catch (e) {
    if (e.code !== "auth/credential-already-in-use") throw e;
    // This Google account already has its own work: go to that one.
    await firebase.signInWithCredential(auth, firebase.GoogleAuthProvider.credentialFromError(e));
  }
}
export const signOut = () => firebase.signOut(auth);

export async function authHeaders() {
  if (auth) return { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` };
  let id = localStorage.getItem("user");
  if (!id) localStorage.setItem("user", (id = crypto.randomUUID()));
  return { "X-Local-User": id };
}
