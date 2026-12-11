
import { useEffect, useRef, useState } from "react";
import "./SplashScreen.css";
import MetaMateOrb from "./live/MetaMateOrb";

interface SplashScreenProps {
  onComplete: () => void;
}

const capabilities = [
  { name: "Vision", icon: "◉", angle: 0 },
  { name: "Voice", icon: "≋", angle: 60 },
  { name: "Browser", icon: "▣", angle: 120 },
  { name: "Intelligence", icon: "✦", angle: 180 },
  { name: "Analytics", icon: "▥", angle: 240 },
  { name: "Collaboration", icon: "◎", angle: 300 },
];

export default function SplashScreen({
  onComplete,
}: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  const completeRef = useRef(onComplete);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      completeRef.current();
      return;
    }

    const startedAt = performance.now();

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;

      setProgress(
        Math.min(100, Math.round((elapsed / 3500) * 100))
      );
    }, 35);

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 3700);

    const completeTimer = window.setTimeout(() => {
      completeRef.current();
    }, 4300);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(exitTimer);
      window.clearTimeout(completeTimer);
    };
  }, []);

  const message =
    progress < 30
      ? "Meet your AI teammate"
      : progress < 65
        ? "Intelligence meets collaboration"
        : progress < 100
          ? "Preparing your experience"
          : "Welcome to MetaMate";

  return (
    <div
      className={`ms-page ${exiting ? "ms-exit" : ""}`}
    >
      <div className="ms-grid" />
      <div className="ms-ambient" />

      {/* Animated background particles */}
      <div className="ms-particles" aria-hidden="true">
        {Array.from({ length: 45 }).map((_, index) => (
          <span
            key={index}
            style={{
              left: `${(index * 37.17) % 100}%`,
              top: `${(index * 19.73) % 100}%`,
              animationDelay: `${(index % 8) * 0.3}s`,
              animationDuration: `${3 + (index % 5)}s`,
            }}
          />
        ))}
      </div>

      <header className="ms-header">
        <div className="ms-company">
          <strong>
            metayb<span>.</span>
          </strong>
          <small>INNOVATION THROUGH INTELLIGENCE</small>
        </div>

        <div className="ms-event">
          <span />
          METATHON 1.0 · 2026
        </div>
      </header>

      <main className="ms-content">
        <div className="ms-presents">
          METAYB PRESENTS
        </div>

        <div className="ms-engine" aria-hidden="true">
          <div className="ms-halo" />

          <div className="ms-ring ms-ring-one" />
          <div className="ms-ring ms-ring-two" />
          <div className="ms-ring ms-ring-three" />

          <div className="ms-scan" />

          <div className="ms-orbit">
            <span />
          </div>

          <div className="ms-orbit ms-orbit-reverse">
            <span />
          </div>

          {capabilities.map((item, index) => (
            <div
              key={item.name}
              className="ms-module-position"
              style={{
                transform: `
                  rotate(${item.angle}deg)
                  translateX(var(--orbit-radius))
                  rotate(${-item.angle}deg)
                `,
              }}
            >
              <div
                className="ms-module"
                style={{
                  animationDelay: `${0.5 + index * 0.15}s`,
                }}
              >
                <span>{item.icon}</span>
                <small>{item.name}</small>
              </div>
            </div>
          ))}

          <div className="ms-agent-orb">
            <MetaMateOrb state="speaking" volume={0.4} />
          </div>
        </div>

        <div className="ms-brand">
          <h1>
            Meta<span>Mate</span>
          </h1>

          <p>Your demo's best teammate.</p>
        </div>

        <div className="ms-loading">
          <div className="ms-loading-label">
            <span>{message}</span>
            <span>{progress}%</span>
          </div>

          <div
            className="ms-progress"
            role="progressbar"
            aria-label="Startup animation"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="ms-endorsement">
          AN INNOVATION BY
          <strong>metayb<span>.</span></strong>
        </div>
      </main>

      <footer className="ms-footer">
        <span>© 2026 METAYB</span>
        <span>AI INTELLIGENCE · HUMAN CONNECTION</span>
        <span>METAMATE V1.0</span>
      </footer>
    </div>
  );
}
