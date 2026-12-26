export const apiKey =
    typeof __FIREBASE_API_KEY__ !== "undefined"
      ? __FIREBASE_API_KEY__
      : typeof process !== "undefined"
        ? process.env.FIREBASE_API_KEY || ""
        : "",
  project =
    typeof __FIREBASE_PROJECT__ !== "undefined"
      ? __FIREBASE_PROJECT__
      : typeof process !== "undefined"
        ? process.env.EMPIRE_FIRESTORE_PROJECT || ""
        : "";
