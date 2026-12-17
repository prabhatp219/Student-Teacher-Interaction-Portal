import PropTypes from "prop-types";
import { createContext, useState, useEffect } from "react";
import { api } from "../utils/api";
import { pushOwner, stopPush } from "../utils/push";
import { disconnectSocket } from "../utils/socket";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sessionChanged = event => {
      if (event.key === "token" && event.newValue !== token) {
        disconnectSocket();
        window.location.reload();
      }
    };
    window.addEventListener("storage", sessionChanged);
    return () => window.removeEventListener("storage", sessionChanged);
  }, [token]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    api.get("/auth/me", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setUser(res.data))
    .catch((err) => {
      // Only wipe session if the server explicitly rejects the token with 401
      if (err.response && err.response.status === 401) {
        logout({ expired: true });
      }
    })
    .finally(() => setLoading(false));
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });

    const user = res.data.user;
    if (pushOwner() && pushOwner() !== user._id) await stopPush().catch(() => {});

    localStorage.setItem("token", res.data.token);
    localStorage.setItem("role", user.role);

    setToken(res.data.token);
    setUser(user);
    setLoading(false);

    return { role: user.role, isFirstLogin: !!res.data.isFirstLogin, user };
  };

  const googleLogin = async (credential) => {
    const res = await api.post("/auth/google", { credential });

    const user = res.data.user;
    if (pushOwner() && pushOwner() !== user._id) await stopPush().catch(() => {});

    localStorage.setItem("token", res.data.token);
    localStorage.setItem("role", user.role);

    setToken(res.data.token);
    setUser(user);
    setLoading(false);

    return { role: user.role, isFirstLogin: !!res.data.isFirstLogin, user };
  };

  const setPassword = async (newPassword) => {
    const res = await api.post("/auth/set-password", { password: newPassword });
    const updatedUser = res.data.user;
    setUser(updatedUser);
    return updatedUser;
  };

  const logout = ({ expired = false } = {}) => {
    disconnectSocket();
    if (!expired && pushOwner()) stopPush().catch(() => {});
    setUser(null);
    setToken(null);
    setLoading(false);
    localStorage.removeItem("token");
    localStorage.removeItem("role");
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, googleLogin, logout, setPassword }}>
      {children}
    </AuthContext.Provider>
  );
};

AuthProvider.propTypes = { children: PropTypes.node.isRequired };
