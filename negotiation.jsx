import React, { useState, useRef, useEffect } from "react";
import {
  MapPin,
  Flag,
  IndianRupee,
  MessageCircleQuestion,
  MessagesSquare,
  ChevronRight,
  ChevronLeft,
  Send,
  CheckCircle2,
} from "lucide-react";
import { topics, describe } from "./bargaining";
import "./negotiation.css";
const icons = {
  pickup: MapPin,
  dropoff: Flag,
  price: IndianRupee,
  other: MessageCircleQuestion,
  chat: MessagesSquare,
};
export function Terms({ terms }) {
  if (!terms || !Object.keys(terms).length) return null;
  return (
    <div className="terms">
      <b>
        <CheckCircle2 size={16} /> Agreed with driver
      </b>
      {Object.entries(terms).map(([k, v]) => (
        <div key={k}>{describe(k, v)}</div>
      ))}
    </div>
  );
}
export function Negotiation({
  ride,
  talk,
  user,
  id,
  people,
  back,
  send,
  closed,
  initial,
}) {
  const driver = ride.driver === id;
  const [topic, select] = useState(driver ? "chat" : initial);
  const [busy, wait] = useState(false);
  const log = useRef(null);
  const price = talk?.terms.price ?? ride.price;
  const pending = talk?.pending;
  const chat = topic === "chat";
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [talk?.messages.length, topic]);
  async function submit(op, value) {
    if (busy) return;
    wait(true);
    try {
      const ok = await send({ user, op, topic, value });
      if (ok) select("chat");
      return ok;
    } finally {
      wait(false);
    }
  }
  if (closed)
    return (
      <>
        <p>This negotiation has closed.</p>
        <button className="border" onClick={back}>
          Ride details
        </button>
      </>
    );
  return (
    <div className="bargain">
      <button
        className="back"
        onClick={topic && !chat ? () => select("") : back}
      >
        <ChevronLeft />
        {topic && !chat ? "Options" : "Ride details"}
      </button>
      <div className="counterparty">
        {driver ? people[user].name : people[ride.driver].name} · {ride.from} →{" "}
        {ride.to}
      </div>
      {!topic ? (
        <>
          <h3>What do you want to negotiate?</h3>
          {Object.entries(topics).map(([k, v]) => {
            const Icon = icons[k];
            return (
              <button
                key={k}
                className="topic"
                disabled={
                  k !== "chat" && (!!pending || (k === "price" && !price))
                }
                onClick={() => select(k)}
              >
                <Icon />
                {v}
                <ChevronRight />
              </button>
            );
          })}
          {pending && (
            <p>
              Respond to the existing proposal in chat before making another.
            </p>
          )}
        </>
      ) : (
        <>
          {chat ? (
            <>
              <div className="talkLog" ref={log} role="log">
                {!talk?.messages.length && (
                  <p>Ask the driver a question before requesting a seat.</p>
                )}
                {talk?.messages.map((m, i) => (
                  <div
                    className={"bubble " + (m.user === id ? "self" : "")}
                    key={i}
                  >
                    <small>
                      {m.user === id ? "You" : people[m.user].name} ·{" "}
                      {new Date(m.at).toLocaleTimeString("en-IN", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </small>
                    {m.text}
                  </div>
                ))}
              </div>
              <Terms terms={talk?.terms} />
              {pending && (
                <div className="decision">
                  <b>{describe(pending.topic, pending.value)}</b>
                  {driver ? (
                    <div className="row">
                      <button disabled={busy} onClick={() => submit("decline")}>
                        Decline proposal
                      </button>
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() => submit("accept")}
                      >
                        Accept proposal
                      </button>
                    </div>
                  ) : (
                    <>
                      <small>Waiting for the driver</small>
                      <button
                        onClick={() => submit("withdraw")}
                        disabled={busy}
                      >
                        Withdraw proposal
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <h3>{topics[topic]}</h3>
              <p>
                {topic === "price"
                  ? "Current contribution is ₹" + price + " per seat."
                  : topic === "other"
                    ? "Explain what you need from the driver."
                    : "Suggest a meeting point or landmark. This does not change the published route."}
              </p>
            </>
          )}
          <form
            key={topic}
            className={chat ? "compose" : ""}
            onSubmit={async (e) => {
              e.preventDefault();
              const field = e.currentTarget.elements.value;
              const value = field.value.trim();
              if (!value) return;
              if (
                await submit(
                  chat ? "message" : "propose",
                  topic === "price" ? Number(value) : value,
                )
              )
                field.value = "";
            }}
          >
            <input
              required
              name="value"
              type={topic === "price" ? "number" : "text"}
              min="0"
              max={price - 1}
              step="1"
              maxLength={chat ? 300 : 160}
              placeholder={
                chat
                  ? "Write a message…"
                  : topic === "price"
                    ? "₹ per seat"
                    : topic === "pickup"
                      ? "e.g. North gate"
                      : topic === "dropoff"
                        ? "e.g. Metro entrance B"
                        : "Describe your request"
              }
              aria-label={chat ? "Negotiation message" : topics[topic]}
            />
            <button
              className="primary"
              disabled={busy}
              aria-label={chat ? "Send message" : "Send proposal"}
            >
              {chat ? <Send /> : "Send proposal"}
            </button>
          </form>
          {chat && !driver && !pending && (
            <button className="full" onClick={() => select("")}>
              Propose a change
            </button>
          )}
          <p className="fine">
            Agreeing on changes does not reserve seats. The driver must still
            approve the booking.
          </p>
          {chat && !driver && !pending && (
            <button className="primary full" onClick={back}>
              Continue to booking
            </button>
          )}
        </>
      )}
    </div>
  );
}
