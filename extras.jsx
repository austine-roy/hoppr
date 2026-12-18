import React, { useEffect, useRef } from "react";
import { Send, ChevronLeft } from "lucide-react";
export function Chat({ demo, ride, people, id, send, back }) {
  const end = useRef(null),
    draft = useRef(null);
  const messages = ride.messages || [];
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);
  return (
    <>
      <button className="link" onClick={back}>
        <ChevronLeft />
        Trip details
      </button>
      <h3>
        {ride.from} → {ride.to}
      </h3>
      <p>Driver and confirmed passengers{demo && " · Shared demo"}</p>
      <div className="thread">
        {!messages.length && (
          <p>Agree on a meeting point or let everyone know when you arrive.</p>
        )}
        {messages.map((m, i) => (
          <div className={m.user === id ? "bubble self" : "bubble"} key={i}>
            <small>
              {people[m.user].name} ·{" "}
              {new Date(m.at).toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </small>
            {m.text}
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="replies">
        {["On my way", "At the pickup point", "Running 5 min late"].map(
          (reply) => (
            <button
              key={reply}
              onClick={() => {
                draft.current.value = reply;
                draft.current.focus();
              }}
            >
              {reply}
            </button>
          ),
        )}
      </div>
      <form
        className="compose"
        onSubmit={async (e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.message;
          const value = input.value;
          if (!value.trim()) return;
          if ((await send(value.trim())) && input.value === value)
            input.value = "";
          input.focus();
        }}
      >
        <input
          ref={draft}
          name="message"
          aria-label="Message"
          maxLength="300"
          placeholder="Message the group…"
          required
        />
        <button className="primary" aria-label="Send message">
          <Send />
        </button>
      </form>
    </>
  );
}
export function calendar(ride) {
  const stamp = (date) =>
    date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const start = new Date(ride.date + "T" + ride.time + ":00+05:30");
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hoppr//RSET//EN",
    "BEGIN:VEVENT",
    "UID:hoppr-" + ride.id + "@rset.local",
    "DTSTAMP:" + stamp(new Date()),
    "DTSTART:" + stamp(start),
    "SUMMARY:Hoppr departure – " + ride.from + " to " + ride.to,
    "LOCATION:" + ride.from,
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Hoppr departure in 15 minutes",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const el = document.createElement("a");
  el.href = URL.createObjectURL(new Blob([content], { type: "text/calendar" }));
  el.download = "hoppr-" + ride.date + ".ics";
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 10000);
}
