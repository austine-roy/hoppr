import { driverReviews } from "./reviews.js";
import { termsFor } from "./bargaining.js";
import { publish } from "./routes.js";
import { places, day } from "./data.js";
const valid = (condition) => {
  if (!condition) throw new Error("Invalid ride update");
};
const str = (v, n) => typeof v === "string" && v.trim().length && v.length <= n;
const place = (v) => typeof v === "string" && Object.hasOwn(places, v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const member = (d, r, i) =>
  r.driver === i ||
  d.requests.some(
    (q) => q.ride === r.id && q.user === i && q.status === "Confirmed",
  );
function available(d, r) {
  return (
    r.seats -
    d.requests
      .filter((q) => q.ride === r.id && q.status === "Confirmed")
      .reduce((n, q) => n + q.count, 0)
  );
}
export function view(d, i) {
  return {
    reviews: driverReviews(d),
    talks: (d.talks ?? []).filter(
      (t) => t.user === i || d.rides[t.ride].driver === i,
    ),
    people: d.people.map(({ saved, recent, routes, ...p }, j) =>
      i === j ? { ...p, saved, recent, routes } : p,
    ),
    rides: d.rides.map(({ messages, ...r }) => ({
      ...r,
      remaining: available(d, r),
      ...(member(d, r, i) ? { messages } : {}),
    })),
    requests: d.requests
      .filter((q) => q.user === i || d.rides[q.ride].driver === i)
      .map(({ stars, passengerStars, review, ...q }) =>
        q.user === i ? { ...q, stars, review } : { ...q, passengerStars },
      ),
    alerts: d.alerts.filter((a) => a.user === i),
  };
}
// Rebuild the authorized change from the current record. Never store a submitted client snapshot.
export function change(d, i, next) {
  const before = view(d, i),
    p = d.people[i],
    name = p.name;
  const alert = (user, r, text) => d.alerts.unshift({ user, ride: r.id, text });
  for (const key of ["saved", "recent"]) {
    const values = next.people[i][key];
    if (!same(values, p[key])) {
      valid(
        Array.isArray(values) &&
          values.length <= (key === "saved" ? d.rides.length : 4) &&
          values.every((v) =>
            key === "saved" ? Number.isInteger(v) && d.rides[v] : place(v),
          ),
      );
      p[key] = values;
      return;
    }
  }
  const routes = next.people[i].routes;
  if (!same(routes, p.routes)) {
    valid(
      Array.isArray(routes) &&
        routes.length <= 12 &&
        routes.every(({ from, to }) => place(from) && place(to) && from !== to),
    );
    p.routes = routes.map(({ from, to }) => ({ from, to }));
    return;
  }
  if (next.rides.length === d.rides.length + 1) {
    const { from, to, via, date, time, car, price, seats, women, note } =
      next.rides.at(-1);
    valid(
      place(from) &&
        place(to) &&
        (via === "" || place(via)) &&
        new Set([from, to, via]).size === 3 &&
        /^\d{4}-\d\d-\d\d$/.test(date) &&
        date >= day() &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
        str(car, 35) &&
        str(note, 120) &&
        Number.isInteger(price) &&
        price >= 0 &&
        price <= 999 &&
        Number.isInteger(seats) &&
        seats >= 1 &&
        seats <= 6 &&
        (!women || p.women),
    );
    publish(d, {
      id: d.rides.length,
      driver: i,
      from,
      to,
      via,
      date,
      time,
      car,
      price,
      seats,
      women: !!women,
      note,
    });
    return;
  }
  for (const r of d.rides) {
    const v = next.rides[r.id];
    if (same(before.rides[r.id], v)) continue;
    valid(!r.cancelled && !r.completedAt);
    if (v.cancelled) {
      valid(r.driver === i && !r.startedAt);
      r.cancelled = true;
      for (const q of d.requests)
        if (q.ride === r.id && ["Confirmed", "Pending"].includes(q.status))
          alert(q.user, r, r.to + " ride cancelled");
      return;
    }
    const text = v.messages?.at(-1)?.text;
    valid(
      member(d, r, i) &&
        str(text, 300) &&
        v.messages.length === (r.messages?.length || 0) + 1,
    );
    (r.messages ??= []).push({ user: i, text, at: Date.now() });
    d.people.forEach((_, j) => {
      if (j !== i && member(d, r, j))
        alert(j, r, name + " sent a message · " + r.to);
    });
    return;
  }
  if (next.requests.length === before.requests.length + 1) {
    const { ride, from, to, count } = next.requests.at(-1),
      r = d.rides[ride];
    valid(
      Number.isInteger(ride) &&
        r &&
        !r.cancelled &&
        !r.startedAt &&
        r.driver !== i &&
        (!r.women || p.women) &&
        Number.isInteger(count) &&
        count > 0 &&
        available(d, r) >= count &&
        place(from) &&
        place(to) &&
        from !== to &&
        [r.from, r.via].includes(from) &&
        [r.to, r.via].includes(to) &&
        !d.requests.some(
          (q) => q.ride === ride && q.user === i && q.status !== "Cancelled",
        ),
    );
    valid(!d.talks?.some((t) => t.user === i && t.ride === ride && t.pending));
    d.requests.push({
      ride,
      from,
      to,
      count,
      user: i,
      terms: { ...termsFor(d, ride, i) },
      status: "Pending",
    });
    alert(r.driver, r, name + " requested " + count + " seat(s) to " + to);
    return;
  }
  for (const [j, q] of before.requests.entries()) {
    const status = next.requests[j].status;
    if (status === q.status) continue;
    const r = d.rides[q.ride];
    valid(
      !r.cancelled &&
        !r.startedAt &&
        (q.user === i
          ? status === "Cancelled" &&
            ["Pending", "Confirmed"].includes(q.status)
          : r.driver === i &&
            q.status === "Pending" &&
            (status === "Declined" ||
              (status === "Confirmed" && available(d, r) >= q.count))),
    );
    d.requests.filter(
      (item) => item.user === i || d.rides[item.ride].driver === i,
    )[j].status = status;
    alert(
      i === q.user ? r.driver : q.user,
      r,
      name + " · " + r.to + " · " + status,
    );
    return;
  }
  for (const a of before.alerts) a.read = true;
}
