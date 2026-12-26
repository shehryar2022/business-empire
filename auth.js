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
const auth = getAuth(
  initializeApp({
    apiKey: "AIzaSyCkzcDulowL245TQshH4HONLY6LbDot2_s",
    authDomain: "pakora-message.firebaseapp.com",
    projectId: "pakora-message",
    storageBucket: "pakora-message.firebasestorage.app",
    messagingSenderId: "389173449008",
    appId: "1:389173449008:web:898b924c320caa8bd1f8f5",
    measurementId: "G-02015KFL3P",
  }),
);
export const observe = (cb) => onAuthStateChanged(auth, cb);
export const token = () => auth.currentUser.getIdToken();
export const guest = () => signInAnonymously(auth);
export const google = () => signInWithPopup(auth, new GoogleAuthProvider());
export const link = () =>
  linkWithPopup(auth.currentUser, new GoogleAuthProvider());
export const logout = () => signOut(auth);
