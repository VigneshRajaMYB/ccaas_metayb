import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Button, CircularProgress } from "@mui/material";

import VideoCallOutlined from "@mui/icons-material/VideoCallOutlined";
import EventOutlined from "@mui/icons-material/EventOutlined";
import ArrowBackOutlined from "@mui/icons-material/ArrowBackOutlined";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";

import StartLiveDemoForm from "./StartLiveDemoForm";

import {
  useCreateBookingMutation,
  useGetDemoQuery,
} from "../../store/api/demoApi";
import type { LiveSessionJoin } from "../../store/api/demoApi";
import { getApiErrorMessage } from "../../utils/apiError";
import "./DemoBookingFlow.css";

type Step = "choose" | "now" | "later" | "booked";

// Value for <input type="datetime-local"> in the visitor's local time.
const toLocalInputValue = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export type DemoStep = Step;

/**
 * "Demo now" (live AI video call) or "Schedule for later" (booking form).
 * Used by the /videobot page and by the chat widget's Book a demo sheet.
 */
export default function DemoBookingFlow({
  token,
  initialStep = "choose",
  onCallReady,
  onDemoNow,
  compact = false,
}: {
  token: string;
  initialStep?: Step;
  /** Called with the join details once the live session is created. */
  onCallReady: (join: LiveSessionJoin) => void;
  /** "Demo now" handled elsewhere (e.g. the chat widget opens /video-meet in a new tab). */
  onDemoNow?: () => void;
  compact?: boolean;
}) {

  const { data: demo, isLoading, error } = useGetDemoQuery(token, {
    skip: !token,
  });

  const [createBooking, { isLoading: isBooking }] =
    useCreateBookingMutation();

  const [step, setStep] = useState<Step>(initialStep);
  const [formError, setFormError] = useState("");
  const [bookedAt, setBookedAt] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredAt, setPreferredAt] = useState("");
  const [notes, setNotes] = useState("");

  const goTo = (next: Step) => {
    setFormError("");
    setStep(next);
  };

  const handleBook = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");

    const when = new Date(preferredAt);
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      setFormError("Choose a date and time in the future.");
      return;
    }

    try {
      await createBooking({
        token,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        preferredAt: when.toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        notes: notes.trim() || undefined,
      }).unwrap();

      setBookedAt(
        when.toLocaleString(undefined, {
          dateStyle: "full",
          timeStyle: "short",
        })
      );
      goTo("booked");
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    }
  };

  const renderBody = () => {
    if (!token) {
      return (
        <>
          <h2>Demo link missing</h2>
          <p>Open the demo using the link you were given.</p>
        </>
      );
    }

    if (isLoading) return <CircularProgress size={28} />;

    if (error || !demo) {
      return (
        <>
          <h2>Demo unavailable</h2>
          <p>{getApiErrorMessage(error)}</p>
        </>
      );
    }

    const backButton = (
      <button
        type="button"
        className="vb-back"
        onClick={() => goTo("choose")}
      >
        <ArrowBackOutlined fontSize="small" /> Back
      </button>
    );

    if (step === "booked") {
      return (
        <div className="vb-done">
          <CheckCircleOutlined sx={{ fontSize: 48, color: "#36c3e6" }} />
          <h2>You're booked in!</h2>
          <p>
            We&apos;ve sent a confirmation email to <strong>{email}</strong> for
            your {demo.name} demo on <strong>{bookedAt}</strong>, and you&apos;ll
            receive a reminder 3 minutes before it starts.
          </p>
        </div>
      );
    }

    if (step === "now") {
      return (
        <StartLiveDemoForm
          token={token}
          demoName={demo.name}
          onCallReady={onCallReady}
          onBack={() => goTo("choose")}
          onSchedule={() => goTo("later")}
        />
      );
    }

    if (step === "later") {
      return (
        <form className="vb-form" onSubmit={handleBook}>
          {backButton}
          <h2>Schedule a demo</h2>
          <p>Pick a time that suits you and our team will confirm it.</p>

          <label>
            Your name
            <input
              required
              autoFocus
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <div className="vb-row">
            <label>
              Work email
              <input
                required
                type="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label>
              Phone <small>(optional)</small>
              <input
                type="tel"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
          </div>

          <label>
            Preferred date &amp; time
            <input
              required
              type="datetime-local"
              min={toLocalInputValue(new Date())}
              value={preferredAt}
              onChange={(e) => setPreferredAt(e.target.value)}
            />
          </label>

          <label>
            What would you like to see? <small>(optional)</small>
            <textarea
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          {formError && <Alert severity="error">{formError}</Alert>}

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={isBooking}
            startIcon={
              isBooking ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <EventOutlined />
              )
            }
          >
            {isBooking ? "Booking…" : "Book demo"}
          </Button>
        </form>
      );
    }

    return (
      <>
        <h2>{compact ? "How would you like your demo?" : demo.name}</h2>
        {!compact && demo.description && <p>{demo.description}</p>}

        {!demo.ready ? (
          <p>This product's demo is still being prepared.</p>
        ) : (
          <div className="vb-choices">
            <button
              type="button"
              className="vb-choice"
              onClick={() => (onDemoNow ? onDemoNow() : goTo("now"))}
            >
              <VideoCallOutlined />
              <strong>Demo now</strong>
              <span>
                Live video call with our AI guide, who shows you the
                product on screen. A human can join anytime.
              </span>
            </button>

            <button
              type="button"
              className="vb-choice"
              onClick={() => goTo("later")}
            >
              <EventOutlined />
              <strong>Schedule for later</strong>
              <span>
                Pick a date and time, and our team will get in touch.
              </span>
            </button>
          </div>
        )}
      </>
    );
  };

  return <div className={`vb-flow${compact ? " vb-compact" : ""}`}>{renderBody()}</div>;
}
