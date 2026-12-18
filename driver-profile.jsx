import React from "react";
import { Star, ChevronLeft, CarFront, ShieldCheck } from "lucide-react";
import "./driver-profile.css";

// Fictional past trips for the regular demo only. Never stored in the campus database.
const samples = [
  [],
  [
    "Reached the main gate five minutes early and called out the car colour in chat.",
    "Smooth ride to the metro. The pickup point was a little hard to find.",
  ],
  [
    "Waited at the library entrance when it started raining.",
    "Clear directions and a comfortable ride to Kakkanad.",
  ],
  [
    "Let us know about the traffic delay before we left class.",
    "Plenty of room for our project bags.",
  ],
  [
    "Shared the pickup point in advance. We left right on time.",
    "Quiet ride after a long lab session. Would travel together again.",
  ],
  [
    "Checked which metro entrance I needed before dropping me off.",
    "Easy to coordinate with, even during the evening rush.",
  ],
];
export function sampleReviews() {
  return samples.flatMap((items, driver) =>
    items.map((text, i) => ({
      driver,
      text,
      stars: i && driver % 2 ? 4 : 5,
      sample: true,
    })),
  );
}
export default function DriverProfile({
  person,
  completed,
  reviews,
  ride,
  back,
  demo,
  local,
}) {
  return (
    <section className="driverProfile">
      <button className="back" onClick={back}>
        <ChevronLeft />
        Ride details
      </button>
      {person}
      <div className="driverFacts">
        <span>
          <ShieldCheck />
          {demo
            ? "Demo profile"
            : local
              ? "Local test profile"
              : "College email verified"}
        </span>
        <span>
          <CarFront />
          {ride.car}
        </span>
      </div>
      <div className="driverStats">
        <div>
          <strong>
            {reviews.length ? (
              <>
                <Star fill="#ffb41e" stroke="#ffb41e" />
                {(
                  reviews.reduce((n, v) => n + v.stars, 0) / reviews.length
                ).toFixed(1)}
              </>
            ) : (
              "New"
            )}
          </strong>
          Driver rating
        </div>
        <div>
          <strong>{completed}</strong>Completed rides
        </div>
        <div>
          <strong>{reviews.length}</strong>Ratings
        </div>
      </div>
      <h3>Passenger reviews</h3>
      {reviews.some((r) => r.sample) && (
        <small>Demo totals include two sample trips.</small>
      )}
      {!reviews.length && (
        <p>
          No ratings yet. Passengers can leave a review after a completed ride.
        </p>
      )}
      {reviews.map((review, i) => (
        <article className="driverReview" key={i}>
          <div>
            <span aria-label={review.stars + " out of 5 stars"}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={16}
                  fill={n <= review.stars ? "currentColor" : "none"}
                />
              ))}
            </span>
            <small>{review.sample ? "Sample review" : review.month}</small>
          </div>
          {review.text ? <p>{review.text}</p> : <small>Rating only</small>}
        </article>
      ))}
      <button className="primary full" onClick={back}>
        Back to ride
      </button>
    </section>
  );
}
