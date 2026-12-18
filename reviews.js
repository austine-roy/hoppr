// Keep booking identifiers, passenger identities and route details out of the public list.
export function driverReviews(data) {
  return data.requests
    .flatMap((q) => {
      const r = data.rides[q.ride];
      if (
        !q.stars ||
        q.status !== "Confirmed" ||
        !r?.completedAt ||
        r.cancelled ||
        q.user === r.driver
      )
        return [];
      return [
        {
          driver: r.driver,
          stars: q.stars,
          text: q.review ?? "",
          month: new Date(r.completedAt).toLocaleDateString("en-IN", {
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          }),
          completed: r.completedAt,
        },
      ];
    })
    .sort((a, b) => b.completed - a.completed)
    .map(({ completed, ...review }) => review);
}
