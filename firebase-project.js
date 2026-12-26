export const apiKey =
    typeof __FIREBASE_API_KEY__ !== "undefined"
      ? __FIREBASE_API_KEY__
      : typeof process !== "undefined"
        ? process.env.FIREBASE_API_KEY?.trim() || "AIzaSyCkzcDulowL245TQshH4hONLY6LbDot2_s"
        : "",
  project =
    typeof __FIREBASE_PROJECT__ !== "undefined"
      ? __FIREBASE_PROJECT__
      : typeof process !== "undefined"
        ? process.env.EMPIRE_FIRESTORE_PROJECT?.trim() || "pakora-message"
        : "";

