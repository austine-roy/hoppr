import DriverProfile, { sampleReviews } from "./driver-profile";
import { driverReviews } from "./reviews.js";
import { Negotiation, Terms } from "./negotiation";
import { termsFor } from "./bargaining";
import { Rehearsal } from "./rehearsal";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import { Panel, settle, changeTheme, Loading } from "./motion";
import TripPanel from "./trip-panel";
import { tripAction } from "./trips";
import { followsRoute, publish } from "./routes.js";
import Brand from "./brand";
import { Timeline, Pickup, Comparison } from "./journey";
import Access from "./access";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  LogIn,
  Columns2,
  CarFront,
  Plus,
  Bell,
  Moon,
  Bookmark,
  MessageCircle,
  CalendarPlus,
  History,
  TrainFront,
  Bus,
  ShoppingBag,
  Sun,
  ChevronDown,
  CalendarDays,
  Users,
  MapPin,
  CircleDot,
  ArrowLeftRight,
  Star,
  BadgeCheck,
  SlidersHorizontal,
  ArrowRight,
  ArrowUpDown,
  X,
  GraduationCap,
  Share2,
  Maximize2,
  Map as MapIcon,
  ShieldCheck,
  Armchair,
  Check,
} from "lucide-react";
import { Chat, calendar } from "./extras";

import "leaflet/dist/leaflet.css";
import "@fontsource-variable/inter";
import "./style.css";
import "./journey.css";
import "./fluid.css";
import "./design.css";
import { places, campus, day, initial } from "./data";
const dateLabel = (d) =>
  d === day()
    ? "Today"
    : d === day(1)
      ? "Tomorrow"
      : new Date(d + "T12:00").toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        });
const time = (t) =>
  (+t.slice(0, 2) % 12 || 12) + t.slice(2) + (t < "12" ? " AM" : " PM");
const seats = (n) => n + " seat" + (n == 1 ? "" : "s");
const defaults = { from: campus, to: "", date: day(), count: 1 };
const all = { after: "", before: "", max: "", women: false };
const RouteView = React.lazy(() => import("./route-view"));
const InteractiveMap = React.lazy(() => import("./ride-map"));
function RideMap(props) {
  const target = useRef(null);
  const [visible, activate] = state(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          activate(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(target.current);
    return () => observer.disconnect();
  }, []);
  const placeholder = (
    <div className="map loading" ref={target} aria-label="Loading map">
      <div className="track" />
    </div>
  );
  return visible ? (
    <React.Suspense fallback={placeholder}>
      <InteractiveMap {...props} time={time} />
    </React.Suspense>
  ) : (
    placeholder
  );
}
const initials = (name) =>
  name
    .trim()
    .split(/ +/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
function Person({ p, passenger, completed, hideRating }) {
  const score = passenger ? p.passengerRating : p.rating;
  return (
    <div className="row person">
      <b className="avatar" data-tone={p.name.charCodeAt(1) % 4}>
        {initials(p.name)}
      </b>
      <div>
        <strong>
          {p.name} <BadgeCheck className="verified" size={17} />
        </strong>
        <small>
          {!hideRating && score && (
            <>
              <Star size={14} fill="#ffb41e" stroke="#ffb41e" /> {score}
              {passenger ? " as passenger" : ""} <i>·</i>{" "}
            </>
          )}
          {p.dept} · Year {p.year}
        </small>
        {completed != null && (
          <small>
            {completed} {completed === 1 ? "ride" : "rides"} completed
          </small>
        )}
      </div>
    </div>
  );
}
function Location({ name, value, change, optional = false }) {
  return (
    <select
      required={!optional}
      aria-label={name}
      value={value}
      onChange={(e) => change(e.target.value)}
    >
      <option value="">{name === "Via" ? "None" : "Where to?"}</option>
      {Object.keys(places).map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function App({ local, account, logout, expired, room }) {
  const [dark, setDark] = state(
    document.documentElement.dataset.theme === "dark",
  );
  const themeLabel = dark ? "Switch to light mode" : "Switch to dark mode";
  const reduced = useReducedMotion();
  const toggleTheme = (e) => changeTheme(e, dark, setDark);
  const [swaps, rotate] = state(0);
  const [snapshot, set] = state(null),
    [id, user] = state(account?.id ?? (+sessionStorage.user || 0)),
    [modal, show] = state(""),
    [selected, pick] = state(null),
    [highlight, highlightRide] = state(null),
    [chosen, choose] = state([]),
    [tab, selectTab] = state("All"),
    [mine, page] = state(!!room && id === 1),
    [form, edit] = state(defaults),
    [query, search] = state(defaults),
    [filter, apply] = state(all),
    [sort, order] = state("Departure"),
    [qty, count] = state(1),
    [msg, tell] = state(""),
    [peer, setPeer] = state(null),
    [topicMode, setTopicMode] = state(""),
    [offer, plan] = state(defaults),
    [wide, expand] = state(false);
  const timer = useRef(),
    busy = useRef(false);
  function notify(s) {
    tell(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 3500);
  }
  const etag = useRef(null);
  const channel = useRef(null);
  useEffect(() => {
    if (!room || !snapshot) return;
    parent.postMessage({ room, ready: true }, location.origin);
    if (id !== 0) return;
    const d = snapshot.data,
      r = d.rides[0],
      q = d.requests.find(
        (q) => q.ride === 0 && q.user === 0 && q.status !== "Cancelled",
      );
    const stage =
      r.cancelled || q?.status === "Declined"
        ? 6
        : q?.stars
          ? 5
          : r.completedAt
            ? 4
            : r.startedAt
              ? 3
              : q?.status === "Confirmed"
                ? 2
                : q?.status === "Pending"
                  ? 1
                  : d.talks?.some(
                        (t) => t.ride === 0 && t.user === 0 && t.pending,
                      )
                    ? 7
                    : 0;
    parent.postMessage({ room, stage }, location.origin);
  }, [snapshot, room, id]);
  useEffect(() => {
    const openRide = (e) => {
      if (
        !room ||
        e.source !== parent ||
        e.origin !== location.origin ||
        e.data?.room !== room ||
        !e.data.open
      )
        return;
      pick(0);
      count(1);
      show("Ride details");
    };
    window.addEventListener("message", openRide);
    return () => window.removeEventListener("message", openRide);
  }, [room]);
  async function sync(body) {
    try {
      const res = await fetch(
        room
          ? "/api/demo?room=" + room + "&role=" + id
          : account
            ? "/api/campus"
            : "/api/demo",
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...body, uid: account?.id }),
            }
          : account && etag.current
            ? { headers: { "If-None-Match": etag.current } }
            : {},
      );
      if (res.status === 304) return true;
      if (res.status === 401 && account) return expired();
      if (!res.ok && res.status !== 409) {
        notify((await res.json()).error || "Unable to save that change.");
        return false;
      }
      const next = await res.json();
      if (account) etag.current = res.headers.get("ETag");
      if (account && next.uid !== id) return expired();
      if (!next.data) return sync({ version: 0, data: initial });
      if (
        !account &&
        !body &&
        next.data.rides.some((r) => r.sample) &&
        !next.data.rides.some(
          (r) => (r.sample || r.id < 16) && r.date === day(1),
        )
      ) {
        const data = structuredClone(next.data);
        for (const date of [day(), day(1)]) {
          if (
            data.rides.some((r) => (r.sample || r.id < 16) && r.date === date)
          )
            continue;
          for (const r of initial.rides.slice(0, 8))
            data.rides.push({ ...r, date, id: data.rides.length });
        }
        return sync({ version: next.version, data });
      }
      set((old) => (old && old.version >= next.version ? old : next));
      if (body && res.ok) channel.current?.postMessage("refresh");
      if (res.status === 409) {
        notify("Rides changed. Please check and try again.");
        return false;
      }
      return true;
    } catch {
      notify("Cannot reach Hoppr. Check your connection and retry.");
      return false;
    }
  }
  useEffect(() => {
    sync();
    const refresh = () => {
      if (!busy.current) sync();
    };
    if ("BroadcastChannel" in window) {
      channel.current = new BroadcastChannel(
        "hoppr-" + (room || (account ? "campus" : "demo")),
      );
      channel.current.onmessage = refresh;
    }
    window.addEventListener("focus", refresh);
    let interval = setInterval(refresh, 5000);
    const esc = (e) => {
      if (e.key === "Escape") {
        show("");
        expand(false);
      }
    };
    window.addEventListener("keydown", esc);
    return () => {
      clearInterval(interval);
      channel.current?.close();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  if (!snapshot) return <Loading error={msg} />;
  const { people: members, rides, requests, alerts } = snapshot.data;
  const samples = account ? [] : sampleReviews();
  const reviews = account
    ? (snapshot.data.reviews ?? [])
    : [...driverReviews(snapshot.data), ...samples];
  const byDriver = new Map();
  for (const review of reviews) {
    if (!byDriver.has(review.driver)) byDriver.set(review.driver, []);
    byDriver.get(review.driver).push(review);
  }
  const people = members.map((p, i) => {
    const list = byDriver.get(i);
    return {
      ...p,
      rating: list
        ? Number(
            (list.reduce((n, v) => n + v.stars, 0) / list.length).toFixed(1),
          )
        : undefined,
    };
  });
  const me = people[id] || people[0];
  async function save(fn, message, close = true) {
    if (busy.current) return;
    busy.current = true;
    const data = structuredClone(snapshot.data);
    let ok = false;
    try {
      fn(data);
      ok = await sync({ version: snapshot.version, data });
    } catch (err) {
      notify(
        err.status === 422
          ? err.message
          : "Unable to update the trip. Please retry.",
      );
    } finally {
      busy.current = false;
    }
    if (ok) {
      if (close) show("");
      if (message) notify(message);
    }
    return ok;
  }
  async function act(action, stars, proposal, passenger, review) {
    const trip = { ride: selected, action, stars, proposal, passenger, review };
    const message =
      action === "negotiate"
        ? ""
        : action === "rate" || action === "ratePassenger"
          ? "Rating saved"
          : action === "start"
            ? "Trip started"
            : "Trip completed";
    if (!account) return save((d) => tripAction(d, id, trip), message, false);
    if (busy.current) return;
    busy.current = true;
    try {
      const ok = await sync({ version: snapshot.version, trip });
      if (ok && message) notify(message);
      return ok;
    } finally {
      busy.current = false;
    }
  }
  const booking = (r) =>
    requests.find(
      (q) => q.ride === r.id && q.user === id && q.status !== "Cancelled",
    );
  const left = (r) =>
    r.remaining ??
    r.seats -
      requests
        .filter((q) => q.ride === r.id && q.status === "Confirmed")
        .reduce((a, q) => a + q.count, 0);
  const saved = me.saved || [];
  const waiting = (r) =>
    r.driver === id && !r.cancelled
      ? requests.filter((q) => q.ride === r.id && q.status === "Pending").length
      : 0;
  const completedByDriver = new Map();
  for (const r of rides)
    if (r.completedAt && !r.cancelled)
      completedByDriver.set(
        r.driver,
        (completedByDriver.get(r.driver) ?? 0) + 1,
      );
  for (const v of samples)
    completedByDriver.set(v.driver, (completedByDriver.get(v.driver) ?? 0) + 1);
  const conversations = (snapshot.data.talks ?? []).filter(
    (t) => t.user === id || rides[t.ride]?.driver === id,
  );
  const categories = {
    All: (r) =>
      r.driver === id ||
      booking(r) ||
      (!r.startedAt &&
        !r.cancelled &&
        conversations.some((t) => t.ride === r.id)),
    Requests: (r) =>
      waiting(r) > 0 || (!r.cancelled && booking(r)?.status === "Pending"),
    Completed: (r) =>
      !!r.completedAt &&
      (r.driver === id || booking(r)?.status === "Confirmed"),
    Confirmed: (r) =>
      !r.cancelled && !r.completedAt && booking(r)?.status === "Confirmed",
    Driving: (r) => r.driver === id && !r.cancelled && !r.completedAt,
    Saved: (r) => saved.includes(r.id),
  };
  const quick = Array.from(
    new Set([
      ...(me.recent || []),
      "Edappally Metro",
      "Vyttila Hub",
      "Lulu Mall",
      "Aluva Railway Station",
    ]),
  )
    .filter((x) => x !== form.from)
    .slice(0, 4);
  function runSearch(next) {
    choose([]);
    edit(next);
    search(next);
    if (next.to && next.to !== me.recent?.[0])
      save(
        (d) => {
          d.people[id].recent = [
            next.to,
            ...(me.recent || []).filter((x) => x !== next.to),
          ].slice(0, 4);
        },
        "",
        false,
      );
  }
  const routes = me.routes || [];
  const watching = (f, t) => routes.some((x) => x.from === f && x.to === t);
  function follow(f, t) {
    const active = watching(f, t);
    if (!active && routes.length >= 12)
      return notify("Remove a route before adding another.");
    save(
      (d) => {
        d.people[id].routes = active
          ? routes.filter((x) => x.from !== f || x.to !== t)
          : [...routes, { from: f, to: t }];
      },
      active ? "Route alert removed" : "New rides will appear in Notifications",
      false,
    );
  }
  function pricedRide(r) {
    const price =
      booking(r)?.terms?.price ?? termsFor(snapshot.data, r.id, id).price;
    return price == null ? r : { ...r, price };
  }
  const results = rides
    .map(pricedRide)
    .filter((r) =>
      mine
        ? categories[tab](r)
        : !r.cancelled &&
          !r.startedAt &&
          r.date === query.date &&
          left(r) >= query.count &&
          followsRoute(r, query.from, query.to) &&
          (!filter.women || r.women) &&
          r.time >= filter.after &&
          (!filter.before || r.time <= filter.before) &&
          (!filter.max || r.price <= +filter.max),
    )
    .sort((a, b) =>
      sort === "Price"
        ? a.price - b.price
        : sort === "Seats"
          ? left(b) - left(a)
          : (a.date + a.time).localeCompare(b.date + b.time),
    );
  const comparisons = chosen
    .map((n) => results.find((r) => r.id === n))
    .filter(Boolean);
  function toggleCompare(r) {
    if (chosen.includes(r.id)) choose(chosen.filter((n) => n !== r.id));
    else if (comparisons.length < 2)
      choose([...comparisons.map((o) => o.id), r.id]);
    else notify("Remove one ride to compare another.");
  }
  const ride = rides.find((r) => r.id === selected),
    req = ride && booking(ride),
    passengers = requests.filter(
      (q) => q.ride === selected && q.status === "Confirmed",
    ),
    inbox = alerts.filter((a) => a.user === id);
  const talks = conversations.filter((t) => t.ride === selected);
  const mineTalk = talks.find((t) => t.user === id);
  const terms = req?.terms ?? mineTalk?.terms ?? {};
  const price = terms.price ?? ride?.price;
  const submitted = (user) =>
    requests.some(
      (q) => q.ride === selected && q.user === user && q.status !== "Cancelled",
    );
  function discuss(user, mode = "") {
    setPeer(user);
    setTopicMode(mode);
    show("Negotiate");
  }
  const from =
    ride?.via && ride.via === query.from && query.to !== ride.via
      ? query.from
      : ride?.from;
  const to =
    ride?.via && ride.via === query.to && query.from === ride.from
      ? query.to
      : ride?.to;
  function open(r) {
    tell("");
    pick(r.id);
    count(Math.min(left(r), query.count));
    show("Ride details");
  }
  function switchTo(i) {
    choose([]);
    sessionStorage.user = i;
    user(i);
    show("");
    selectTab("All");
    page(true);
    expand(false);
    notify("Viewing as " + people[i].name);
  }
  function demoSwitch(target) {
    if (account) return null;
    return (
      <button
        className="border full"
        onClick={() => {
          switchTo(target);
          count(1);
          show("Ride details");
        }}
      >
        Demo · Switch to {people[target].name}
      </button>
    );
  }
  function update(q, status) {
    save(
      (d) => {
        d.requests[requests.indexOf(q)].status = status;
        d.alerts.unshift({
          user: q.user === id ? ride.driver : q.user,
          ride: ride.id,
          text: me.name + " · " + ride.to + " · " + status,
        });
      },
      status,
      false,
    );
  }
  function card(r, detail = false, index = 0) {
    const status =
      booking(r)?.status === "Expired"
        ? "Expired"
        : r.completedAt
          ? "Completed"
          : r.startedAt
            ? "On the way"
            : r.cancelled
              ? "Cancelled"
              : r.driver === id
                ? "Driving"
                : booking(r)?.status;
    const marked = saved.includes(r.id);
    return (
      <motion.article
        key={r.id}
        layout={!detail && !reduced ? "position" : false}
        initial={detail || reduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          ...settle,
          delay: Math.min(index, 4) * 0.036,
          layout: settle,
          opacity: { duration: 0.18, delay: Math.min(index, 4) * 0.036 },
        }}
        className={
          detail
            ? "detail ticket"
            : "ticket" + (chosen.includes(r.id) ? " picked" : "")
        }
        onMouseEnter={() => highlightRide(r.id)}
        onMouseLeave={() => highlightRide(null)}
        onFocus={() => highlightRide(r.id)}
        onBlur={() => highlightRide(null)}
      >
        {!detail && waiting(r) > 0 && (
          <button className="pending" onClick={() => open(r)}>
            <Bell />
            {waiting(r)} pending request{waiting(r) > 1 ? "s" : ""}{" "}
            <ArrowRight />
          </button>
        )}
        <Timeline
          ride={detail ? pricedRide(r) : r}
          time={time}
          dateLabel={dateLabel}
          qty={detail || mine ? 1 : +query.count}
          left={left(r)}
          driver={
            <>
              <Person
                p={people[r.driver]}
                completed={completedByDriver.get(r.driver) ?? 0}
              />
              {detail && (
                <button
                  className="profileLink"
                  onClick={() => show("Driver profile")}
                >
                  Profile &amp; reviews <ArrowRight />
                </button>
              )}
            </>
          }
          save={
            <>
              {" "}
              {!detail && r.driver !== id && (
                <button
                  className="bookmark"
                  aria-label={marked ? "Remove saved ride" : "Save ride"}
                  aria-pressed={marked}
                  onClick={() =>
                    save(
                      (d) => {
                        d.people[id].saved = marked
                          ? saved.filter((x) => x !== r.id)
                          : [...saved, r.id];
                      },
                      marked ? "Removed from saved rides" : "Saved to My rides",
                      false,
                    )
                  }
                >
                  <Bookmark fill={marked ? "currentColor" : "none"} />
                </button>
              )}
            </>
          }
          choice={
            !detail &&
            !mine && (
              <button
                className="comparePick"
                aria-pressed={chosen.includes(r.id)}
                aria-label={"Compare ride to " + r.to}
                title="Compare ride"
                onClick={() => toggleCompare(r)}
              >
                {chosen.includes(r.id) ? <Check /> : <Columns2 />}
                <span>Compare</span>
              </button>
            )
          }
          action={
            <>
              {" "}
              {!detail && (
                <button
                  className="link"
                  data-status={status}
                  onClick={() => open(r)}
                >
                  {status || "View details"} <ArrowRight />
                </button>
              )}
            </>
          }
        />
      </motion.article>
    );
  }
  function field(key, Icon, label, child) {
    return (
      <label className="field">
        <Icon />
        <div>
          {label}
          {child}
        </div>
      </label>
    );
  }
  function loc(k, obj, fn, opt) {
    return (
      <Location
        name={k === "via" ? "Via" : k}
        value={obj[k] || ""}
        change={(v) => fn({ ...obj, [k]: v })}
        optional={opt}
      />
    );
  }
  function numbers(n) {
    return Array.from({ length: n }, (_, i) => (
      <option key={i} value={i + 1}>
        {seats(i + 1)}
      </option>
    ));
  }
  const go = (val) => {
    selectTab("All");
    choose([]);
    page(val);
    expand(false);
    window.scrollTo(0, 0);
  };
  const formData = (e) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  };
  return (
    <>
      {local && !room && (
        <div className="localBanner">
          Local test mode · Email verification simulated
        </div>
      )}
      <header>
        <div className="wrap row">
          <button className="logo" onClick={() => go(false)}>
            <Brand />
          </button>
          <nav className="row">
            <button
              aria-current={!mine ? "page" : undefined}
              className={!mine ? "active" : ""}
              onClick={() => go(false)}
            >
              {!mine && (
                <motion.span
                  layoutId="navSlide"
                  className="navSlide"
                  transition={settle}
                />
              )}
              <Search />
              Find a ride
            </button>
            <button
              aria-current={mine ? "page" : undefined}
              className={mine ? "active" : ""}
              onClick={() => go(true)}
            >
              {mine && (
                <motion.span
                  layoutId="navSlide"
                  className="navSlide"
                  transition={settle}
                />
              )}
              <CarFront />
              My rides
            </button>
            {!account && (
              <button className="demoExit" onClick={logout}>
                <LogIn />
                Log in
              </button>
            )}
          </nav>
          <button
            className="primary offer"
            onClick={() => {
              plan({ ...form, via: "" });
              show("Offer a ride");
            }}
          >
            <Plus />
            Offer a ride
          </button>
          <button
            className="theme"
            aria-label={themeLabel}
            title={themeLabel}
            onClick={toggleTheme}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="bell"
            aria-label="Notifications"
            onClick={() => {
              show("Notifications");
              if (inbox.some((a) => !a.read))
                save(
                  (d) =>
                    d.alerts.forEach((a) => {
                      if (a.user === id) a.read = true;
                    }),
                  "",
                  false,
                );
            }}
          >
            <Bell />
            {inbox.some((a) => !a.read) && <em />}
          </button>
          <button aria-label="Profile" onClick={() => show("My profile")}>
            <span className="initials">{initials(me.name)}</span>
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      {!mine && (
        <>
          <div className="searchTitle wrap">
            <h1>Find a ride</h1>
            <span>
              <GraduationCap size={19} />
              RSET <i /> Kakkanad, Kochi
            </span>
          </div>
          <form
            className="wrap finder row"
            onSubmit={(e) => {
              e.preventDefault();
              if (form.from === form.to)
                return notify("Choose different stops");
              runSearch({ ...form });
              notify("Showing matching rides");
            }}
          >
            {field("from", CircleDot, "From", loc("from", form, edit))}
            <button
              type="button"
              className="swap"
              aria-label="Swap locations"
              onClick={() => {
                rotate((n) => n + 1);
                edit({ ...form, from: form.to, to: form.from });
              }}
            >
              <motion.span
                animate={{ rotate: swaps * 180 }}
                transition={settle}
              >
                <ArrowLeftRight size={16} />
              </motion.span>
            </button>
            {field("to", MapPin, "To", loc("to", form, edit, true))}
            {field(
              "date",
              CalendarDays,
              "Date",
              <div className="date">
                {dateLabel(form.date)}
                <input
                  required
                  type="date"
                  aria-label="Date"
                  min={day()}
                  value={form.date}
                  onClick={(e) => e.target.showPicker?.()}
                  onChange={(e) => edit({ ...form, date: e.target.value })}
                />
              </div>,
            )}
            {field(
              "count",
              Users,
              "Seats",
              <select
                aria-label="Seats"
                value={form.count}
                onChange={(e) => edit({ ...form, count: +e.target.value })}
              >
                {numbers(6)}
              </select>,
            )}
            <button className="primary">
              <Search />
              Search rides
            </button>
          </form>
          <div className="wrap quick">
            <span className="shortcuts">Destinations</span>
            {quick.map((x) => {
              const Icon = me.recent?.includes(x)
                ? History
                : x.includes("Mall")
                  ? ShoppingBag
                  : x.includes("Hub")
                    ? Bus
                    : x.includes("Metro") || x.includes("Railway")
                      ? TrainFront
                      : MapPin;
              return (
                <button
                  key={x}
                  aria-pressed={query.to === x}
                  onClick={() => {
                    const to = query.to === x ? "" : x;
                    runSearch({
                      ...form,
                      from: form.from || campus,
                      date: form.date || day(),
                      to,
                    });
                  }}
                >
                  <Icon />
                  {x}
                  {query.to === x && <X />}
                </button>
              );
            })}
            <button
              className="saved"
              onClick={() => {
                go(true);
                selectTab("Saved");
              }}
            >
              <Bookmark />
              Saved · {saved.length}
            </button>
          </div>
        </>
      )}
      <main className="wrap" data-page={mine ? "mine" : "find"}>
        <div className="list" key={mine ? "mine" : "search"}>
          <div className="row toolbar">
            <h2>{mine ? "My rides" : "Available rides"}</h2>
            <b className="total" key={results.length}>
              {results.length}
            </b>
            <label className="sort">
              <ArrowUpDown />
              {sort === "Departure"
                ? "Earliest first"
                : sort === "Price"
                  ? "Lowest price"
                  : "Most seats"}
              <ChevronDown size={15} />
              <select
                aria-label="Sort rides"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                <option value="Departure">Earliest first</option>
                <option value="Price">Lowest price</option>
                <option value="Seats">Most seats</option>
              </select>
            </label>
            {!mine && (
              <button className="border" onClick={() => show("Filters")}>
                <SlidersHorizontal />
                Filters{Object.values(filter).some(Boolean) && " •"}
              </button>
            )}
            <button
              aria-label="Show map"
              className="mobile"
              onClick={() => expand(true)}
            >
              <MapIcon />
            </button>
          </div>
          {mine && (
            <div className="tabs">
              {Object.entries(categories).map(([k, match]) => (
                <button
                  key={k}
                  aria-pressed={k === tab}
                  onClick={(event) => {
                    selectTab(k);
                    event.currentTarget.scrollIntoView({
                      block: "nearest",
                      inline: "nearest",
                      behavior: reduced ? "instant" : "smooth",
                    });
                  }}
                >
                  {k === tab && (
                    <motion.i
                      className="pillSlide"
                      layoutId="tabSlide"
                      transition={settle}
                    />
                  )}
                  {k} <span>{rides.filter(match).length}</span>
                </button>
              ))}
            </div>
          )}
          {!mine && Object.values(filter).some(Boolean) && (
            <button className="pending" onClick={() => apply(all)}>
              {[
                filter.after && "After " + time(filter.after),
                filter.before && "By " + time(filter.before),
                filter.max && "Up to ₹" + filter.max,
                filter.women && "Women only",
              ]
                .filter(Boolean)
                .join(" · ")}
              <X />
            </button>
          )}
          {!mine && query.to && (
            <div className="watch">
              <div>
                <b>
                  {query.from} → {query.to}
                </b>
                <small>New rides on any date · In-app alerts</small>
              </div>
              <button
                className="border"
                aria-pressed={watching(query.from, query.to)}
                onClick={() => follow(query.from, query.to)}
              >
                <Bell />
                {watching(query.from, query.to) ? "Alert on" : "Notify me"}
              </button>
            </div>
          )}
          {results.map((r, i) => card(r, false, i))}
          {!results.length && (
            <article className="empty">
              <div className="emptyIcon">
                {mine ? <CarFront /> : <Search />}
              </div>
              <h3>
                {mine
                  ? tab === "Saved"
                    ? "No saved rides"
                    : tab === "All"
                      ? "No trips yet"
                      : "Nothing here yet"
                  : "No matching rides"}
              </h3>
              <p>
                {mine
                  ? tab === "Saved"
                    ? "Use the bookmark beside a driver’s name to save a ride."
                    : tab === "All"
                      ? "Your offers and seat requests will appear here."
                      : "Try another tab or browse available rides."
                  : "Try another date, route or time."}
              </p>
              {!mine && (
                <button
                  className="primary"
                  onClick={() => {
                    plan({ ...query, via: "" });
                    show("Offer a ride");
                  }}
                >
                  <Plus />
                  Offer a ride
                </button>
              )}
              <button
                className={mine ? "primary" : "resetLink"}
                onClick={() => {
                  search(defaults);
                  edit(defaults);
                  apply(all);
                  go(false);
                }}
              >
                {mine ? "Browse today’s rides" : "Reset search"}
              </button>
            </article>
          )}
        </div>
        <aside className={wide ? "wide" : ""}>
          <RideMap rides={results} open={open} highlight={highlight} />
          <button
            className="float"
            aria-label="Toggle map size"
            onClick={() => expand(!wide)}
          >
            {wide ? <X /> : <Maximize2 />}
          </button>
        </aside>
      </main>
      <AnimatePresence>
        {!mine && comparisons.length > 0 && !modal && !wide && (
          <motion.div
            className="compareBar"
            initial={{ y: 18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 12, opacity: 0, transition: { duration: 0.14 } }}
            transition={settle}
          >
            <Columns2 size={19} />
            <span>
              {comparisons.length === 1
                ? "Pick one more ride"
                : "2 rides selected"}
            </span>
            <button
              className="primary"
              disabled={comparisons.length < 2}
              onClick={() => show("Compare rides")}
            >
              Compare
            </button>
            <button aria-label="Clear comparison" onClick={() => choose([])}>
              <X />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <footer className="wrap">
        {account ? (
          room ? (
            "Hoppr · Two-person demo"
          ) : local ? (
            "Hoppr · Local test account"
          ) : (
            "Hoppr · RSET · College email verified"
          )
        ) : (
          <>
            Hoppr · RSET demo · Sample rides and profiles{" "}
            <button className="link" onClick={logout}>
              Exit demo
            </button>
          </>
        )}
      </footer>
      <AnimatePresence>
        {modal && (
          <Panel name={modal} close={() => show("")} key="panel">
            <div className="row title">
              <h2>{modal}</h2>
              <button aria-label="Close" onClick={() => show("")}>
                <X />
              </button>
            </div>
            {modal === "Compare rides" && (
              <Comparison
                rides={comparisons}
                people={people}
                qty={+query.count}
                left={left}
                time={time}
                dateLabel={dateLabel}
                open={open}
              />
            )}
            {modal === "Trip chat" &&
              ride &&
              (!ride.cancelled &&
              !ride.completedAt &&
              (ride.driver === id || req?.status === "Confirmed") ? (
                <Chat
                  demo={!account || !!room}
                  ride={ride}
                  people={people}
                  id={id}
                  back={() => show("Ride details")}
                  send={(text) =>
                    save(
                      (d) => {
                        const target = d.rides.find((r) => r.id === ride.id);
                        (target.messages ??= []).push({
                          text,
                          user: id,
                          at: Date.now(),
                        });
                        const members = [
                          ride.driver,
                          ...requests
                            .filter(
                              (q) =>
                                q.ride === ride.id && q.status === "Confirmed",
                            )
                            .map((q) => q.user),
                        ];
                        for (const user of members)
                          if (user !== id)
                            d.alerts.unshift({
                              user,
                              ride: ride.id,
                              text: me.name + " sent a message · " + ride.to,
                            });
                      },
                      "",
                      false,
                    )
                  }
                />
              ) : (
                <p>This chat is no longer available.</p>
              ))}
            {modal === "Filters" && (
              <form
                onSubmit={(e) => {
                  const v = formData(e);
                  if (v.before && v.before < v.after)
                    return notify("Check the time range");
                  apply(v);
                  show("");
                }}
              >
                <div className="pair">
                  <label>
                    Leave after
                    <input
                      name="after"
                      type="time"
                      defaultValue={filter.after}
                    />
                  </label>
                  <label>
                    Leave by
                    <input
                      type="time"
                      name="before"
                      defaultValue={filter.before}
                    />
                  </label>
                </div>
                <label>
                  Maximum contribution per seat (₹)
                  <input
                    name="max"
                    type="number"
                    min="0"
                    defaultValue={filter.max}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="women"
                    defaultChecked={!!filter.women}
                  />{" "}
                  Women-only rides
                </label>
                <div className="row">
                  <button
                    type="button"
                    onClick={() => {
                      apply(all);
                      show("");
                    }}
                  >
                    Reset
                  </button>
                  <button className="primary">Apply filters</button>
                </div>
              </form>
            )}
            {modal === "Offer a ride" && (
              <form
                onSubmit={async (e) => {
                  const v = formData(e);
                  if (new Set([offer.from, offer.to, offer.via]).size !== 3)
                    return notify("Choose distinct stops");
                  if (!v.car.trim()) return notify("Add your vehicle");
                  const r = {
                    ...offer,
                    ...v,
                    date: v.date,
                    driver: id,
                    id: rides.length,
                    seats: +v.seats,
                    price: +v.price,
                    women: !!v.women,
                  };
                  if (await save((d) => publish(d, r), "Ride published")) {
                    go(true);
                    open(r);
                  }
                }}
              >
                <div className="pair">
                  <label>From{loc("from", offer, plan)}</label>
                  <label>To{loc("to", offer, plan)}</label>
                </div>
                <label>
                  Via (optional stop){loc("via", offer, plan, true)}
                </label>
                <div className="pair">
                  <label>
                    Date
                    <input
                      required
                      name="date"
                      type="date"
                      min={day()}
                      defaultValue={offer.date}
                    />
                  </label>
                  <label>
                    Departure
                    <input required name="time" type="time" />
                  </label>
                </div>
                <label>
                  Vehicle
                  <input
                    required
                    name="car"
                    maxLength="35"
                    placeholder="e.g. White Honda City"
                  />
                </label>
                <div className="pair">
                  <label>
                    Available seats<select name="seats">{numbers(6)}</select>
                  </label>
                  <label>
                    Suggested ₹ per seat
                    <input
                      type="number"
                      name="price"
                      required
                      min="0"
                      max="999"
                      defaultValue="30"
                    />
                  </label>
                </div>
                <label>
                  Meeting point
                  <input
                    name="note"
                    maxLength="120"
                    required
                    placeholder="Where should riders meet?"
                  />
                </label>
                {me.women && (
                  <label>
                    <input type="checkbox" name="women" /> Women only
                  </label>
                )}
                <button className="primary">Publish ride</button>
              </form>
            )}
            {modal === "Route map" && ride && (
              <React.Suspense fallback={<p>Opening map…</p>}>
                <RouteView
                  key={ride.id}
                  ride={ride}
                  driver={ride.driver === id}
                  eligible={
                    !!account &&
                    !local &&
                    (ride.driver === id || req?.status === "Confirmed")
                  }
                  active={
                    !!ride.startedAt && !ride.cancelled && !ride.completedAt
                  }
                  back={() => show("Ride details")}
                />
              </React.Suspense>
            )}
            {modal === "Driver profile" && ride && (
              <DriverProfile
                person={<Person p={people[ride.driver]} hideRating />}
                completed={completedByDriver.get(ride.driver) ?? 0}
                reviews={byDriver.get(ride.driver) ?? []}
                ride={ride}
                demo={!account || !!room}
                local={local}
                back={() => show("Ride details")}
              />
            )}
            {modal === "Negotiate" && ride && (
              <>
                <Negotiation
                  key={selected + "-" + peer}
                  ride={ride}
                  talk={talks.find((t) => t.user === peer)}
                  user={peer}
                  id={id}
                  people={people}
                  back={() => show("Ride details")}
                  send={(proposal) => act("negotiate", undefined, proposal)}
                  closed={ride.startedAt || ride.cancelled || submitted(peer)}
                  initial={topicMode}
                />
                {talks.some((t) => t.user === peer) &&
                  demoSwitch(ride.driver === id ? peer : ride.driver)}
              </>
            )}
            {modal === "Ride details" && ride && (
              <>
                {card(ride, true)}
                <Terms terms={terms} />
                <button className="routeNext" onClick={() => show("Route map")}>
                  <MapIcon />
                  {ride.startedAt &&
                  !ride.completedAt &&
                  !ride.cancelled &&
                  account &&
                  !local &&
                  (ride.driver === id || req?.status === "Confirmed")
                    ? "Live tracking"
                    : "View route on map"}
                  <ArrowRight />
                </button>
                {!ride.completedAt && !ride.cancelled && !terms.pickup && (
                  <Pickup
                    ride={ride}
                    stop={req?.from || (ride.driver === id ? ride.from : from)}
                  />
                )}
                <p>
                  <ShieldCheck /> Suggested contribution paid directly to the
                  driver
                </p>
                {!ride.cancelled &&
                  !ride.completedAt &&
                  (ride.driver === id || req?.status === "Confirmed") && (
                    <div className="trip-actions">
                      <button
                        className="border"
                        onClick={() => show("Trip chat")}
                      >
                        <MessageCircle />
                        Trip chat {ride.messages?.length || ""}
                      </button>
                      {!ride.startedAt && (
                        <button
                          className="border"
                          onClick={() => calendar(ride)}
                        >
                          <CalendarPlus />
                          Add to calendar
                        </button>
                      )}
                    </div>
                  )}
                {!ride.cancelled &&
                  (ride.startedAt ||
                    (ride.driver === id && passengers.length > 0)) && (
                    <TripPanel
                      key={"trip-" + ride.id}
                      ride={ride}
                      driver={ride.driver === id}
                      request={req}
                      passengers={passengers}
                      people={people}
                      act={act}
                    />
                  )}
                {!!ride.completedAt &&
                  ride.driver === id &&
                  !account &&
                  passengers.map((q) => (
                    <React.Fragment key={q.user}>
                      {demoSwitch(q.user)}
                    </React.Fragment>
                  ))}
                {ride.startedAt ? null : ride.cancelled ? (
                  <h3>Ride cancelled</h3>
                ) : ride.driver === id ? (
                  <>
                    {talks.some((t) => !submitted(t.user)) && (
                      <h3>Negotiations</h3>
                    )}
                    {talks
                      .filter((t) => !submitted(t.user))
                      .map((t) => (
                        <button
                          key={t.user}
                          className="notice"
                          onClick={() => discuss(t.user, "chat")}
                        >
                          {people[t.user].name} ·{" "}
                          {t.pending ? "Review proposal" : "Open chat"}
                          <ArrowRight />
                        </button>
                      ))}
                    <h3>Seat requests</h3>
                    {!requests.some((q) => q.ride === ride.id) && (
                      <p>No requests yet</p>
                    )}
                    {requests.map(
                      (q, j) =>
                        q.ride === ride.id && (
                          <div className="request" key={j}>
                            <Person p={people[q.user]} passenger />
                            <Terms terms={q.terms} />
                            <p>
                              {q.from} → {q.to}
                            </p>
                            <p>
                              {seats(q.count)} · {q.status}
                              {q.terms?.price != null
                                ? " · ₹" + q.count * q.terms.price
                                : ""}
                            </p>
                            {q.status === "Pending" && (
                              <div className="row">
                                <button onClick={() => update(q, "Declined")}>
                                  Decline
                                </button>
                                <button
                                  className="primary"
                                  disabled={q.count > left(ride)}
                                  onClick={() => update(q, "Confirmed")}
                                >
                                  {q.count > left(ride)
                                    ? "Insufficient seats"
                                    : "Approve"}
                                </button>
                              </div>
                            )}
                          </div>
                        ),
                    )}
                    <button
                      className="danger"
                      onClick={() => show("Cancel ride?")}
                    >
                      Cancel ride
                    </button>
                  </>
                ) : req ? (
                  <>
                    <p>
                      {req.from} → {req.to}
                    </p>
                    <h3>
                      {req.status} · {seats(req.count)} · ₹{req.count * price}
                    </h3>
                    {!account && req.status === "Pending" && (
                      <button
                        className="border"
                        onClick={() => switchTo(ride.driver)}
                      >
                        Demo · Switch to {people[ride.driver].name}
                      </button>
                    )}
                    {req.status !== "Declined" && (
                      <button
                        className="danger"
                        onClick={() => update(req, "Cancelled")}
                      >
                        Cancel{" "}
                        {req.status === "Pending" ? "request" : "booking"}
                      </button>
                    )}
                  </>
                ) : ride.women && !me.women ? (
                  <p>This ride is reserved for women.</p>
                ) : left(ride) > 0 ? (
                  <>
                    {(from !== ride.from || to !== ride.to) && (
                      <p>
                        Your trip · {from} → {to}
                      </p>
                    )}
                    <div className="quantity">
                      <div>
                        <b>Seats requested</b>
                        <small>
                          ₹{price} × {qty} = ₹{price * qty}
                        </small>
                      </div>
                      <button
                        className="border"
                        aria-label="Remove seat"
                        disabled={qty <= 1}
                        onClick={() => count(qty - 1)}
                      >
                        −
                      </button>
                      <strong key={qty} className="countFlip">
                        {qty}
                      </strong>
                      <button
                        className="border"
                        aria-label="Add seat"
                        disabled={qty >= left(ride)}
                        onClick={() => count(qty + 1)}
                      >
                        +
                      </button>
                    </div>
                    {mineTalk && (
                      <button
                        className="notice"
                        onClick={() => discuss(id, "chat")}
                      >
                        <MessageCircle />
                        {mineTalk.pending
                          ? "View pending proposal"
                          : "Open conversation"}
                        <ArrowRight />
                      </button>
                    )}
                    <div className="bookingActions">
                      <button
                        className="border"
                        onClick={() =>
                          discuss(id, mineTalk?.pending ? "chat" : "")
                        }
                      >
                        Negotiate
                      </button>
                      <button
                        className="primary full"
                        disabled={
                          !!mineTalk?.pending || !qty || qty > left(ride)
                        }
                        onClick={() =>
                          save(
                            (d) => {
                              d.requests.push({
                                ride: ride.id,
                                user: id,
                                from,
                                to,
                                count: qty,
                                terms: { ...terms },
                                status: "Pending",
                              });
                              d.alerts.unshift({
                                user: ride.driver,
                                ride: ride.id,
                                text:
                                  me.name +
                                  " requested " +
                                  seats(qty) +
                                  " to " +
                                  ride.to,
                              });
                            },
                            "Seat request sent",
                            false,
                          )
                        }
                      >
                        Request {seats(qty)} · ₹{qty * price}
                      </button>
                    </div>
                  </>
                ) : (
                  <p>Fully booked</p>
                )}
                {!ride.cancelled && !ride.completedAt && (
                  <button
                    className="full"
                    onClick={async () => {
                      const text =
                        ride.from +
                        " → " +
                        ride.to +
                        " · " +
                        ride.date +
                        " " +
                        time(ride.time) +
                        " · " +
                        ride.car +
                        " · " +
                        people[ride.driver].name +
                        " · " +
                        ride.note;
                      try {
                        if (navigator.share) await navigator.share({ text });
                        else {
                          await navigator.clipboard.writeText(text);
                          notify("Trip copied");
                        }
                      } catch (e) {
                        if (e.name !== "AbortError")
                          prompt("Copy trip details", text);
                      }
                    }}
                  >
                    <Share2 /> Share trip
                  </button>
                )}
              </>
            )}
            {modal === "Cancel ride?" && (
              <>
                <p>All riders will be notified. This cannot be undone.</p>
                <button
                  className="primary"
                  onClick={() =>
                    save((d) => {
                      d.rides.find((r) => r.id === selected).cancelled = true;
                      requests
                        .filter((q) => q.ride === selected)
                        .forEach((q) =>
                          d.alerts.unshift({
                            ride: selected,
                            user: q.user,
                            text: ride.to + " ride cancelled",
                          }),
                        );
                    }, "Ride cancelled")
                  }
                >
                  Confirm cancellation
                </button>
              </>
            )}
            {modal === "Notifications" && (
              <>
                <h3>Route alerts</h3>
                {routes.length ? (
                  routes.map(({ from, to }) => (
                    <div className="notice row" key={from + to}>
                      <button
                        onClick={() => {
                          const next = { ...defaults, date: day(), from, to };
                          search(next);
                          edit(next);
                          apply(all);
                          go(false);
                          show("");
                        }}
                      >
                        {from} → {to}
                      </button>
                      <button
                        aria-label={"Remove alert for " + to}
                        onClick={() => follow(from, to)}
                      >
                        <X />
                      </button>
                    </div>
                  ))
                ) : (
                  <p>
                    Choose a destination and select Notify me to follow a route.
                  </p>
                )}
                <h3>Updates</h3>
                {!inbox.length ? (
                  <p>You’re all caught up.</p>
                ) : (
                  inbox.map((a, i) => (
                    <button
                      className="notice"
                      key={i}
                      onClick={() => {
                        if (a.route) {
                          const next = {
                            ...defaults,
                            ...a.route,
                            date: rides[a.ride].date,
                          };
                          edit(next);
                          search(next);
                          apply(all);
                          go(false);
                        }
                        open(rides.find((r) => r.id === a.ride));
                      }}
                    >
                      {a.text}
                      <ArrowRight />
                    </button>
                  ))
                )}
              </>
            )}
            {modal === "My profile" && (
              <>
                <Person p={me} completed={completedByDriver.get(id) ?? 0} />
                {me.passengerReviewCount > 0 && (
                  <p>
                    <Star size={16} /> {me.passengerRating}/5 as a passenger ·{" "}
                    {me.passengerReviewCount}{" "}
                    {me.passengerReviewCount === 1 ? "rating" : "ratings"}
                  </p>
                )}
                <p>
                  {room
                    ? "Sample profile · Two-person demo"
                    : account
                      ? account.email +
                        (local ? " · Local test account" : " · Email verified")
                      : "RSET · Demo student account"}
                </p>
                <button
                  className="border"
                  style={{ marginBottom: 20 }}
                  onClick={logout}
                >
                  {account && !room ? "Log out" : "Exit demo"}
                </button>
                <form
                  onSubmit={(e) => {
                    const v = formData(e);
                    localStorage[
                      (room
                        ? "rehearsalContact"
                        : account
                          ? "collegeContact"
                          : "contact") + id
                    ] = v.contact;
                    notify("Saved on this device");
                  }}
                >
                  <label>
                    Emergency contact (stored on this device)
                    <input
                      name="contact"
                      type="tel"
                      pattern="[+0-9 ]{7,16}"
                      defaultValue={
                        localStorage[
                          (room
                            ? "rehearsalContact"
                            : account
                              ? "collegeContact"
                              : "contact") + id
                        ]
                      }
                    />
                  </label>
                  <button className="border">Save contact</button>
                </form>
                {!account && (
                  <>
                    <h3>Switch demo account</h3>
                    {people.map((p, i) => (
                      <button
                        className="notice"
                        key={i}
                        onClick={() => switchTo(i)}
                      >
                        {p.name}
                        {id === i && <Check />}
                      </button>
                    ))}
                    <button
                      className="primary full"
                      onClick={() => show("Create demo profile")}
                    >
                      Create demo profile
                    </button>
                  </>
                )}
              </>
            )}
            {modal === "Create demo profile" && (
              <form
                onSubmit={async (e) => {
                  const v = formData(e);
                  if (!v.name.trim() || !v.dept.trim())
                    return notify("Complete all fields");
                  if (people.some((p) => p.email === v.email.toLowerCase()))
                    return notify("Email already registered");
                  if (
                    await save(
                      (d) =>
                        d.people.push({
                          ...v,
                          email: v.email.toLowerCase(),
                          women: !!v.women,
                        }),
                      "Demo profile created",
                    )
                  ) {
                    sessionStorage.user = people.length;
                    user(people.length);
                    go(false);
                  }
                }}
              >
                <p>
                  Use sample details only. College verification is simulated.
                  All profiles are shared for this demo.
                </p>
                <label>
                  Name
                  <input required maxLength="30" name="name" />
                </label>
                <label>
                  Campus email
                  <input
                    required
                    type="email"
                    pattern=".+@rajagiri[.]edu[.]in"
                    name="email"
                    placeholder="student@rajagiri.edu.in"
                  />
                </label>
                <label>
                  Student ID
                  <input required name="student" maxLength="24" />
                </label>
                <div className="pair">
                  <label>
                    Department
                    <input required name="dept" maxLength="12" />
                  </label>
                  <label>
                    Year
                    <input type="number" name="year" required min="1" max="5" />
                  </label>
                </div>
                <label>
                  <input name="women" type="checkbox" /> I’m a woman
                </label>
                <button className="primary">Create profile</button>
              </form>
            )}
          </Panel>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {msg && (
          <motion.div
            key={msg}
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={settle}
            exit={{ opacity: 0, y: 6, transition: { duration: 0.14 } }}
          >
            {msg}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
function Root() {
  const params = new URLSearchParams(location.search);
  const room = params.get("sandbox");
  if (params.has("rehearsal")) return <Rehearsal />;
  if (room && /^[a-f0-9-]{36}$/.test(room)) {
    const leave = () =>
      parent === window
        ? location.assign("/")
        : parent.postMessage({ room, exit: true }, location.origin);
    return (
      <App
        room={room}
        local
        account={{ id: Number(params.get("role") === "1") }}
        logout={leave}
        expired={leave}
      />
    );
  }
  return <Access App={App} />;
}
createRoot(document.getElementById("root")).render(
  <MotionConfig reducedMotion="user">
    <Root />
  </MotionConfig>,
);
