import { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { clearStudySession, pauseStudySession, studySessionFor } from "../utils/studySession";
import { api } from "../utils/api";
import "../styles/StudyBuddy.css";

const starters = [
  ["Explain a concept", "Explain with a real-life example: "],
  ["Quiz me", "Quiz me one question at a time on "],
  ["Give me a hint", "Give me a hint for this problem: "],
];

export default function StudyBuddy() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const resume = studySessionFor(user);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState(resume?.courseId ?? "");
  const [turns, setTurns] = useState(resume?.turns ?? []);
  const [draft, setDraft] = useState(resume?.draft ?? "");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const input = useRef(null);
  const log = useRef(null);
  const request = useRef(null);

  useEffect(() => {
    clearStudySession();
    const controller = new AbortController();
    api.get("/student/courses", { signal: controller.signal })
      .then(({ data }) => setCourses(data))
      .catch(err => {
        if (controller.signal.aborted) return;
        if (err.response?.status === 401) setNeedsLogin(true);
        else setError("Courses couldn't load. You can still ask general questions.");
      });
    return () => {
      controller.abort();
      request.current?.abort();
    };
  }, []);

  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight;
    if (!pending) input.current.focus({ preventScroll: true });
  }, [pending, turns]);

  function signIn() {
    pauseStudySession(user, { draft, courseId, turns });
    logout({ expired: true });
    navigate("/login", { replace: true, state: { resumeStudy: true } });
  }

  function reset() {
    setTurns([]);
    setDraft("");
    setError("");
  }

  async function ask(event) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || pending || needsLogin) return;
    setError("");
    setPending(question);
    setDraft("");
    const controller = new AbortController();
    request.current = controller;
    try {
      const history = turns.slice(-4).map(({ question, answer }) => ({
        question, answer: answer.slice(0, 4000),
      }));
      const { data } = await api.post("/student/study-buddy",
        { courseId, question, history }, { signal: controller.signal, timeout: 55000 });
      setTurns(previous => [...previous, { question, answer: data.answer }]);
    } catch (err) {
      const data = err.response?.data;
      setDraft(question);
      if (err.response?.status === 401) {
        setNeedsLogin(true);
        return;
      }
      setError(data?.message || data?.msg || "Couldn't reach Study Buddy. Please try again.");
    } finally {
      setPending("");
    }
  }

  return (
    <section className="buddy">
      <header>
        <h1><span aria-hidden="true">✦</span> Study Buddy</h1>
        <button type="button" disabled={!!pending} onClick={reset}>＋ New chat</button>
      </header>
      <label>
        Study topic
        <select value={courseId} disabled={!!pending} onChange={event => {
          setCourseId(event.target.value);
          reset();
        }}>
          <option value="">General study</option>
          {courseId && !courses.some(course => course._id === courseId) &&
            <option value={courseId}>Previous course</option>}
          {courses.map(course => <option key={course._id} value={course._id}>{course.title}</option>)}
        </select>
        <small>Switching courses starts a new chat.</small>
      </label>

      <div className="buddy-log" ref={log} role="log" aria-label="Study conversation">
        {!turns.length && !pending && (
          <div className="buddy-start">
            <span aria-hidden="true">✦</span>
            <h2>What are you working on?</h2>
            <p>Ask in your own words, or pick a starting point.</p>
            <div>
              {starters.map(([title, prompt]) => (
                <button key={title} onClick={() => {
                  setDraft(prompt);
                  input.current.focus();
                }}>{title}</button>
              ))}
            </div>
          </div>
        )}
        {turns.map(({ question, answer }, index) => (
          <div key={index}>
            <p className="buddy-question">{question}</p>
            <p className="buddy-answer"><strong>✦ Study Buddy</strong>{answer}</p>
          </div>
        ))}
        {pending && <>
          <p className="buddy-question">{pending}</p>
          <p className="buddy-answer">Thinking…</p>
        </>}
      </div>

      {needsLogin ? (
        <div role="alert">
          Your session is no longer valid. Sign in with the same account within 10 minutes
          to keep this chat and draft. Stay in this tab and don’t refresh.{" "}
          <button type="button" onClick={signIn} disabled={!!pending}>Sign in again</button>
        </div>
      ) : error && <p role="alert">{error}</p>}
      <form onSubmit={ask}>
        <textarea ref={input} rows={2} maxLength={2000} value={draft} disabled={!!pending}
          placeholder="Ask a question or paste a problem…" aria-label="Question for Study Buddy"
          onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }} />
        <button disabled={needsLogin || !!pending || !draft.trim()}>Send ↑</button>
      </form>
      <small>The AI receives your question, up to four recent exchanges{courseId && " and the course title and description"}. Avoid personal details. Verify answers against your notes.</small>
    </section>
  );
}
