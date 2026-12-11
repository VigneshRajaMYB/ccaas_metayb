import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Alert, Button, CircularProgress, Tooltip } from "@mui/material";
import { LiveKitRoom, useConnectionState, useLocalParticipant, useParticipants } from "@livekit/components-react";
import { ConnectionError, ConnectionState, ParticipantKind } from "livekit-client";
import CallEndOutlined from "@mui/icons-material/CallEndOutlined";

import CallHeader from "../../components/live/CallHeader";
import CallNotice from "../../components/live/CallNotice";
import LiveCallStage from "../../components/live/LiveCallStage";
import type { EarlierLine } from "../../components/live/CallChat";
import MediaControls from "../../components/live/MediaControls";
import { useMetaMateEvents } from "../../components/live/useMetaMateEvents";
import {
  useEndLiveSessionMutation,
  useJoinLiveSessionMutation,
  useLiveSessionHeartbeatMutation,
} from "../../store/api/liveApi";
import type { HumanJoin } from "../../store/api/liveApi";
import { getApiErrorMessage } from "../../utils/apiError";
import { ESCALATIONS_PATH } from "../../config/navigation";
import "../../components/layout/DashboardLayout.css";
import "../../components/live/LiveCall.css";

const HEARTBEAT_MS = 20_000;
// Joining the call room normally takes about a second. Past this, retry once with a
// fresh link, then offer "Try again".
const CONNECT_STUCK_MS = 12_000;
const DEVICE_WARNING =
  "Your camera or microphone couldn't start. Allow access in the browser's address bar, then turn it on with the buttons below.";

function SpecialistControls({
  sessionId,
  visitorName,
  deviceWarning,
  onDismissDeviceWarning,
  onCustomerLeft,
  onEnding,
  attempt,
  onRetry,
  onEndFailed,
}: {
  sessionId: string;
  visitorName: string;
  deviceWarning: string;
  onDismissDeviceWarning: () => void;
  onCustomerLeft: () => void;
  onEnding: () => void;
  /** How many times the room has been reopened (0 = first try). */
  attempt: number;
  onRetry: () => void;
  onEndFailed: () => void;
}) {
  const navigate = useNavigate();
  const { localParticipant } = useLocalParticipant();
  const participants = useParticipants();
  const [endCall, { isLoading: isEnding }] = useEndLiveSessionMutation();
  const [heartbeat] = useLiveSessionHeartbeatMutation();
  const [earlier, setEarlier] = useState<EarlierLine[]>([]);
  const [aiLeft, setAiLeft] = useState(false);
  const [error, setError] = useState("");

  // Where the connection to the call room is, so the stage never just spins.
  const connection = useConnectionState();
  const connected = connection === ConnectionState.Connected;
  const reconnecting =
    connection === ConnectionState.Reconnecting || connection === ConnectionState.SignalReconnecting;
  const [stuck, setStuck] = useState(false);
  if (connected && stuck) setStuck(false);
  useEffect(() => {
    if (connected) return;
    const timer = window.setTimeout(() => setStuck(true), CONNECT_STUCK_MS);
    return () => window.clearTimeout(timer);
  }, [connected]);
  // The first stall: quietly reopen the room with a fresh link. After that, let them choose.
  const autoRetried = useRef(false);
  useEffect(() => {
    if (!stuck || connected || attempt > 0 || autoRetried.current) return;
    autoRetried.current = true;
    console.warn(`[MetaMate] still not connected to the call after ${CONNECT_STUCK_MS / 1000}s (state: ${connection}); retrying`);
    onRetry();
  }, [stuck, connected, attempt, connection, onRetry]);

  useMetaMateEvents((event) => {
    if (event.type === "handover_context") setEarlier(event.lines);
    if (event.type === "ai_left") setAiLeft(true);
  });

  // Keeps this specialist "in a call" (not offered other calls) while the page is open.
  useEffect(() => {
    const beat = () => heartbeat(sessionId);
    beat();
    const timer = window.setInterval(beat, HEARTBEAT_MS);
    return () => window.clearInterval(timer);
  }, [heartbeat, sessionId]);

  // The customer left: end the call (frees everything) and say so.
  const customer = participants.find((p) => p.identity.startsWith("visitor-"));
  const [sawCustomer, setSawCustomer] = useState(false);
  if (customer && !sawCustomer) setSawCustomer(true);
  const customerLeft = sawCustomer && !customer;
  const leftHandled = useRef(false);
  useEffect(() => {
    if (!customerLeft || leftHandled.current) return;
    leftHandled.current = true;
    onCustomerLeft();
    endCall(sessionId);
  }, [customerLeft, endCall, onCustomerLeft, sessionId]);

  // MetaMate is still in the room saying goodbye.
  const handingOver =
    !aiLeft && participants.some((p) => p.kind === ParticipantKind.AGENT || p.identity.startsWith("agent-"));

  const handleEnd = async () => {
    setError("");
    onEnding();
    try {
      await endCall(sessionId).unwrap();
      navigate(ESCALATIONS_PATH);
    } catch (err) {
      onEndFailed();
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <LiveCallStage
      mode="specialist"
      aiLeft={aiLeft}
      localIdentity={localParticipant.identity}
      earlier={earlier}
      waitingText={
        reconnecting
          ? "Your connection dropped. Reconnecting…"
          : !connected
            ? stuck && attempt > 0
              ? "Still connecting to the call…"
              : "Connecting you to the call…"
            : `Waiting for ${visitorName}…`
      }
      banner={
        stuck && !connected && attempt > 0 ? (
          <Alert
            severity="warning"
            className="lc-alert"
            action={
              <Button color="inherit" size="small" onClick={onRetry}>
                Try again
              </Button>
            }
          >
            Connecting is taking longer than usual. Check your internet connection, or try again.
          </Alert>
        ) : error ? (
          <Alert severity="error" onClose={() => setError("")} className="lc-alert">
            {error}
          </Alert>
        ) : deviceWarning ? (
          <Alert severity="warning" onClose={onDismissDeviceWarning} className="lc-alert">
            {deviceWarning}
          </Alert>
        ) : handingOver ? (
          <div className="lc-banner">
            <span className="lc-banner-spinner" />
            MetaMate is handing {visitorName} over to you…
          </div>
        ) : null
      }
      controls={
        <>
          <MediaControls allowScreenShare onError={setError} />

          <Tooltip title="End the call for you and the customer">
            <span>
              <button
                type="button"
                className="lc-btn lc-btn-danger lc-btn-wide"
                disabled={isEnding}
                onClick={handleEnd}
              >
                <CallEndOutlined />
                End call
              </button>
            </span>
          </Tooltip>
        </>
      }
    />
  );
}

/**
 * The specialist's view of a live demo (opened from the incoming-call popup or
 * Escalations). MetaMate hands the customer over and leaves; then it's a video call.
 */
export default function SpecialistCall() {
  const { sessionId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [join, setJoin] = useState<HumanJoin | null>(
    (location.state as { join?: HumanJoin } | null)?.join ?? null
  );
  const [joinCall, { isLoading, error }] = useJoinLiveSessionMutation();
  const [customerLeft, setCustomerLeft] = useState(false);
  // Read by onDisconnected, which can fire before the state update renders.
  const customerLeftRef = useRef(false);
  const endingRef = useRef(false);
  const connectedRef = useRef(false);
  const [connectError, setConnectError] = useState("");
  const [callEnded, setCallEnded] = useState(false);
  const [deviceWarning, setDeviceWarning] = useState("");
  // Bumped on "Try again" so <LiveKitRoom> reconnects from scratch.
  const [attempt, setAttempt] = useState(0);

  const retry = async () => {
    setConnectError("");
    connectedRef.current = false;
    try {
      setJoin(await joinCall(sessionId).unwrap()); // a fresh token
      setAttempt((n) => n + 1);
    } catch (err) {
      setConnectError(getApiErrorMessage(err));
    }
  };

  // Opened without join details (page reload, a link, "Open call"): join straight away.
  // The same specialist may always rejoin their own call.
  const joinNow = async () => {
    try {
      setJoin(await joinCall(sessionId).unwrap());
    } catch {
      // shown via `error`
    }
  };
  const autoJoined = useRef(false);
  useEffect(() => {
    if (join || autoJoined.current) return;
    autoJoined.current = true;
    void joinNow();
  });

  if (connectError && join) {
    return (
      <CallNotice
        title="Couldn't connect to the call"
        actions={
          <>
            <Button variant="contained" className="lc-cta" disabled={isLoading} onClick={retry}>
              Try again
            </Button>
            <Button onClick={() => navigate(ESCALATIONS_PATH, { replace: true })}>Back to escalations</Button>
          </>
        }
      >
        <p>{connectError}</p>
      </CallNotice>
    );
  }

  if (callEnded && join) {
    return (
      <CallNotice
        title="The call has ended"
        actions={
          <Button variant="contained" className="lc-cta" onClick={() => navigate(ESCALATIONS_PATH, { replace: true })}>
            Back to escalations
          </Button>
        }
      >
        <p>Your call with {join.session.visitorName} is over.</p>
      </CallNotice>
    );
  }

  if (customerLeft && join) {
    return (
      <CallNotice
        title="The customer left the call"
        actions={
          <Button variant="contained" className="lc-cta" onClick={() => navigate(ESCALATIONS_PATH, { replace: true })}>
            Back to escalations
          </Button>
        }
      >
        <p>{join.session.visitorName} has left, so the call has ended.</p>
      </CallNotice>
    );
  }

  if (!join) {
    return (
      <div className="md-guest">
        <section className="md-panel vb-panel">
          <h1>{error ? "Couldn't join the call" : "Joining the call…"}</h1>
          {error ? (
            <Alert severity="error">{getApiErrorMessage(error)}</Alert>
          ) : (
            <p style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <CircularProgress size={18} /> Opening your camera and microphone…
            </p>
          )}
          <div style={{ display: "flex", gap: 12 }}>
            {error && (
              <Button variant="contained" disabled={isLoading} onClick={joinNow}>
                Try again
              </Button>
            )}
            <Button onClick={() => navigate(ESCALATIONS_PATH)}>Back to escalations</Button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="lc-page">
      <CallHeader
        title={join.session.productName}
        subtitle={`With ${join.session.visitorName}`}
      />

      <LiveKitRoom
        key={attempt}
        serverUrl={join.livekitUrl}
        token={join.participantToken}
        connect
        audio
        video
        className="lc-room"
        onConnected={() => {
          connectedRef.current = true;
        }}
        onError={(err) => {
          // A blocked or missing camera/mic must not stop the call: say so and carry on.
          const deviceProblem = /device|permission|notallowed|notfound|notreadable/i.test(`${err.name} ${err.message}`);
          if (err instanceof ConnectionError || (!connectedRef.current && !deviceProblem)) {
            setConnectError(`We couldn't reach the call server (${err.message}). Check your connection and try again.`);
          } else {
            setDeviceWarning(DEVICE_WARNING);
          }
        }}
        onMediaDeviceFailure={() =>
          setDeviceWarning(DEVICE_WARNING)
        }
        onDisconnected={() => {
          if (customerLeftRef.current || endingRef.current) return;
          if (connectedRef.current) setCallEnded(true);
          else setConnectError("The connection to the call was lost before it started.");
        }}
      >
        <SpecialistControls
          sessionId={sessionId}
          visitorName={join.session.visitorName}
          deviceWarning={deviceWarning}
          onDismissDeviceWarning={() => setDeviceWarning("")}
          onEnding={() => {
            endingRef.current = true;
          }}
          attempt={attempt}
          onRetry={retry}
          onEndFailed={() => {
            endingRef.current = false;
          }}
          onCustomerLeft={() => {
            customerLeftRef.current = true;
            setCustomerLeft(true);
          }}
        />
      </LiveKitRoom>
    </div>
  );
}
