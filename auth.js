import { apiKey, project } from "./firebase-project.js";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  linkWithPopup,
  signInWithPopup,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
const firebaseConfig = {
  apiKey,
  authDomain: project ? `${project}.firebaseapp.com` : undefined,
  projectId: project,
};
const auth = getAuth(initializeApp(firebaseConfig));
export const observe = (cb) => onAuthStateChanged(auth, cb);
export const token = () => auth.currentUser.getIdToken();
export const guest = () => signInAnonymously(auth);
export const google = () => signInWithPopup(auth, new GoogleAuthProvider());
export const link = () =>
  linkWithPopup(auth.currentUser, new GoogleAuthProvider());
export const logout = () => signOut(auth);
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore/lite";
const db = getFirestore(auth.app);
export const preferences = (uid) => doc(db, "empirePreferences", uid);
export async function readPrefs(uid) {
  return (await getDoc(preferences(uid))).data();
}
export async function savePrefs(uid, s) {
  const clean = Object.fromEntries(
    ["sound", "motion", "notifications", "compact"].map((k) => [
      k,
      s[k] !== false,
    ]),
  );
  return setDoc(preferences(uid), clean);
}
