import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, CircularProgress } from "@mui/material";
import { LiveKitRoom } from "@livekit/components-react";
import { DisconnectReason } from "livekit-client";

import CallHeader from "../../components/live/CallHeader";
import CallNotice from "../../components/live/CallNotice";
import VisitorCall from "../../components/live/VisitorCall";
import StartLiveDemoForm from "../../components/demo/StartLiveDemoForm";
import GuestShell from "../../components/demo/GuestShell";
import { useSecondsLeft } from "../../components/live/useSecondsLeft";
import { useGetDemoQuery, useJoinMeetMutation } from "../../store/api/demoApi";
import type { MeetJoin } from "../../store/api/demoApi";
import { getApiErrorMessage } from "../../utils/apiError";
import { rememberLastCallToken, saveCallSession } from "./liveCallStorage";
import "../../components/layout/DashboardLayout.css";
import "../../components/live/LiveCall.css";

const scheduleLink = (demoToken: string) => `/videobot?id=${encodeURIComponent(demoToken)}&step=later`;

/** /video-meet?demo=<product link>: meet MetaMate, then start the call. */
function MeetStart({ demoToken }: { demoToken: string }) {
  const navigate = useNavigate();
  const { data: demo, isLoading, error } = useGetDemoQuery(demoToken);

  if (isLoading) {
    return (
      <div className="md-guest">
        <section className="md-panel md-videobot vb-panel lc-meet-loading">
          <CircularProgress size={28} />
        </section>
      </div>
    );
  }

  if (error || !demo || !demo.ready) {
    return (
      <CallNotice tone="error" title="Demo unavailable">
        <p>{error ? getApiErrorMessage(error) : "This product's demo is still being prepared."}</p>
      </CallNotice>
    );
  }

  return (
    <GuestShell productName={demo.name}>
      <section className="md-panel md-videobot vb-panel">
        <div className="vb-flow">
          <StartLiveDemoForm
            token={demoToken}
            demoName={demo.name}
            onSchedule={() => navigate(scheduleLink(demoToken))}
            onCallReady={(join) => {
              saveCallSession({ ...join, demoToken });
              // The link now points at the call itself: a refresh rejoins it.
              navigate(`/video-meet?token=${encodeURIComponent(join.sessionToken)}`, { replace: true });
            }}
          />
        </div>
      </section>
    </GuestShell>
  );
}

/** /video-meet?token=<call link>: join (or rejoin) the call the link points at. */
function MeetCall({ sessionToken }: { sessionToken: string }) {
  const [joinMeet] = useJoinMeetMutation();
  const [join, setJoin] = useState<MeetJoin | null>(null);
  const [joinError, setJoinError] = useState<{ status: unknown; message: string } | null>(null);
  const [ended, setEnded] = useState<"left" | "elsewhere" | null>(null);
  const [connectError, setConnectError] = useState("");
  const [mediaWarning, setMediaWarning] = useState("");
  const [handedOver, setHandedOver] = useState(false);
  const requested = useRef("");
  const secondsLeft = useSecondsLeft(handedOver ? undefined : join?.endsAt);

  useEffect(() => {
    if (requested.current === sessionToken) return;
    requested.current = sessionToken;
    joinMeet(sessionToken)
      .unwrap()
      .then((result) => {
        setJoin(result);
        rememberLastCallToken(sessionToken);
        if (result.status === "human_joined") setHandedOver(true);
      })
      .catch((err: unknown) =>
        setJoinError({
          status: typeof err === "object" && err && "status" in err ? (err as { status: unknown }).status : null,
          message: getApiErrorMessage(err),
        })
      );
  }, [joinMeet, sessionToken]);

  const onHandover = useCallback(() => setHandedOver(true), []);

  if (joinError) {
    const over = joinError.status === 410;
    return (
      <CallNotice tone={over ? "done" : "error"} title={over ? "This demo has ended" : "This link doesn't work"}>
        <p>
          {over
            ? "Thanks for joining! You can start a new demo any time from the website you came from."
            : joinError.message}
        </p>
      </CallNotice>
    );
  }

  if (!join) {
    return (
      <div className="lc-notice-page">
        <div className="lc-meet-connecting">
          <CircularProgress size={30} />
          <span>Connecting you to your demo…</span>
        </div>
      </div>
    );
  }

  if (ended === "elsewhere") {
    return (
      <CallNotice title="Continued in another tab">
        <p>This call was opened in another tab or window, so it moved there.</p>
      </CallNotice>
    );
  }

  if (ended || connectError) {
    // The agent closes the call when the time limit is reached (not after a handover).
    const timeUp = !connectError && !handedOver && secondsLeft !== null && secondsLeft <= 15;
    return (
      <CallNotice
        tone={connectError ? "error" : timeUp ? "time" : "done"}
        title={connectError ? "We couldn't connect the call" : timeUp ? "That's a wrap!" : "Thanks for joining!"}
        actions={
          join.demoToken && (
            <Button component={Link} to={scheduleLink(join.demoToken)} variant="contained" className="lc-cta">
              {connectError ? "Schedule a demo instead" : "Schedule a follow-up"}
            </Button>
          )
        }
      >
        {connectError ? (
          <p>{connectError}</p>
        ) : timeUp ? (
          <p>
            Your {join.maxCallMinutes ?? 12}-minute {join.productName} demo has ended. Want to go deeper?
            Book a follow-up and our team will pick up where MetaMate left off.
          </p>
        ) : (
          <p>We hope the {join.productName} demo was helpful.</p>
        )}
      </CallNotice>
    );
  }

  return (
    <div className="lc-page">
      <CallHeader
        title={join.productName}
        subtitle={handedOver ? "Live call with our team" : "Live AI demo"}
        secondsLeft={secondsLeft}
      />

      {mediaWarning && (
        <Alert severity="warning" onClose={() => setMediaWarning("")} className="lc-page-alert">
          {mediaWarning}
        </Alert>
      )}

      <LiveKitRoom
        serverUrl={join.livekitUrl}
        token={join.participantToken}
        connect
        audio
        video={false}
        className="lc-room"
        onDisconnected={(reason) =>
          setEnded(reason === DisconnectReason.DUPLICATE_IDENTITY ? "elsewhere" : "left")
        }
        onError={(err) => setConnectError(err.message)}
        onMediaDeviceFailure={() =>
          setMediaWarning(
            "Your microphone or camera could not be started. Allow access in your browser, then try again. You can also type in the chat."
          )
        }
      >
        <VisitorCall
          sessionToken={sessionToken}
          productName={join.productName}
          secondsLeft={secondsLeft}
          onHandover={onHandover}
        />
      </LiveKitRoom>
    </div>
  );
}

/**
 * The visitor's meeting page, opened in its own tab (e.g. from the chat bot's
 * "Instant demo"). `?demo=` starts a call; `?token=` is the call's own link.
 */
export default function VideoMeet() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const demo = params.get("demo");

  if (token) return <MeetCall key={token} sessionToken={token} />;
  if (demo) return <MeetStart demoToken={demo} />;
  return (
    <CallNotice tone="error" title="Demo link missing">
      <p>Open the demo from the website you came from.</p>
    </CallNotice>
  );
}
