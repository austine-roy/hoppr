import React, { useRef, useEffect } from "react";
import L from "leaflet";
import { Scan } from "lucide-react";
import { places, campus } from "./data";
export default function RideMap({ rides, open, highlight, time }) {
  const pins = useRef(new Map()),
    onOpen = useRef(open);
  onOpen.current = open;
  const ref = useRef(),
    map = useRef(),
    bounds = useRef([places[campus]]),
    latest = useRef();
  latest.current = rides;
  const markerKey = rides
    .map((r) => [r.id, r.from, r.to, r.time, r.price].join("|"))
    .sort()
    .join(";");
  function fit() {
    if (!ref.current?.clientWidth) return;
    map.current.invalidateSize({ pan: false });
    map.current.fitBounds(bounds.current, {
      animate: false,
      padding: [44, 65],
      maxZoom: 14,
    });
  }
  useEffect(() => {
    const m = (map.current = L.map(ref.current, {
      zoomAnimation: false,
      scrollWheelZoom: false,
      zoomControl: false,
      attributionControl: false,
    }));
    L.control.zoom({ position: "bottomright" }).addTo(m);
    L.control.attribution({ prefix: false, position: "bottomleft" }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(m);
    L.marker(places[campus], {
      icon: L.divIcon({
        className: "pin school",
        html: "RSET",
        iconSize: [57, 30],
      }),
    }).addTo(m);
    const resize = new ResizeObserver(fit);
    resize.observe(ref.current);
    return () => {
      resize.disconnect();
      pins.current.clear();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const m = map.current;
    for (const pin of pins.current.values()) pin.remove();
    pins.current.clear();
    bounds.current = [places[campus]];
    rides.forEach((r) => {
      let p = places[r.to === campus ? r.from : r.to];
      bounds.current.push(p);
      const marker = L.marker(p, {
        icon: L.divIcon({
          className: "pin",
          html: "₹" + Number(r.price),
          iconSize: [51, 30],
          iconAnchor: [25, 34],
        }),
        title: r.from + " → " + r.to + " · " + time(r.time),
      })
        .on("click", () =>
          onOpen.current(latest.current.find((item) => item.id === r.id) ?? r),
        )
        .addTo(m);
      pins.current.set(r.id, marker);
    });

    fit();
  }, [markerKey]);
  useEffect(() => {
    for (const [id, pin] of pins.current) {
      pin.getElement()?.classList.toggle("lit", id === highlight);
      pin.setZIndexOffset(id === highlight ? 2000 : 0);
    }
  }, [highlight, markerKey]);
  return (
    <>
      <div className="map" ref={ref} />
      <button
        className="float resetMap"
        aria-label="Fit all rides on map"
        title="Fit all rides"
        onClick={fit}
      >
        <Scan />
      </button>
    </>
  );
}
