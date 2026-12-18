import { useEffect, useState } from "react";
import { useIsPresent } from "motion/react";

async function tracking(id, body) {
  const res = await fetch(
    "/api/tracking/" + id,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          keepalive: body.action === "stop",
          signal: AbortSignal.timeout(6500),
        }
      : { cache: "no-store", signal: AbortSignal.timeout(5000) },
  );
  if (!res.ok) throw Error("Sharing unavailable");
  return res.json();
}

export function useTracking(id, enabled, driver) {
  const present = useIsPresent();
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");
  const [fix, setFix] = useState(null);
  const [now, tick] = useState(Date.now);
  const active = enabled && present;
  useEffect(() => {
    if (!active || (driver && !sharing)) {
      setFix(null);
      return;
    }
    let closed = false,
      timeout,
      watch,
      token,
      recovery,
      failures = 0,
      deferred,
      queued,
      inFlight = false,
      last = 0;
    const stop = () => {
      if (closed) return;
      closed = true;
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      clearTimeout(timeout);
      clearTimeout(deferred);
      clearTimeout(recovery);
      if (token) tracking(id, { action: "stop", token }).catch(() => {});
    };
    const fail = (message) => {
      if (closed) return;
      setSharing(false);
      setError(message);
      setFix(null);
      stop();
    };
    const hidden = () => {
      if (document.hidden && driver)
        fail("Sharing stopped while Hoppr was in the background.");
    };
    const onHide = () => {
      if (driver) fail("Location sharing stopped.");
    };
    const receive = async () => {
      try {
        const result = await tracking(id);
        if (closed) return;
        setError("");
        setFix(
          result.fix
            ? { ...result.fix, received: Date.now() - result.fix.age }
            : null,
        );
      } catch {
        if (!closed) setError("Connection interrupted. Retrying…");
      }
      if (!closed) timeout = setTimeout(receive, 2500);
    };
    const onError = (e) => {
      if (closed) return;
      if (e.code === 1)
        return fail(
          "Location permission denied. Allow location in browser settings to share.",
        );
      if (++failures > 2)
        return fail("GPS unavailable. Check location services and try again.");
      setError("GPS signal lost. Retrying…");
      clearTimeout(recovery);
      recovery = setTimeout(
        () =>
          navigator.geolocation.getCurrentPosition(publish, onError, options),
        1500,
      );
    };
    const publish = async (position) => {
      if (closed) return;
      clearTimeout(deferred);
      clearTimeout(recovery);
      failures = 0;
      setError("");
      if (inFlight) {
        queued = position;
        return;
      }
      const wait = last + 1800 - Date.now();
      if (wait > 0) {
        deferred = setTimeout(() => publish(position), wait);
        return;
      }
      inFlight = true;
      last = Date.now();
      const { latitude: lat, longitude: lng, accuracy } = position.coords;
      try {
        if (!token) {
          token = (await tracking(id, { action: "begin" })).token;
          if (closed) {
            await tracking(id, { action: "stop", token });
            return;
          }
        }
        const age = Math.max(0, Date.now() - position.timestamp);
        await tracking(id, {
          action: "update",
          token,
          lat,
          lng,
          accuracy,
          age,
        });
        if (!closed)
          setFix({ lat, lng, accuracy, received: position.timestamp });
      } catch {
        fail(
          "Location sharing interrupted. Check your connection and restart sharing.",
        );
      } finally {
        inFlight = false;
        if (queued) {
          const next = queued;
          queued = null;
          publish(next);
        }
      }
    };
    const options = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };
    function refresh() {
      if (Date.now() - last > 7500 && !inFlight)
        navigator.geolocation.getCurrentPosition(publish, onError, options);
      timeout = setTimeout(refresh, 9000);
    }
    if (driver) {
      if (!navigator.geolocation || !window.isSecureContext) {
        fail("Location requires HTTPS or localhost and browser GPS support.");
        return;
      }
      watch = navigator.geolocation.watchPosition(publish, onError, options);
      timeout = setTimeout(refresh, 9000);
    } else receive();
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", onHide);
    const clock = setInterval(() => tick(Date.now()), 1000);
    return () => {
      stop();
      clearInterval(clock);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", onHide);
    };
  }, [active, driver, sharing, id]);
  const age = fix ? Math.max(0, Math.floor((now - fix.received) / 1000)) : null;
  return {
    sharing,
    error,
    age,
    fix: active && age !== null && age < 30 ? fix : null,
    toggle() {
      setError("");
      setSharing((v) => !v);
    },
  };
}
