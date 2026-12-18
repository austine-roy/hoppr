import React, { useState } from "react";
import { Star, Flag, CheckCircle2, Navigation, ArrowRight } from "lucide-react";
const at = (t) =>
  new Date(t).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  });
export default function TripPanel({ ride, driver, request, passengers, act }) {
  const [rating, setRating] = useState(0);
  const done = ride.completedAt;
  const started = ride.startedAt;
  const mine = request?.status === "Confirmed";
  if (!driver && !mine)
    return (
      <p>
        {request?.status === "Expired"
          ? "Your request expired when this ride started."
          : "This ride is closed for bookings."}
      </p>
    );
  const total = driver
    ? passengers.reduce((sum, q) => sum + q.count, 0)
    : request.count;
  return (
    <div className="tripPanel">
      <div className="row">
        {done ? <CheckCircle2 /> : started ? <Navigation /> : <Flag />}
        <b>
          {done ? "Trip completed" : started ? "On the way" : "Ready to depart"}
        </b>
      </div>
      {started ? (
        <p>
          Started {at(started)}
          {done ? " · Finished " + at(done) : ""}
        </p>
      ) : (
        <p>
          Start once everyone is on board. Pending requests will expire and
          bookings will close.
        </p>
      )}
      <div className="tripSummary">
        <span>
          {total} confirmed {total === 1 ? "seat" : "seats"}
        </span>
        <b>₹{total * ride.price} suggested</b>
      </div>
      {driver && !done && (
        <button
          className="primary full"
          onClick={() => act(started ? "complete" : "start")}
        >
          {started ? "Complete trip" : "Start trip"}
          <ArrowRight />
        </button>
      )}
      {mine && done && (
        <div className="feedback">
          <h3>
            {request.stars ? "Thanks for your feedback" : "How was your ride?"}
          </h3>
          <div className="row">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                aria-label={n + " stars"}
                aria-pressed={(request.stars || rating) === n}
                disabled={!!request.stars}
                onClick={() => setRating(n)}
              >
                <Star
                  fill={n <= (request.stars || rating) ? "#ffb41e" : "none"}
                />
              </button>
            ))}
          </div>
          {!request.stars && (
            <button
              className="primary full"
              disabled={!rating}
              onClick={() => act("rate", rating)}
            >
              Submit rating
            </button>
          )}
        </div>
      )}
    </div>
  );
}
