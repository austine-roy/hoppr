export function followsRoute(ride, from, to) {
  return (
    (ride.from === from || ride.via === from) &&
    (!to || ride.to === to || ride.via === to) &&
    from !== to
  );
}
export function publish(data, ride) {
  data.rides.push(ride);
  data.people.forEach((p, user) => {
    if (user === ride.driver || (ride.women && !p.women)) return;
    const match = p.routes?.find(({ from, to }) =>
      followsRoute(ride, from, to),
    );
    if (match)
      data.alerts.unshift({
        user,
        ride: ride.id,
        text:
          "New ride · " +
          match.from +
          " → " +
          match.to +
          " · ₹" +
          ride.price +
          " per seat",
        route: match,
      });
  });
}
