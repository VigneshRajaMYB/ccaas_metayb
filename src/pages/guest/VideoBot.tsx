import { useNavigate, useSearchParams } from "react-router-dom";

import DemoBookingFlow from "../../components/demo/DemoBookingFlow";
import GuestShell from "../../components/demo/GuestShell";
import { saveCallSession } from "./liveCallStorage";
import "../../components/layout/DashboardLayout.css";

/**
 * Public demo page for direct links: /videobot?id=<encrypted product id>[&step=later]
 */
export default function VideoBot() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("id") ?? "";

  return (
    <GuestShell>
      <section className="md-panel md-videobot vb-panel">

        <DemoBookingFlow
          token={token}
          initialStep={searchParams.get("step") === "later" ? "later" : "choose"}
          onCallReady={(join) => {
            saveCallSession({ ...join, demoToken: token });
            navigate(`/video-meet?token=${encodeURIComponent(join.sessionToken)}`);
          }}
        />

      </section>
    </GuestShell>
  );
}
