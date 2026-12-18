import { places } from "./data.js";
const points = Object.values(places);
const cache = new Map();
let nextCall = 0;

// Only named stops can be routed. Live coordinates never go to the router.
export async function roadRoute(key, base = "https://router.project-osrm.org") {
  const ids = key.split(",");
  if (
    !/^\d{1,2}(,\d{1,2}){1,2}$/.test(key) ||
    ids.some((id) => !points[id]) ||
    new Set(ids).size !== ids.length
  )
    throw Object.assign(Error("Unknown stops."), { status: 400 });
  const hit = cache.get(key);
  if (hit?.expires > Date.now()) return hit.promise;
  const wait = Math.max(0, nextCall - Date.now());
  if (wait > 5000)
    throw Object.assign(Error("Route service busy. Try again shortly."), {
      status: 429,
    });
  nextCall = Date.now() + wait + 1100;
  const promise = (async () => {
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    const coords = ids
      .map((id) => points[id].slice().reverse().join(","))
      .join(";");
    const response = await fetch(
      base +
        "/route/v1/driving/" +
        coords +
        "?overview=full&geometries=geojson",
      {
        headers: { "User-Agent": "Hoppr-RSET/1.0 (campus ride planning)" },
        signal: AbortSignal.timeout(9500),
      },
    );
    if (!response.ok) throw Error();
    const { routes, waypoints } = await response.json();
    const route = routes?.[0];
    if (
      !route ||
      route.geometry?.coordinates?.length < 2 ||
      waypoints?.length !== ids.length
    )
      throw Error();
    const convert = ([lng, lat]) => [lat, lng];
    return {
      points: route.geometry.coordinates.map(convert),
      stops: waypoints.map((p) => convert(p.location)),
      meters: route.distance,
      seconds: route.duration,
    };
  })();
  if (cache.size >= 150) cache.delete(cache.keys().next().value);
  cache.set(key, { promise, expires: Date.now() + 3600000 });
  try {
    return await promise;
  } catch {
    cache.delete(key);
    throw Object.assign(Error("Road route unavailable. Try again."), {
      status: 503,
    });
  }
}
