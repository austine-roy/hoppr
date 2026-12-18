import { test } from "node:test";
import assert from "node:assert/strict";
import { view, change } from "./campus.js";
import { campus, initial, day } from "./data.js";
test("Route alerts, request privacy, and shared availability", () => {
  const d = {
    people: structuredClone(initial.people),
    rides: [],
    requests: [],
    alerts: [],
  };
  function act(user, edit) {
    const next = structuredClone(view(d, user));
    edit(next);
    change(d, user, JSON.parse(JSON.stringify(next)));
  }
  act(0, (n) => {
    n.people[0].routes = [{ from: campus, to: "Kakkanad" }];
  });
  assert.equal(view(d, 1).people[0].routes, undefined);
  act(1, (n) => n.rides.push({ ...initial.rides[0], date: day(1), seats: 1 }));
  assert.equal(view(d, 0).alerts.length, 1);
  assert.equal(view(d, 2).alerts.length, 0);
  const book = (n) =>
    n.requests.push({ ride: 0, from: campus, to: "Kakkanad", count: 1 });
  act(0, book);
  act(1, (n) => (n.requests[0].status = "Confirmed"));
  assert.equal(view(d, 2).rides[0].remaining, 0);
  assert.equal(view(d, 2).requests.length, 0);
  assert.throws(() => act(2, book));
  act(0, (n) => (n.requests[0].status = "Cancelled"));
  assert.equal(view(d, 2).rides[0].remaining, 1);
});
import { tripAction } from "./trips.js";
test("Only the driver can start and finish, and pending riders cannot review", () => {
  const d = structuredClone(initial);
  const run = (user, action, stars) =>
    tripAction(d, user, { ride: 0, action, stars });
  assert.throws(() => run(1, "start"));
  d.requests.push(
    { ride: 0, user: 0, status: "Confirmed", count: 1 },
    { ride: 0, user: 2, status: "Pending", count: 1 },
  );
  assert.throws(() => run(0, "start"));
  assert.throws(() => run(1, "complete"));
  run(1, "start");
  assert.equal(d.requests[1].status, "Expired");
  assert.throws(() => run(0, "rate", 5));
  assert.throws(() => run(0, "complete"));
  run(1, "complete");
  assert.throws(() => run(2, "rate", 5));
  assert.throws(() => run(0, "rate", 6));
  run(0, "rate", 4);
  assert.equal(view(d, 1).people[1].rating, 4);
  assert.throws(() => run(0, "rate", 3));
});
import { positions } from "./positions.js";
test("Location expires after 30s and an old sharing token cannot restart it", () => {
  const location = positions();
  const data = {
    rides: [{ driver: 2, startedAt: 1 }],
    requests: [{ ride: 0, user: 3, status: "Confirmed" }],
  };
  const req = {
    id: 0,
    user: 2,
    data,
    post: true,
    session: "session",
    now: 100,
  };
  const { token } = location.access({ ...req, body: { action: "begin" } });
  const body = {
    action: "update",
    token,
    lat: 10,
    lng: 76,
    accuracy: 10,
    age: 0,
  };
  location.access({ ...req, body });
  const read = { ...req, post: false, user: 3 };
  assert.equal(location.access(read).fix.lat, 10);
  assert.throws(() => location.access({ ...req, body, session: "other" }));
  assert.equal(location.access({ ...read, now: 30100 }).fix, null);
  assert.throws(() => location.access({ ...req, body, now: 30200 }));
});
test("Only participants see proposals and booking uses server-approved terms", () => {
  const d = structuredClone(initial),
    r = d.rides[0];
  const act = (actor, op, topic, value) =>
    tripAction(d, actor, {
      ride: 0,
      action: "negotiate",
      proposal: { user: 0, op, topic, value },
    });
  const book = () => {
    const next = structuredClone(view(d, 0));
    next.requests.push({
      ride: 0,
      from: r.from,
      to: r.to,
      count: 1,
      terms: { price: 1 },
    });
    change(d, 0, next);
  };
  act(0, "propose", "pickup", "North gate");
  assert.equal(view(d, 2).talks.length, 0);
  assert.throws(() => act(0, "accept"));
  assert.throws(() => act(2, "accept"));
  assert.throws(book);
  act(1, "accept");
  act(0, "propose", "dropoff", "Station");
  act(1, "decline");
  act(0, "propose", "other", "Bag");
  act(0, "withdraw");
  assert.throws(() => act(0, "propose", "price", 40));
  act(0, "propose", "price", 25);
  act(1, "accept");
  book();
  assert.deepEqual(d.requests[0].terms, { pickup: "North gate", price: 25 });
  assert.throws(() => act(0, "message", "chat", "Hello"));
});
test("Passenger ratings are driver-only, once per completed booking and independent of driver ratings", () => {
  const d = structuredClone(initial);
  d.requests.push(
    ...[0, 2, 3].map((user) => ({
      user,
      ride: 0,
      status: user === 3 ? "Pending" : "Confirmed",
      count: 1,
    })),
  );
  const rate = (user, passenger, stars) =>
    tripAction(d, user, { action: "ratePassenger", ride: 0, passenger, stars });
  tripAction(d, 1, { ride: 0, action: "start" });
  assert.throws(() => rate(1, 0, 5));
  tripAction(d, 1, { ride: 0, action: "complete" });
  assert.throws(() => rate(0, 2, 4));
  assert.throws(() => rate(1, 3, 4));
  assert.throws(() => rate(1, 0, 6));
  rate(1, 0, 4);
  rate(1, 2, 5);
  assert.throws(() => rate(1, 0, 3));
  assert.equal(view(d, 0).requests[0].passengerStars, undefined);
  assert.equal(view(d, 1).requests[0].passengerStars, 4);
  assert.equal(d.people[2].passengerRating, 5);
  assert.equal(d.people[0].passengerRating, 4);
});
test("A previous passenger's review is readable before booking without their booking details", () => {
  const d = structuredClone(initial);
  d.requests.push({ ride: 0, user: 0, status: "Confirmed", count: 1 });
  const rate = (review) =>
    tripAction(d, 0, { ride: 0, action: "rate", stars: 4, review });
  assert.throws(() => rate("Too early"));
  tripAction(d, 1, { ride: 0, action: "start" });
  tripAction(d, 1, { ride: 0, action: "complete" });
  assert.throws(() => rate("x".repeat(401)));
  rate("  On time  ");
  const visitor = view(d, 2);
  assert.equal(visitor.requests.length, 0);
  assert.equal(visitor.reviews.length, 1);
  const { month, ...review } = visitor.reviews[0];
  assert.ok(month);
  assert.deepEqual(review, { stars: 4, driver: 1, text: "On time" });
  assert.throws(() => rate("Again"));
});
