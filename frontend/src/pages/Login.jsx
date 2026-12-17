import { useState, useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { clearStudySession, studySessionFor } from "../utils/studySession";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { AuthContext } from "../context/AuthContext";
import FirstLoginModal from "../components/FirstLoginModal";
import "../styles/login.css";

/* ── Inline SVG Icons (professional, minimal) ── */
const icons = {
  school: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  student: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
      <path d="M6 12v5c3 3 9 3 12 0v-5"/>
    </svg>
  ),
  faculty: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  admin: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      <polyline points="9 12 11 14 15 10"/>
    </svg>
  ),
  eye: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  eyeOff: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
      <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>
  ),
  google: (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  ),
};

const DEMO_ACCOUNTS = [
  {
    label: "Student",
    icon: icons.student,
    email: "student@test.com",
    password: "secret123",
    role: "student",
    color: "#3b82f6",
  },
  {
    label: "Faculty",
    icon: icons.faculty,
    email: "faculty@test.com",
    password: "secret123",
    role: "faculty",
    color: "#8b5cf6",
  },
  {
    label: "Admin",
    icon: icons.admin,
    email: "admin@test.com",
    password: "adminpass",
    role: "admin",
    color: "#f59e0b",
  },
];

export default function Login() {
  const { login, googleLogin, setPassword: saveNewPassword } = useContext(AuthContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(null);
  const [pendingFirstLogin, setPendingFirstLogin] = useState(null);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

  const navigate = useNavigate();
  const location = useLocation();
  const redirect = (role, user) => {
    if (location.state?.resumeStudy && studySessionFor(user)) {
      navigate("/student/study-buddy", { replace: true });
      return;
    }
    clearStudySession();
    const inbox = location.state?.inbox;
    if (typeof inbox === "string" && /^\/(student|faculty)\/messages\?chat=[a-f0-9]{24}$/i.test(inbox)
      && inbox.startsWith("/" + role + "/")) {
      window.location.href = inbox;
      return;
    }
    if (role === "admin") window.location.href = "/admin";
    else if (role === "faculty") window.location.href = "/faculty";
    else window.location.href = "/student";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const result = await login(email, password);
      if (result.isFirstLogin) {
        setPendingFirstLogin({ isGoogle: false, role: result.role });
      } else {
        redirect(result.role, result.user);
      }
    } catch (error) {
      const serverMsg =
        error.response?.data?.message ||
        error.response?.data?.msg ||
        "Invalid email or password.";
      setErr(serverMsg);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setErr("");
    try {
      if (!credentialResponse?.credential) {
        setErr("No credential received from Google.");
        return;
      }
      const result = await googleLogin(credentialResponse.credential);
      if (result.isFirstLogin) {
        setPendingFirstLogin({ isGoogle: true, role: result.role });
      } else {
        redirect(result.role, result.user);
      }
    } catch (error) {
      console.error("Google login failed:", error);
      const serverMsg =
        error.response?.data?.message ||
        error.response?.data?.msg ||
        (error.response?.status === 403
          ? "You are not registered with EduHub. Please contact the administrator."
          : "Google authentication failed. Please try again.");
      setErr(serverMsg);
    }
  };

  const handleGoogleError = () => {
    setErr("Google authentication was cancelled or failed.");
  };

  const handleFirstLoginComplete = async (newPassword) => {
    const user = await saveNewPassword(newPassword);
    const role = pendingFirstLogin?.role || "student";
    setPendingFirstLogin(null);
    redirect(role, user);
  };

  const handleDemoLogin = async (account) => {
    setErr("");
    setLoadingDemo(account.role);
    try {
      const result = await login(account.email, account.password);
      redirect(result.role, result.user);
    } catch {
      setErr("Demo login failed. Please ensure demo accounts are seeded.");
    } finally {
      setLoadingDemo(null);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">

        {/* ── LEFT PANEL ── */}
        <div className="login-left">
          <div className="login-left-content">
            <div className="login-brand">
              <span className="login-brand-svg">{icons.school}</span>
              <span className="login-brand-name">EduHub</span>
            </div>
            <h2 className="login-left-heading">Welcome Back!</h2>
            <p className="login-left-sub">
              Your all-in-one student &amp; teacher interaction portal.
            </p>
            <img
              src="/student-illustration.png"
              alt="Education illustration"
              className="login-illustration"
            />
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="login-right">
          <div className="login-form-wrapper">
            <h2 className="login-title">Sign In</h2>
            <p className="login-subtitle">
              Hey, enter your details to sign in to your account
            </p>

            {err && <div className="login-error">{err}</div>}

            <form onSubmit={handleSubmit} className="login-form">
              <div className="login-group">
                <label className="login-label">Email</label>
                <input
                  type="email"
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="login-group">
                <label className="login-label">Password</label>
                <div className="password-group">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <span
                    className="eye-icon"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? icons.eyeOff : icons.eye}
                  </span>
                </div>
              </div>

              <button className="login-btn" type="submit">
                Login
              </button>
            </form>

            <div className="login-or-divider">
              <span>OR</span>
            </div>

            <div className="google-auth-container">
              {googleClientId ? (
                <GoogleOAuthProvider clientId={googleClientId}>
                  <div className="google-btn-wrapper">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                      text="continue_with"
                      shape="rectangular"
                      theme="outline"
                      size="large"
                      width="340"
                    />
                  </div>
                </GoogleOAuthProvider>
              ) : (
                <button
                  type="button"
                  className="google-btn-custom"
                  onClick={() =>
                    setErr("Google Client ID is not configured. Please add VITE_GOOGLE_CLIENT_ID to your frontend .env")
                  }
                >
                  <span className="google-icon-svg">{icons.google}</span>
                  <span className="google-btn-text">Continue with Google</span>
                </button>
              )}
            </div>

            <div className="demo-divider">
              <span>or try a demo account</span>
            </div>

            <div className="demo-buttons">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.role}
                  id={`demo-${account.role}`}
                  className="demo-btn"
                  style={{ "--accent": account.color }}
                  onClick={() => handleDemoLogin(account)}
                  disabled={loadingDemo !== null}
                  type="button"
                >
                  {loadingDemo === account.role ? (
                    <span className="demo-spinner" />
                  ) : (
                    <span className="demo-icon">{account.icon}</span>
                  )}
                  <span className="demo-label">
                    {loadingDemo === account.role ? "..." : account.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

      </div>

      {pendingFirstLogin && (
        <FirstLoginModal
          isGoogle={pendingFirstLogin.isGoogle}
          onComplete={handleFirstLoginComplete}
        />
      )}
    </div>
  );
}
