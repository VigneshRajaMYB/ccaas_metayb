
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  Box,
  Button,
  TextField,
  Stack,
  Alert,
  InputAdornment,
  IconButton,
  CircularProgress,
} from "@mui/material";

import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import {
  useLoginMutation,
  normalizeEmail,
} from "../store/api/authApi";

import {
  getApiErrorMessage,
} from "../utils/apiError";

import MetaMateOrb from "../components/live/MetaMateOrb";
import "./Login.css";

const fieldStyles = {
  "& .MuiOutlinedInput-root": {
    color: "#eef2fb",
    bgcolor: "#09161a",
    borderRadius: "12px",

    "& fieldset": {
      borderColor: "#224c5b",
    },

    "&:hover fieldset": {
      borderColor: "#7c97a1",
    },

    "&.Mui-focused fieldset": {
      borderColor: "#36c3e6",
    },

    "&.Mui-focused": {
      boxShadow: "0 0 0 4px rgba(151, 193, 209,0.06)",
    },
  },

  "& input::placeholder": {
    color: "#77929c",
    opacity: 1,
  },

  "& input:-webkit-autofill": {
    WebkitBoxShadow: "0 0 0 100px #09161a inset",
    WebkitTextFillColor: "#eef2fb",
    caretColor: "#eef2fb",
  },
};

const STAGE_FEATURES = [
  {
    key: "one",
    icon: "◉",
    title: "Product vision",
    subtitle: "Live walkthroughs",
    capabilityIndex: 0,
    eyebrow: "LIVE WEBSITE WALKTHROUGHS",
    headlineTop: "See every feature",
    headlineAccent: "live on screen.",
    description:
      "MetaMate opens your real product website during the call, navigates pages, and highlights key flows in real time.",
  },
  {
    key: "two",
    icon: "≋",
    title: "Voice intelligence",
    subtitle: "Natural conversations",
    capabilityIndex: 2,
    eyebrow: "NATURAL VOICE & CHAT AI",
    headlineTop: "Conversations that",
    headlineAccent: "answer instantly.",
    description:
      "Visitors speak or type freely while MetaMate pulls grounded answers directly from your crawled knowledge base.",
  },
  {
    key: "three",
    icon: "◎",
    title: "Human collaboration",
    subtitle: "Expert handover",
    capabilityIndex: 1,
    eyebrow: "SEAMLESS HUMAN HANDOVER",
    headlineTop: "Right specialist,",
    headlineAccent: "right on time.",
    description:
      "When prospects need custom pricing or deep support, MetaMate routes the live video call straight to your ready team.",
  },
  {
    key: "four",
    icon: "▥",
    title: "Demo intelligence",
    subtitle: "Actionable insights",
    capabilityIndex: 0,
    eyebrow: "ALWAYS-ON DEMO INSIGHTS",
    headlineTop: "Turn every visit",
    headlineAccent: "into pipeline.",
    description:
      "Capture qualified demo bookings, session history, and visitor intent around the clock without adding team overhead.",
  },
] as const;

const CAPABILITIES = [
  "Live demos",
  "Human handover",
  "24/7 availability",
] as const;

export default function Login() {
  const navigate = useNavigate();

  const [login, { isLoading }] =
    useLoginMutation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] = useState("");
  const [activeFeature, setActiveFeature] = useState(0);
  const [cyclePaused, setCyclePaused] = useState(false);
  const currentFeature = STAGE_FEATURES[activeFeature];

  useEffect(() => {
    if (cyclePaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % STAGE_FEATURES.length);
    }, 3200);

    return () => window.clearInterval(timer);
  }, [cyclePaused]);

  const handleLogin = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    const formattedEmail = normalizeEmail(email);

    if (!formattedEmail) {
      setError("Please enter your username.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(formattedEmail)) {
      setError("Please enter a valid username or email.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      // On success, authApi stores the user and tokens in Redux.
      await login({
        email: formattedEmail,
        password,
      }).unwrap();

      sessionStorage.removeItem("demoSession");

      navigate("/dashboard", {
        replace: true,
      });
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <Box className="ml-page">
      <div className="ml-background-grid" />
      <div className="ml-glow ml-glow-left" />
      <div className="ml-glow ml-glow-right" />

      {/* Product and company branding */}
      <header className="ml-header">
        <div className="ml-product">
          <div className="ml-logo">M</div>

          <div>
            <div className="ml-product-name">
              Meta<span>Mate</span>
            </div>

            <div className="ml-product-caption">
              INTELLIGENT DEMO PLATFORM
            </div>
          </div>
        </div>

        <div className="ml-company">
          <small>AN INNOVATION BY</small>

          <strong>
            Metayb<span>.</span>
          </strong>
        </div>
      </header>

      <main className="ml-main">
        <section
          className="ml-experience"
          onMouseEnter={() => setCyclePaused(true)}
          onMouseLeave={() => setCyclePaused(false)}
        >
          <div
            className="ml-stage"
            aria-hidden="true"
          >
            <div className="ml-orbit ml-orbit-one" />
            <div className="ml-orbit ml-orbit-two" />
            <div className="ml-orbit ml-orbit-three" />

            <div className="ml-orbit-moving">
              <span />
            </div>

            <div className="ml-agent-halo" />

            <div className="ml-agent-orb">
              <MetaMateOrb state="speaking" volume={0.35} />
            </div>

            {STAGE_FEATURES.map((feature, index) => (
              <div
                key={feature.key}
                className={`ml-feature ml-feature-${feature.key}${
                  activeFeature === index ? " ml-feature-active" : ""
                }`}
                onMouseEnter={() => setActiveFeature(index)}
              >
                <div className="ml-feature-icon">
                  {feature.icon}
                </div>

                <div>
                  <strong>{feature.title}</strong>
                  <small>{feature.subtitle}</small>
                </div>
              </div>
            ))}
          </div>

          <div className="ml-brand-content">
            <div key={currentFeature.key} className="ml-brand-slide">
              <div className="ml-eyebrow">
                <span />
                {currentFeature.eyebrow}
              </div>

              <h1>
                {currentFeature.headlineTop}
                <br />
                <span>{currentFeature.headlineAccent}</span>
              </h1>

              <p>{currentFeature.description}</p>
            </div>

            <div className="ml-capabilities">
              {CAPABILITIES.map((label, index) => {
                const isSynced =
                  STAGE_FEATURES[activeFeature].capabilityIndex === index;
                return (
                  <span
                    key={label}
                    className={isSynced ? "ml-capability-active" : undefined}
                    style={{ animationDelay: `${0.25 + index * 0.1}s` }}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* Login */}
        <section className="ml-login-section">
          <div className="ml-card">
            <div className="ml-card-highlight" />

            <div className="ml-workspace">
              <span />
              METAYB WORKSPACE
            </div>

            <h2>Welcome back.</h2>

            <p className="ml-subtitle">
              Your next great demo starts here.
            </p>

            <Box
              component="form"
              onSubmit={handleLogin}
            >
              <Stack spacing={1}>
                {error && (
                  <Alert
                    severity="error"
                    onClose={() => setError("")}
                    sx={{
                      bgcolor: "#351B1B",
                      color: "#FFB4B4",
                      border: "1px solid #653434",
                      borderRadius: "12px",
                    }}
                  >
                    {error}
                  </Alert>
                )}

                {/* Username */}
                <div>
                  <label
                    htmlFor="metamate-email"
                    className="ml-field-label"
                  >
                    Username or work email
                  </label>

                  <TextField
                    id="metamate-email"
                    fullWidth
                    required
                    type="text"
                    autoComplete="username"
                    placeholder="Enter your username"
                    value={email}
                    disabled={isLoading}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                    slotProps={{
                      htmlInput: {
                        autoCapitalize: "none",
                        spellCheck: false,
                      },
                    }}
                    sx={fieldStyles}
                  />

                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="metamate-password"
                    className="ml-field-label"
                  >
                    Password
                  </label>

                  <TextField
                    id="metamate-password"
                    fullWidth
                    required
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    disabled={isLoading}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              type="button"
                              disabled={isLoading}
                              aria-label={
                                showPassword
                                  ? "Hide password"
                                  : "Show password"
                              }
                              onClick={() =>
                                setShowPassword(
                                  (prev) => !prev
                                )
                              }
                              sx={{
                                color: "#8da5ae",
                              }}
                            >
                              {showPassword ? (
                                <VisibilityOff />
                              ) : (
                                <Visibility />
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                    sx={fieldStyles}
                  />
                </div>

                {/* Submit */}
                <Button
                  fullWidth
                  type="submit"
                  variant="contained"
                  disabled={
                    isLoading ||
                    !email.trim() ||
                    !password
                  }
                  sx={{
                    py: 1.9,
                    px: 2.5,
                    background: "linear-gradient(120deg, #49c9e9, #36c3e6 45%, #8fe8c9)",
                    color: "#07110a",
                    borderRadius: "12px",
                    textTransform: "none",
                    fontWeight: 700,
                    fontSize: 15,
                    boxShadow: "none",

                    justifyContent: isLoading
                      ? "center"
                      : "space-between",

                    "&:hover": {
                      background: "linear-gradient(120deg, #60d0eb, #47c8e8 45%, #a2f0d6)",
                      boxShadow:
                        "0 8px 30px rgba(151, 193, 209,0.16)",
                    },

                    "&.Mui-disabled": {
                      background: "rgba(255,255,255,0.06)",
                      color: "#91a8b1",
                    },
                  }}
                >
                  {isLoading ? (
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                      }}
                    >
                      <CircularProgress
                        size={19}
                        thickness={5}
                        sx={{
                          color: "#36c3e6",
                        }}
                      />

                      Signing in...
                    </Box>
                  ) : (
                    <>
                      Enter workspace
                      <span>→</span>
                    </>
                  )}
                </Button>
              </Stack>
            </Box>

            <div className="ml-divider" />

            {/* <div className="ml-card-footer">
              <div className="ml-footer-icon">
                ✦
              </div>

              <div>
                <strong>
                  AI intelligence. Human connection.
                </strong>

                <small>
                  Built with innovation at Metayb.
                </small>
              </div>
            </div> */}
          </div>

          {/* <div className="ml-event">
            <span>METATHON 1.0</span>
            <span>DECEMBER 2026</span>
          </div> */}
        </section>
      </main>

      <footer className="ml-footer">
        <span>© 2026 METAYB</span>
        <span>INNOVATION THROUGH INTELLIGENCE</span>
        <span>METAMATE · V1.0</span>
      </footer>
    </Box>
  );
}
