// The server says whether Firebase sign-in is on. Without it (local use only) each browser
// makes up its own id.
let auth, firebase;

export async function start(onUser) {
  const config = (await (await fetch("/api/config")).json()).firebase;
  if (!config) return onUser({ name: "Guest", email: "", local: true });
  const [{ initializeApp }, sdk] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
  firebase = sdk;
  auth = sdk.getAuth(initializeApp(config));
  sdk.onAuthStateChanged(auth, (u) => onUser(u && { name: u.displayName || "Learner", email: u.email || "" }));
}

export const signIn = () => firebase.signInWithPopup(auth, new firebase.GoogleAuthProvider());
export const signOut = () => firebase.signOut(auth);

export async function authHeaders() {
  if (auth) return { Authorization: `Bearer ${await auth.currentUser.getIdToken()}` };
  let id = localStorage.getItem("user");
  if (!id) localStorage.setItem("user", (id = crypto.randomUUID()));
  return { "X-Local-User": id };
}
