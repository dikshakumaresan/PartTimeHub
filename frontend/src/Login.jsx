
import React, { useState } from "react";
import "./Login.css";

function Login({ onBack, onRegister, onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        "https://parttimehub-backend.onrender.com/api/auth/login.php",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          credentials: "include",
          body: JSON.stringify({
            email: email,
            password: password
          })
        }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setMessage("Login successful!");

        console.log("Logged in user:", result.user);

        if (onLoginSuccess) {
          onLoginSuccess(result.user);
        }
      } else {
        setMessage(result.message || "Login failed.");
      }

    } catch (error) {
      console.error("Login error:", error);
      setMessage(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">

        <button
          type="button"
          className="login-back"
          onClick={onBack}
        >
          ← Back to Home
        </button>

        <h1>Welcome Back!</h1>

        <p className="login-subtitle">
          Sign in to continue to PartTimeHub.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Email Address</label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {message && (
            <p className="login-message" role="status">
              {message}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="signup-link">
          Don't have an account?

          <button
            type="button"
            onClick={onRegister}
          >
            Sign Up
          </button>
        </p>

      </div>
    </div>
  );
}

export default Login;
