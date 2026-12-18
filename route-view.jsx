import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import L from "leaflet";
import {
  Scan,
  LocateFixed,
  Play,
  Square,
  ChevronLeft,
  Radio,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { places } from "./data";
import { useTracking } from "./use-tracking";
import "./route-view.css";

function marker(point, style, html) {
  return L.marker(point, {
    interactive: false,
    icon: L.divIcon({
      className: "waypoint " + style,
      html,
      iconSize: [26, 26],
    }),
  });
}
function car(point) {
  return marker(
    point,
    "driverDot",
    '<svg viewBox="0 0 24 24" width="21" height="21" fill="white"><path d="M5 5q.5-2 2.5-2h9Q18.5 3 19 5l2 6v8a2 2 0 0 1-4 0H7a2 2 0 0 1-4 0v-8zM6 10h12l-1.5-5h-9z" fill-rule="evenodd"/><circle cx="7" cy="14" r="1.6" fill="#14233b"/><circle cx="17" cy="14" r="1.6" fill="#14233b"/></svg>',
  ).setZIndexOffset(1000);
}
// Interpolate by travelled distance instead of vertex index so bends don't slow down the preview.
function replayPath(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(
      lengths[i - 1] + L.latLng(points[i]).distanceTo(points[i - 1]),
    );
  let i = 1;
  return (t) => {
    const dist = t * lengths.at(-1);
    while (i < points.length - 1 && lengths[i] < dist) i++;
    return between(
      points[i - 1],
      points[i],
      (dist - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1),
    );
  };
}
const between = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
function RouteMap({ route, stops, fix, preview, endPreview }) {
  const host = useRef(null),
    map = useRef(null),
    vehicle = useRef(null),
    follow = useRef(false),
    frame = useRef(null);
  const reduced = useReducedMotion();
  const [following, setFollowing] = useState(false);
  const key = stops.join("|");
  const hasFix = !!fix;
  function setFollow(v) {
    follow.current = v;
    setFollowing(v);
  }
  function fit() {
    const m = map.current;
    const box = L.latLngBounds(route?.points || stops.map((s) => places[s]));
    if (vehicle.current && fix) box.extend(vehicle.current.getLatLng());
    m.fitBounds(box, { padding: [39, 44], animate: false, maxZoom: 16 });
  }
  useEffect(() => {
    const m = (map.current = L.map(host.current, {
      scrollWheelZoom: false,
      zoomAnimation: false,
      zoomControl: false,
      attributionControl: false,
    }));
    L.control.attribution({ prefix: false }).addTo(m);
    L.control.zoom({ position: "bottomleft" }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://project-osrm.org/">OSRM</a>',
    }).addTo(m);
    m.on("dragstart", () => setFollow(false));
    const resize = new ResizeObserver(() => m.invalidateSize({ pan: false }));
    resize.observe(host.current);
    return () => {
      resize.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const m = map.current;
    const group = L.layerGroup().addTo(m);
    if (route) {
      const opts = {
        weight: 5,
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
        opacity: 1,
      };
      L.polyline(route.points, {
        ...opts,
        weight: 9,
        color: "#fff",
        opacity: 0.88,
      }).addTo(group);
      const line = L.polyline(route.points, {
        ...opts,
        color: "#ec4c21",
      }).addTo(group);
      const path = line.getElement();
      if (path && !reduced) {
        const len = path.getTotalLength();
        path.animate(
          [
            { strokeDasharray: len + " " + len, strokeDashoffset: len },
            { strokeDasharray: len + " " + len, strokeDashoffset: 0 },
          ],
          { duration: 1150, easing: "cubic-bezier(.25,.6,.3,1)" },
        );
      }
    }
    const points = route?.stops || stops.map((s) => places[s]);
    points.forEach((point, i) =>
      marker(
        point,
        i === 0 ? "first" : i === points.length - 1 ? "lastStop" : "middle",
        String.fromCharCode(65 + i),
      ).addTo(group),
    );
    if (!follow.current) fit();
    return () => group.remove();
  }, [route, key, reduced]);
  useEffect(() => {
    if (!hasFix && !preview) return;
    const m = map.current;
    const pin = (vehicle.current = car(
      hasFix ? [fix.lat, fix.lng] : route.points[0],
    ).addTo(m));
    if (hasFix) setFollow(true);
    let request;
    if (preview) {
      const start = performance.now(),
        at = replayPath(route.points);
      const step = (now) => {
        const t = Math.min(1, Math.max(0, (now - start) / 16000));
        pin.setLatLng(at(t));
        if (t < 1) request = requestAnimationFrame(step);
        else endPreview();
      };
      request = requestAnimationFrame(step);
    }
    return () => {
      cancelAnimationFrame(request);
      pin.remove();
      vehicle.current = null;
      setFollow(false);
    };
  }, [hasFix, preview, route]);
  useEffect(() => {
    const pin = vehicle.current;
    if (!fix || !pin) return;
    const m = map.current;
    const target = [fix.lat, fix.lng];
    const pos = pin.getLatLng();
    const ring = L.circle(target, {
      radius: fix.accuracy,
      stroke: false,
      color: "#418dff",
      fillOpacity: 0.15,
      interactive: false,
    }).addTo(m);
    if (follow.current && !m.getBounds().pad(-0.18).contains(target))
      m.panTo(target, { animate: !reduced, duration: 0.55 });
    if (reduced || pos.distanceTo(target) > 500) pin.setLatLng(target);
    else {
      const start = performance.now();
      function move(now) {
        const t = Math.min(1, (now - start) / 1250);
        pin.setLatLng(between([pos.lat, pos.lng], target, t * t * (3 - 2 * t)));
        if (t < 1) frame.current = requestAnimationFrame(move);
      }
      frame.current = requestAnimationFrame(move);
    }
    return () => {
      cancelAnimationFrame(frame.current);
      ring.remove();
    };
  }, [fix, route, reduced]);
  return (
    <div className="roadMap">
      <div className="map" ref={host} />
      <button
        className="float"
        aria-label="Fit route"
        onClick={() => {
          setFollow(false);
          fit();
        }}
      >
        <Scan />
      </button>
      {fix && (
        <button
          className="float resetMap"
          aria-label="Follow driver"
          aria-pressed={following}
          onClick={() => {
            setFollow(true);
            map.current.setView([fix.lat, fix.lng], 16, { animate: false });
          }}
        >
          <LocateFixed />
        </button>
      )}
    </div>
  );
}
export default function RouteView({ ride, eligible, driver, active, back }) {
  const [route, setRoute] = useState(null),
    [failed, fail] = useState(false),
    [retry, again] = useState(0),
    [preview, play] = useState(false);
  const reduced = useReducedMotion();
  const stops = [ride.from, ride.via, ride.to].filter(Boolean);
  const key = stops.map((s) => Object.keys(places).indexOf(s)).join(",");
  const live = active && eligible;
  const { sharing, error, age, fix, toggle } = useTracking(
    ride.id,
    live,
    driver,
  );
  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    fetch("/api/route/" + key, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(setRoute)
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [key, retry]);
  useEffect(() => {
    if (live || reduced) play(false);
  }, [live, reduced]);
  return (
    <div className="routeView">
      <div className="routeHead">
        <button onClick={back}>
          <ChevronLeft />
          Ride details
        </button>
        {route && (
          <b>
            {(route.meters / 1000).toFixed(1)} km · ~
            {Math.max(1, Math.round(route.seconds / 60))} min
          </b>
        )}
      </div>
      <RouteMap
        route={route}
        stops={stops}
        fix={fix}
        preview={preview && !live && !reduced}
        endPreview={() => play(false)}
      />
      <div className="wayLabels">
        {stops.map((s, i) => (
          <span key={s}>
            <b>{String.fromCharCode(65 + i)}</b>
            {s}
          </span>
        ))}
      </div>
      {failed ? (
        <button className="border" onClick={() => again((n) => n + 1)}>
          <RefreshCw />
          Road route unavailable · Retry
        </button>
      ) : (
        <small>
          {route
            ? "Planned driving route · Estimate excludes live traffic"
            : "Finding the road route…"}
        </small>
      )}
      {live ? (
        <div className="tracking">
          <div className="row">
            <Radio size={19} />
            <strong>
              {fix
                ? age >= 15
                  ? "Last known location"
                  : "Live location"
                : driver
                  ? sharing
                    ? "Finding GPS…"
                    : "Location sharing off"
                  : "Waiting for the driver"}
            </strong>
          </div>
          {fix && (
            <small>
              Updated {age}s ago · GPS accuracy ±{Math.round(fix.accuracy)} m
            </small>
          )}
          {error && <p role="alert">{error}</p>}
          {driver ? (
            <>
              <p>
                Confirmed passengers can see your position. Keep this map open
                and visible to share. Closing it stops sharing.
              </p>
              <button className="primary full" onClick={toggle}>
                {sharing ? <Square /> : <MapPin />}
                {sharing ? "Stop sharing" : "Share live location"}
              </button>
            </>
          ) : (
            !fix && <p>The driver can share their location during this trip.</p>
          )}
        </div>
      ) : (
        route &&
        !reduced && (
          <button className="border replay" onClick={() => play((v) => !v)}>
            {preview ? <Square /> : <Play />}
            {preview ? "Stop simulation" : "Play route preview"}
            <small>Simulation</small>
          </button>
        )
      )}
    </div>
  );
}
