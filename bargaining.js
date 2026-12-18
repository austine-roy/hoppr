export const topics = {
  pickup: "A different pick-up location",
  dropoff: "A different drop-off location",
  price: "A lower price",
  other: "Something else",
  chat: "I just want to chat",
};
export const labels = {
  pickup: "Pick-up",
  dropoff: "Drop-off",
  price: "Price per seat",
  other: "Special request",
};
export function describe(key, value) {
  return labels[key] + ": " + (key === "price" ? "₹" + value : value);
}
export function termsFor(data, ride, user) {
  return (
    data.talks?.find((t) => t.ride === ride && t.user === user)?.terms || {}
  );
}
export function bargain(data, actor, r, cmd, check) {
  const { user, op, topic, value } = cmd;
  const driver = actor === r.driver;
  check(
    !r.startedAt &&
      Number.isInteger(user) &&
      data.people[user] &&
      user !== r.driver &&
      (driver || user === actor) &&
      (!r.women || data.people[user].women),
    "This conversation is unavailable.",
  );
  check(
    !data.requests.some(
      (q) => q.ride === r.id && q.user === user && q.status !== "Cancelled",
    ),
    "Booking already submitted.",
  );
  const talks = (data.talks ??= []);
  let t = talks.find((t) => t.ride === r.id && t.user === user);
  if (!t) {
    check(!driver, "Passenger must open the conversation.");
    t = { ride: r.id, user, terms: {}, messages: [] };
    talks.push(t);
  }
  let text, notice;
  if (op === "message") {
    check(
      typeof value === "string" && value.trim() && value.length <= 300,
      "Write a message of up to 300 characters.",
    );
    text = value.trim();
    notice = "sent a message";
  } else if (op === "propose") {
    check(
      !driver &&
        !t.pending &&
        typeof topic === "string" &&
        Object.hasOwn(labels, topic),
      "One proposal may be open at a time.",
    );
    if (topic === "price")
      check(
        Number.isInteger(value) &&
          value >= 0 &&
          value < (t.terms.price ?? r.price),
        "Enter a lower contribution per seat.",
      );
    else
      check(
        typeof value === "string" && value.trim() && value.length <= 160,
        "Enter up to 160 characters.",
      );
    t.pending = {
      topic,
      value: typeof value === "string" ? value.trim() : value,
    };
    text = describe(topic, t.pending.value);
    notice = "proposed a change";
  } else {
    check(
      t.pending &&
        (driver ? ["accept", "decline"].includes(op) : op === "withdraw"),
      "This proposal is no longer available.",
    );
    const { topic: key, value: term } = t.pending;
    if (op === "accept") t.terms[key] = term;
    notice =
      { accept: "accepted", decline: "declined", withdraw: "withdrew" }[op] +
      " the proposal";
    text =
      notice[0].toUpperCase() + notice.slice(1) + " · " + describe(key, term);
    delete t.pending;
  }
  t.messages.push({ user: actor, text, at: Date.now() });
  data.alerts.unshift({
    user: driver ? user : r.driver,
    ride: r.id,
    text: data.people[actor].name + " " + notice + " · " + r.to,
  });
}
