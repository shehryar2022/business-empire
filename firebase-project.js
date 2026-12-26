export const apiKey =
    typeof process !== "undefined" ? process.env.FIREBASE_API_KEY || "" : "",
  project =
    typeof process !== "undefined"
      ? process.env.EMPIRE_FIRESTORE_PROJECT || ""
      : "";
