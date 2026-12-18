import React from "react";
import {
  MapPin,
  Navigation,
  ChevronRight,
  Armchair,
  CarFront,
  CalendarDays,
} from "lucide-react";
import { places } from "./data";
export function Pickup({ ride, stop }) {
  const mid = stop === ride.via;
  return (
    <div className="pickup">
      <div className="row">
        <MapPin size={20} />
        <div>
          <small>Pickup area</small>
          <b>{stop}</b>
        </div>
        <a
          href={
            "https://www.google.com/maps/dir/?api=1&destination=" +
            places[stop].join(",")
          }
          target="_blank"
          rel="noreferrer"
        >
          <Navigation size={15} />
          Directions
        </a>
      </div>
      <p>
        {mid
          ? "Confirm the exact pickup point and time with the driver in trip chat."
          : ride.note}
      </p>
    </div>
  );
}
export function Comparison({
  rides,
  people,
  qty,
  left,
  time,
  dateLabel,
  open,
}) {
  const min = Math.min(...rides.map((r) => r.price));
  return (
    <>
      <p>
        Suggested contributions for {qty} {qty === 1 ? "seat" : "seats"}. Select
        a ride to see pickup details.
      </p>
      <div className="matrix">
        {rides.map((r) => (
          <div className="option" key={r.id}>
            <div className="row">
              <b>{people[r.driver].name}</b>
            </div>
            <div>
              <small>Total contribution</small>
              <strong>₹{r.price * qty}</strong>
              {r.price === min && rides.some((o) => o.price > min) && (
                <span>Lowest</span>
              )}
            </div>
            <div>
              <small>Departure</small>
              {time(r.time)} · {dateLabel(r.date)}
            </div>
            <div>
              <small>From</small>
              {r.from}
            </div>
            <div>
              <small>To</small>
              {r.to}
            </div>
            <div>
              <small>Via</small>
              {r.via || "Direct"}
            </div>
            <div>
              <small>Vehicle</small>
              {r.car}
            </div>
            <div>
              <small>Availability</small>
              {left(r)} {left(r) === 1 ? "seat" : "seats"} left
              {r.women ? " · Women only" : ""}
            </div>
            <button className="primary" onClick={() => open(r)}>
              Details <ChevronRight />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
export function Timeline({
  ride,
  time,
  dateLabel,
  qty,
  left,
  driver,
  action,
  detail,
  save,
  choice,
}) {
  const [at, period] = time(ride.time).split(" ");
  return (
    <>
      <div className="schedule">
        <div className="departure">
          <b>
            {at} <span>{period}</span>
          </b>
          <small>
            <CalendarDays size={14} />
            {dateLabel(ride.date)}
          </small>
        </div>
        <div className="stops">
          <div>{ride.from}</div>
          {ride.via && <small>via {ride.via}</small>}
          <div>{ride.to}</div>
        </div>
        <div className="fare">
          <b key={qty}>₹{ride.price * qty}</b>
          <small>{qty > 1 ? qty + " seats" : "per seat"}</small>
        </div>
      </div>
      <div className="amenities">
        <span>
          <CarFront size={17} />
          {ride.car}
        </span>
        {!ride.startedAt && !ride.cancelled && (
          <span className={left === 1 ? "last" : ""}>
            <Armchair size={16} />
            {left === 0
              ? "Full"
              : left === 1
                ? "1 seat left"
                : left + " seats left"}
          </span>
        )}
        {ride.women && <span className="tag">Women only</span>}
      </div>
      <div className="host">
        {driver}
        {save}
        {choice}
        {action}
      </div>
    </>
  );
}
