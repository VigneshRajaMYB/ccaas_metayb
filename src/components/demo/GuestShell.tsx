import type { ReactNode } from "react";
import RecordVoiceOverOutlined from "@mui/icons-material/RecordVoiceOverOutlined";
import ScreenShareOutlined from "@mui/icons-material/ScreenShareOutlined";
import SupportAgentOutlined from "@mui/icons-material/SupportAgentOutlined";
import MetaMateOrb from "../live/MetaMateOrb";

/**
 * The customer's landing frame for a demo link: MetaMate and what the call offers on the
 * left, the start/booking form (children) on the right.
 */
export default function GuestShell({ productName, children }: { productName?: string; children: ReactNode }) {
  return (
    <div className="gs-page">
      <div className="gs-aurora" aria-hidden="true" />
      <header className="gs-top">
        <div className="gs-brand">
          <span className="gs-logo">M</span>
          <span>
            Meta<b>Mate</b>
          </span>
        </div>
        <span className="gs-by">
          an innovation by <b>Metayb.</b>
        </span>
      </header>

      <main className="gs-main">
        <section className="gs-hero">
          <div className="gs-orb">
            <MetaMateOrb state="speaking" volume={0.3} />
          </div>
          <span className="gs-chip">
            <i /> Live AI video demo{productName ? ` · ${productName}` : ""}
          </span>
          <h1>
            See {productName ?? "the product"} <span className="mm-grad-text">live, on screen.</span>
          </h1>
          <p>
            MetaMate is your personal guide. Ask anything out loud, watch it open the real product and walk you through it, and
            bring in a specialist from our team whenever you like.
          </p>
          <ul className="gs-perks">
            <li>
              <RecordVoiceOverOutlined /> <span><b>Just talk</b>A natural conversation, no forms</span>
            </li>
            <li>
              <ScreenShareOutlined /> <span><b>See it live</b>The real website, shown as you ask</span>
            </li>
            <li>
              <SupportAgentOutlined /> <span><b>Humans on standby</b>A specialist can join the call</span>
            </li>
          </ul>
        </section>

        <section className="gs-card">{children}</section>
      </main>
    </div>
  );
}
