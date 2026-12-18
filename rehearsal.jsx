import React, { useEffect, useState, useRef } from "react";
import {
  RotateCcw,
  X,
  Check,
  ArrowRight,
  UserRound,
  CarFront,
} from "lucide-react";
import Brand from "./brand";
import "./rehearsal.css";
const roles = ["Passenger", "Driver"];
const steps = [
  [
    "Request a seat",
    0,
    "Negotiate with the driver or request a seat directly.",
  ],
  ["Review request", 1, "Approve the passenger’s request in My rides."],
  ["Meet at pickup", 1, "Try trip chat, then start the ride."],
  ["On the way", 1, "Open the route preview or complete the trip."],
  ["Rate the driver", 0, "Passengers and drivers can now rate each other."],
  ["Trip complete", 0, "Both sides have updated. Restart to run another trip."],
  [
    "Ride closed",
    0,
    "This booking was cancelled or declined. Restart to try again.",
  ],
  ["Review proposal", 1, "Open the driver’s ride to chat, accept or decline."],
];
export function Rehearsal() {
  const [room, setRoom] = useState(() => {
    const previous = sessionStorage.pairedDemo;
    if (
      previous &&
      performance.getEntriesByType("navigation")[0]?.type === "reload"
    )
      return previous;
    return crypto.randomUUID();
  });
  const [ready, setReady] = useState([false, false]);

  const [role, setRole] = useState(0);
  const [stage, setStage] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const frames = useRef([]);
  useEffect(() => {
    sessionStorage.pairedDemo = room;
    function receive(e) {
      if (
        e.origin !== location.origin ||
        e.data?.room !== room ||
        !frames.current.some((f) => f?.contentWindow === e.source)
      )
        return;
      if (e.data.ready)
        setReady((prev) =>
          prev.map(
            (v, i) => v || frames.current[i]?.contentWindow === e.source,
          ),
        );
      if (e.data.exit) location.assign("/");
      if (Number.isInteger(e.data.stage) && steps[e.data.stage])
        setStage(e.data.stage);
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [room]);
  function jump(i) {
    setRole(i);
    frames.current[i]?.contentWindow.postMessage(
      { room, open: true },
      location.origin,
    );
  }
  const progress = stage === 7 ? 0 : stage;
  const [label, who, hint] = steps[stage];
  return (
    <div className="rehearsal">
      <div className="labHeader">
        <div className="logo">
          <Brand />
        </div>
        <span>Two-person demo</span>
        {confirm ? (
          <>
            <button className="border" onClick={() => setConfirm(false)}>
              Keep trip
            </button>
            <button
              className="primary"
              onClick={() => {
                setReady([false, false]);
                setStage(0);
                setRole(0);
                setRoom(crypto.randomUUID());
                setConfirm(false);
              }}
            >
              Restart demo
            </button>
          </>
        ) : (
          <button className="border" onClick={() => setConfirm(true)}>
            <RotateCcw />
            Restart
          </button>
        )}
        <button aria-label="Exit demo" onClick={() => location.assign("/")}>
          <X />
        </button>
      </div>
      <div className="labGuide" aria-live="polite">
        <div className="labProgress">
          {[0, 1, 2, 3, 4].map((n) => (
            <span
              key={n}
              className={
                stage === 6
                  ? ""
                  : progress > n
                    ? "passed"
                    : progress === n
                      ? "current"
                      : ""
              }
            >
              {stage !== 6 && progress > n ? <Check size={14} /> : n + 1}
            </span>
          ))}
        </div>
        <div>
          <strong>{label}</strong>
          <p>{hint}</p>
        </div>
        {progress < 5 && (
          <button
            className="primary"
            disabled={!ready[who]}
            onClick={() => jump(who)}
          >
            Open {roles[who].toLowerCase()} ride <ArrowRight />
          </button>
        )}
      </div>
      <div className="labTabs">
        {roles.map((name, i) => (
          <button
            key={name}
            aria-pressed={role === i}
            onClick={() => setRole(i)}
          >
            {name}
            {who === i && progress < 5 && " •"}
          </button>
        ))}
      </div>
      <div className="labViews">
        {roles.map((name, i) => (
          <div
            className={"labView " + (i === role ? "selected" : "")}
            key={room + i}
          >
            <div className="labRole">
              {i === 0 ? <UserRound /> : <CarFront />}
              <b>{name}</b>
              <span>{i === 0 ? "Aditya Nair" : "Arjun Menon"}</span>
              <button disabled={!ready[i]} onClick={() => jump(i)}>
                Open ride <ArrowRight />
              </button>
            </div>
            <iframe
              ref={(el) => (frames.current[i] = el)}
              title={name}
              src={"/?sandbox=" + room + "&role=" + i}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
