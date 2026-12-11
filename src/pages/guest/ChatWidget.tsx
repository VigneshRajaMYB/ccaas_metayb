import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { CircularProgress, IconButton, Tooltip } from "@mui/material";
import CloseRounded from "@mui/icons-material/CloseRounded";
import SendRounded from "@mui/icons-material/SendRounded";
import VideoCallOutlined from "@mui/icons-material/VideoCallOutlined";
import EventOutlined from "@mui/icons-material/EventOutlined";

import DemoBookingFlow from "../../components/demo/DemoBookingFlow";
import type { DemoStep } from "../../components/demo/DemoBookingFlow";
import {
  useAskDemoMutation,
  useGetDemoQuery,
} from "../../store/api/demoApi";
import type { Citation } from "../../store/api/demoApi";
import { getApiErrorMessage } from "../../utils/apiError";
import "./ChatWidget.css";

interface ChatMessage {
  id: number;
  role: "assistant" | "user";
  text: string;
  citations?: Citation[];
  isError?: boolean;
}

const citationLabel = ({ url, title }: Citation) => {
  if (title) return title;
  try {
    const { pathname, hostname } = new URL(url);
    return pathname === "/" ? hostname.replace(/^www\./, "") : pathname;
  } catch {
    return url;
  }
};

/**
 * Chat panel shown inside the iframe that /widget.js adds to a customer's website.
 */
// Messages to the host page script (public/widget.js).
const postToHost = (type: string) =>
  window.parent?.postMessage({ type }, "*");

export default function ChatWidget() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("id") ?? "";

  // Book a demo sheet: ?demo=1 or ?demo=later opens it (e.g. returning from a call).
  const demoParam = searchParams.get("demo");
  const [demoStep, setDemoStep] = useState<DemoStep | null>(
    demoParam === "later" ? "later" : demoParam ? "choose" : null
  );

  // The host page's own "Book a demo" button (MetaMateWidget.openDemo()).
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return;
      if (event.data?.type === "metamate:book-demo") setDemoStep("choose");
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const { data: demo, isLoading, error } = useGetDemoQuery(token, {
    skip: !token,
  });
  const [askDemo, { isLoading: isAnswering }] = useAskDemoMutation();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isAnswering]);

  const addMessage = (message: Omit<ChatMessage, "id">) =>
    setMessages((prev) => [
      ...prev,
      { ...message, id: nextId.current++ },
    ]);

  const closeWidget = () => postToHost("metamate:close");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const question = input.trim();
    if (!question || isAnswering) return;

    setInput("");
    addMessage({ role: "user", text: question });

    try {
      const result = await askDemo({ token, question }).unwrap();
      addMessage({
        role: "assistant",
        text: result.answer || "Sorry, I couldn't find an answer to that.",
        citations: result.citations,
      });
    } catch (err) {
      addMessage({
        role: "assistant",
        text: getApiErrorMessage(err),
        isError: true,
      });
    }
  };

  const unavailable = !token || (!isLoading && (error || !demo));
  const canChat = Boolean(demo?.ready) && !unavailable;

  // Instant demo: the live call opens in its own tab at /video-meet (opened right in the
  // click, so popup blockers allow it); the chat stays here.
  const openInstantDemo = () => {
    window.open(`${window.location.origin}/video-meet?demo=${encodeURIComponent(token)}`, "_blank", "noopener");
    setDemoStep(null);
    addMessage({
      role: "assistant",
      text: "Your live demo opened in a new tab. MetaMate is waiting for you there!",
    });
  };

  return (
    <div className="mmw">
      <header className="mmw-header">
        <div className="mmw-avatar">M</div>

        <div className="mmw-title">
          <strong>{demo?.name ?? "MetaMate"}</strong>
          <small>
            <i className={canChat ? "mmw-online" : ""} />
            AI assistant
          </small>
        </div>

        {demo?.ready && (
          <>
            <Tooltip describeChild title="Start a live video demo with MetaMate now (opens a new tab)">
              <button type="button" className="mmw-demo" onClick={openInstantDemo}>
                <VideoCallOutlined fontSize="small" />
                Instant demo
              </button>
            </Tooltip>
            <Tooltip title="Schedule a demo for later">
              <IconButton
                size="small"
                aria-label="Schedule a demo for later"
                aria-expanded={demoStep !== null}
                onClick={() => setDemoStep("later")}
                sx={{ color: "#36c3e6" }}
              >
                <EventOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          </>
        )}

        <IconButton
          size="small"
          aria-label="Close chat"
          onClick={closeWidget}
          sx={{ color: "#91a8b1" }}
        >
          <CloseRounded fontSize="small" />
        </IconButton>
      </header>

      <div className="mmw-messages" ref={listRef}>
        {isLoading ? (
          <div className="mmw-center">
            <CircularProgress size={22} />
          </div>
        ) : unavailable ? (
          <div className="mmw-center">
            <p>This chat isn't available. Please check the website's embed code.</p>
          </div>
        ) : (
          <>
            <div className="mmw-msg mmw-assistant">
              <div className="mmw-bubble">
                {demo?.ready
                  ? `Hi! I'm MetaMate. Ask me anything about ${demo.name}.`
                  : `Hi! I'm still learning about ${demo?.name}. Please check back soon.`}
              </div>
            </div>

            {messages.map((message) => (
              <div
                key={message.id}
                className={`mmw-msg mmw-${message.role}`}
              >
                <div
                  className={`mmw-bubble ${message.isError ? "mmw-error" : ""}`}
                >
                  {message.role === "assistant" && !message.isError ? (
                    <Markdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        a: ({ href, children }) => (
                          <a href={href} target="_blank" rel="noreferrer noopener">
                            {children}
                          </a>
                        ),
                      }}
                    >
                      {message.text}
                    </Markdown>
                  ) : (
                    message.text
                  )}

                  {message.citations && message.citations.length > 0 && (
                    <div className="mmw-sources">
                      <span>Learn more</span>
                      <div>
                        {message.citations.map((citation) => (
                          <a
                            key={citation.url}
                            href={citation.url}
                            title={citation.url}
                            target="_blank"
                            rel="noreferrer noopener"
                          >
                            {citationLabel(citation)}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isAnswering && (
              <div className="mmw-msg mmw-assistant">
                <div className="mmw-bubble mmw-typing" aria-label="Typing">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <form className="mmw-input" onSubmit={handleSubmit}>
        <input
          value={input}
          maxLength={1000}
          disabled={!canChat}
          placeholder={canChat ? "Type your question…" : "Chat unavailable"}
          aria-label="Your question"
          onChange={(event) => setInput(event.target.value)}
        />

        <IconButton
          type="submit"
          aria-label="Send"
          disabled={!canChat || !input.trim() || isAnswering}
          sx={{
            bgcolor: "#36c3e6",
            color: "#0b1d24",
            "&:hover": { bgcolor: "#57cdea" },
            "&.Mui-disabled": { bgcolor: "#224b5a", color: "#91a8b1" },
          }}
        >
          <SendRounded fontSize="small" />
        </IconButton>
      </form>

      <div className="mmw-footer">Powered by MetaMate · Metayb</div>

      {demoStep !== null && demo && (
        <div className="mmw-sheet" role="dialog" aria-label="Book a demo">
          <div className="mmw-sheet-card">
            <IconButton
              size="small"
              aria-label="Back to chat"
              className="mmw-sheet-close"
              onClick={() => setDemoStep(null)}
              sx={{ color: "#91a8b1" }}
            >
              <CloseRounded fontSize="small" />
            </IconButton>
            <DemoBookingFlow
              key={demoStep}
              compact
              token={token}
              initialStep={demoStep}
              onCallReady={() => {}}
              onDemoNow={openInstantDemo}
            />
          </div>
        </div>
      )}
    </div>
  );
}
