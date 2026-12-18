import { Terms } from "./negotiation";
import React, { useState } from "react";
import { Star, Flag, CheckCircle2, Navigation, ArrowRight } from "lucide-react";
const at = (t) =>
  new Date(t).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
  });
export default function TripPanel({
  ride,
  driver,
  request,
  passengers,
  people,
  act,
}) {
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
        <b>
          ₹
          {(driver ? passengers : [request]).reduce(
            (sum, q) => sum + q.count * (q.terms?.price ?? ride.price),
            0,
          )}{" "}
          suggested
        </b>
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
      {driver &&
        !!started &&
        passengers.map((q) => (
          <section key={q.user}>
            {!done && Object.keys(q.terms ?? {}).length > 0 && (
              <b>{people[q.user].name}</b>
            )}
            <Terms terms={q.terms} />
            {done && (
              <Feedback
                title={people[q.user].name}
                passenger
                stars={q.passengerStars}
                submit={(stars) =>
                  act("ratePassenger", stars, undefined, q.user)
                }
              />
            )}
          </section>
        ))}
      {mine && !!done && (
        <Feedback
          title="How was your ride?"
          stars={request.stars}
          submit={(stars, review) =>
            act("rate", stars, undefined, undefined, review)
          }
        />
      )}
    </div>
  );
}
function Feedback({ title, stars, submit, passenger }) {
  const [review, setReview] = useState("");
  const [rating, setRating] = useState(0);
  return (
    <div className="feedback">
      <h3>
        {passenger
          ? stars
            ? title + " · Rated"
            : "Rate passenger · " + title
          : stars
            ? "Thanks for your feedback"
            : title}
      </h3>
      <div className="row">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            aria-label={n + " stars"}
            aria-pressed={(stars || rating) === n}
            disabled={!!stars}
            onClick={() => setRating(n)}
          >
            <Star fill={n <= (stars || rating) ? "#ffb41e" : "none"} />
          </button>
        ))}
      </div>
      {!stars && !passenger && (
        <label className="reviewField">
          Review (optional)
          <textarea
            rows={3}
            maxLength={400}
            placeholder="How was the pickup, driving and communication?"
            value={review}
            onChange={(e) => setReview(e.target.value)}
          />
          Visible on the driver’s profile without your name. Leave out personal
          details. {review.length}/400
        </label>
      )}
      {!stars && (
        <button
          className="primary full"
          disabled={!rating}
          onClick={() => submit(rating, review)}
        >
          Submit rating
        </button>
      )}
    </div>
  );
}
