// Keep the conversation in this tab's memory only during sign-in.
let saved;

export function pauseStudySession(user, { draft, courseId, turns }) {
  saved = { owner: user._id, draft, courseId, turns, until: Date.now() + 10 * 60_000 };
}

export function studySessionFor(user) {
  if (user?.role === "student" && user._id && saved?.owner === user._id && Date.now() < saved.until) {
    return saved;
  }
  return null;
}

export function clearStudySession() {
  saved = undefined;
}
