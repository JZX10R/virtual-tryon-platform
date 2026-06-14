import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth.jsx";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import TryOnPage from "./pages/TryOnPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import SavedLooks from "./pages/SavedLooks.jsx";

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <AuthProvider>
      <Navbar />
      <Routes>
        <Route path="/"         element={<Home />} />
        <Route path="/tryon"    element={<TryOnPage />} />
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/saved"    element={<PrivateRoute><SavedLooks /></PrivateRoute>} />
      </Routes>
    </AuthProvider>
  );
}
