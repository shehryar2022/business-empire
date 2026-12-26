import { apiKey, project } from "./firebase-project.js";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  linkWithPopup,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore/lite";

const firebaseConfig = {
  apiKey,
  authDomain: project ? `${project}.firebaseapp.com` : undefined,
  projectId: project,
};

const auth = getAuth(initializeApp(firebaseConfig));
export const observe = (cb) => onAuthStateChanged(auth, cb);
export const token = () => auth.currentUser.getIdToken();
export const isAnonymous = () => Boolean(auth.currentUser?.isAnonymous);
export const guest = () => signInAnonymously(auth);

// Links an existing Guest (anonymous) UID to Google rather than creating a new disconnected UID.
export const google = () => {
  const provider = new GoogleAuthProvider();
  if (auth.currentUser && auth.currentUser.isAnonymous) {
    return linkWithPopup(auth.currentUser, provider);
  }
  return signInWithPopup(auth, provider);
};

export const switchToGoogle = () =>
  signInWithPopup(auth, new GoogleAuthProvider());

export const logout = () => signOut(auth);

const db = getFirestore(auth.app);
export const preferences = (uid) => doc(db, "empirePreferences", uid);
export async function readPrefs(uid) {
  return (await getDoc(preferences(uid))).data();
}
export async function savePrefs(uid, s) {
  const q = ["auto", "high", "balanced", "eco"].includes(s.quality)
    ? s.quality
    : "auto";
  const clean = {
    sound: s.sound !== false,
    motion: s.motion !== false,
    notifications: s.notifications !== false,
    compact: s.compact !== false,
    quality: q,
  };
  return setDoc(preferences(uid), clean);
}
