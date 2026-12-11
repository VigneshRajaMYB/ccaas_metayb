import { useState } from "react";
import { BrowserRouter } from "react-router-dom";

import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import SplashScreen from "./components/SplashScreen";
import AppRoutes from "./routes/AppRoutes";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#36c3e6", contrastText: "#0a1206" },
    secondary: { main: "#5CC8FF" },
    background: { default: "#030c0f", paper: "#08222b" },
    text: { primary: "#eef2fb", secondary: "#9ebec9" },
    divider: "rgba(165, 202, 215, 0.14)",
    success: { main: "#5EE6C5" },
    error: { main: "#FF7A90" },
    warning: { main: "#FFC861" },
    info: { main: "#5CC8FF" },
  },

  typography: {
    fontFamily: "Inter, 'Segoe UI', Arial, sans-serif",
    h1: { fontFamily: "'Space Grotesk', Inter, sans-serif", letterSpacing: "-0.02em" },
    h2: { fontFamily: "'Space Grotesk', Inter, sans-serif", letterSpacing: "-0.02em" },
    h3: { fontFamily: "'Space Grotesk', Inter, sans-serif", letterSpacing: "-0.02em" },
    h4: { fontFamily: "'Space Grotesk', Inter, sans-serif" },
    h5: { fontFamily: "'Space Grotesk', Inter, sans-serif" },
    h6: { fontFamily: "'Space Grotesk', Inter, sans-serif" },
  },

  shape: { borderRadius: 14 },

  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: "none", fontWeight: 600, boxShadow: "none", borderRadius: 12 },
      },
      variants: [
        {
          props: { variant: "contained", color: "primary" },
          style: {
            background: "linear-gradient(120deg, #49c9e9, #36c3e6 45%, #8fe8c9)",
            "&:hover": { boxShadow: "0 10px 30px -10px rgba(54, 195, 230,.6)" },
          },
        },
      ],
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: "none" },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          background: "linear-gradient(180deg, #092935, #061d26)",
          border: "1px solid rgba(165, 202, 215, 0.14)",
          boxShadow: "0 40px 80px -30px rgba(0,0,0,.8)",
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: "rgba(255,255,255,0.03)",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(165, 202, 215, 0.18)" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(165, 202, 215, 0.35)" },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { background: "#0f3542", border: "1px solid rgba(165, 202, 215,.18)", fontSize: 12.5 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: "none", fontWeight: 600, fontSize: 14, minHeight: 44 },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 3, borderRadius: 3, background: "linear-gradient(90deg,#36c3e6,#5ee6c5)", boxShadow: "0 0 12px rgba(54, 195, 230,.6)" },
      },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
  },
});

export default function App() {
  const [showSplash, setShowSplash] = useState(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Embedded chatbot, public demo and preview windows open straight away.
    const isStandalonePage = /^\/(widget|videobot|video-meet|preview|live|join|meeting)(\/|$)/.test(
      window.location.pathname,
    );

    return (
      !reducedMotion &&
      !isStandalonePage &&
      sessionStorage.getItem("metamateSplashSeen") !== "true"
    );
  });

  const handleSplashComplete = () => {
    sessionStorage.setItem("metamateSplashSeen", "true");
    setShowSplash(false);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <BrowserRouter>
        {showSplash ? (
          <SplashScreen onComplete={handleSplashComplete} />
        ) : (
          <AppRoutes />
        )}
      </BrowserRouter>
    </ThemeProvider>
  );
}
