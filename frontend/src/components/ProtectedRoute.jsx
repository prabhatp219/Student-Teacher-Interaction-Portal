import PropTypes from "prop-types";
import { useContext } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) return null; // or a spinner if you're feeling fancy

  if (!user) return <Navigate to="/login" replace state={{ inbox: location.pathname + location.search }} />;

  if (role && user.role !== role) return <Navigate to="/" replace />;

  return children;
}

ProtectedRoute.propTypes = { children: PropTypes.node.isRequired, role: PropTypes.string };
