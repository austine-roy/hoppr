import { randomUUID } from "node:crypto";

// Ephemeral, session-bound sharing. No coordinate history is written to SQLite.
export function positions() {
  const live = new Map();
  function drop(id) {
    clearTimeout(live.get(id)?.timer);
    live.delete(id);
  }
  function forgetSession(session) {
    for (const [id, entry] of live) if (entry.session === session) drop(id);
  }
  function access({ data, id, user, session, post, body, now = Date.now() }) {
    const ride = data.rides[id];
    const driver = ride?.driver === user;
    const allowed =
      driver ||
      data.requests.some(
        (q) => q.ride === id && q.user === user && q.status === "Confirmed",
      );
    const fail = (status, message) => {
      throw Object.assign(Error(message), { status });
    };
    if (!ride || !allowed || (post && !driver))
      fail(
        403,
        "Only the driver and confirmed passengers can track this trip.",
      );
    if (!ride.startedAt || ride.completedAt || ride.cancelled) {
      drop(id);
      fail(409, "Trip is not active.");
    }
    let entry = live.get(id);
    if (entry && entry.expires <= now) {
      drop(id);
      entry = null;
    }
    if (!post) {
      const fix = entry?.fix;
      return { fix: fix ? { ...fix, age: now - fix.at } : null };
    }
    if (body.action === "begin") {
      drop(id);
      entry = { session, token: randomUUID(), fix: null };
      live.set(id, entry);
    } else {
      if (!entry || entry.session !== session || body.token !== entry.token)
        fail(409, "Location sharing has stopped.");
      if (body.action === "stop") {
        drop(id);
        return { stopped: true };
      }
      const { lat, lng, accuracy, age } = body;
      if (
        body.action !== "update" ||
        ![lat, lng, accuracy, age].every(Number.isFinite) ||
        Math.abs(lat) > 90 ||
        Math.abs(lng) > 180 ||
        accuracy < 0 ||
        age < 0 ||
        age >= 20000
      )
        fail(400, "Invalid or outdated position.");
      entry.fix = { lat, lng, accuracy, at: now - age };
    }
    clearTimeout(entry.timer);
    entry.expires = (entry.fix?.at ?? now) + 30000;
    entry.timer = setTimeout(() => drop(id), entry.expires - now);
    entry.timer.unref();
    return { token: entry.token };
  }
  return { access, drop, forgetSession };
}
