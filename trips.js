// This function runs on the server for campus accounts and locally for the shared demo.
export function tripAction(data, user, { ride, action, stars }) {
  const r = data.rides[ride];
  function requireState(ok, message) {
    if (!ok) throw Object.assign(new Error(message), { status: 422 });
  }
  requireState(
    Number.isInteger(ride) && r && !r.cancelled,
    "This trip is unavailable.",
  );
  const passengers = data.requests.filter(
    (q) => q.ride === ride && q.status === "Confirmed",
  );
  const notify = (user, text) => data.alerts.unshift({ user, ride, text });
  if (action === "rate") {
    const request = passengers.find((q) => q.user === user);
    requireState(
      r.completedAt && request && !request.stars && r.driver !== user,
      "Only confirmed passengers can rate a completed trip once.",
    );
    requireState(
      Number.isInteger(stars) && stars >= 1 && stars <= 5,
      "Choose a rating from one to five.",
    );
    request.stars = stars;
    const driver = data.people[r.driver];
    const scores = data.requests.filter(
      (q) => q.stars && data.rides[q.ride].driver === r.driver,
    );
    driver.rating = Number(
      (scores.reduce((n, q) => n + q.stars, 0) / scores.length).toFixed(1),
    );
    driver.reviewCount = scores.length;
    return;
  }
  requireState(user === r.driver, "Only the driver can update this trip.");
  if (action === "start") {
    requireState(
      !r.startedAt && passengers.length,
      "Confirm a passenger before starting the ride.",
    );
    r.startedAt = Date.now();
    for (const q of data.requests)
      if (q.ride === ride && q.status === "Pending") {
        q.status = "Expired";
        notify(q.user, "Ride to " + r.to + " started before approval");
      }
  } else {
    requireState(
      action === "complete" && r.startedAt && !r.completedAt,
      "Only an active trip can be completed.",
    );
    r.completedAt = Date.now();
  }
  for (const q of passengers)
    notify(
      q.user,
      r.to +
        (r.completedAt
          ? " · Trip complete. Rate your ride."
          : " · Your trip has started"),
    );
}
