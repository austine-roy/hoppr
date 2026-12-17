import Access from "./access";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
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
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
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
function RideMap({ rides, open }) {
  const ref = useRef();
  useEffect(() => {
    const m = L.map(ref.current, {
      zoomAnimation: false,
      scrollWheelZoom: false,
      zoomControl: false,
      attributionControl: false,
    });
    L.control.zoom({ position: "bottomright" }).addTo(m);
    L.control.attribution({ prefix: false, position: "bottomleft" }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(m);
    const bounds = [places[campus]];
    rides.forEach((r) => {
      let p = places[r.to === campus ? r.from : r.to];
      bounds.push(p);
      L.marker(p, {
        icon: L.divIcon({
          className: "pin",
          html: "₹" + Number(r.price),
          iconSize: [51, 30],
          iconAnchor: [25, 34],
        }),
        title: r.to,
      })
        .on("click", () => open(r))
        .addTo(m);
    });
    L.marker(places[campus], {
      icon: L.divIcon({
        className: "pin school",
        html: "RSET",
        iconSize: [57, 30],
      }),
    }).addTo(m);
    const resize = new ResizeObserver(() => {
      m.invalidateSize();
      m.fitBounds(bounds, { animate: false, padding: [44, 65], maxZoom: 14 });
    });
    resize.observe(ref.current);
    return () => {
      resize.disconnect();
      m.remove();
    };
  }, [JSON.stringify(rides)]);
  return <div className="map" ref={ref} />;
}
function Person({ p }) {
  return (
    <div className="row person">
      {p.img ? (
        <img src={"/" + p.img + ".jpg"} />
      ) : (
        <b className="avatar">{p.name[0]}</b>
      )}
      <div>
        <strong>
          {p.name} <BadgeCheck className="verified" size={17} />
        </strong>
        <small>
          {p.rating && (
            <>
              <Star size={14} fill="#ffb41e" stroke="#ffb41e" /> {p.rating}{" "}
              <i>·</i>{" "}
            </>
          )}
          {p.dept} · Year {p.year}
        </small>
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
function App({ local, account, logout, expired }) {
  const [dark, setDark] = state(
    document.documentElement.dataset.theme === "dark",
  );
  const themeLabel = dark ? "Switch to light mode" : "Switch to dark mode";
  function toggleTheme() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("hoppr-theme", theme);
    setDark(!dark);
  }

  const [snapshot, set] = state(null),
    [id, user] = state(account?.id ?? (+sessionStorage.user || 0)),
    [modal, show] = state(""),
    [selected, pick] = state(null),
    [tab, selectTab] = state("All"),
    [mine, page] = state(false),
    [form, edit] = state(defaults),
    [query, search] = state(defaults),
    [filter, apply] = state(all),
    [sort, order] = state("Departure"),
    [qty, count] = state(1),
    [msg, tell] = state(""),
    [offer, plan] = state(defaults),
    [wide, expand] = state(false);
  const timer = useRef(),
    busy = useRef(false);
  function notify(s) {
    tell(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 3500);
  }
  async function sync(body) {
    try {
      const res = await fetch(
        account ? "/api/campus" : "/api/demo",
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...body, uid: account?.id }),
            }
          : {},
      );
      if (res.status === 401 && account) return expired();
      if (!res.ok && res.status !== 409) throw Error();
      const next = await res.json();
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
    let interval = setInterval(() => sync(), 5000);
    const esc = (e) => {
      if (e.key === "Escape") {
        show("");
        expand(false);
      }
    };
    window.addEventListener("keydown", esc);
    return () => {
      clearInterval(interval);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  if (!snapshot) return <center>{msg || "Loading rides…"}</center>;
  const { people, rides, requests, alerts } = snapshot.data,
    me = people[id] || people[0];
  async function save(fn, message, close = true) {
    if (busy.current) return;
    busy.current = true;
    const data = structuredClone(snapshot.data);
    fn(data);
    const ok = await sync({ version: snapshot.version, data });
    busy.current = false;
    if (ok) {
      if (close) show("");
      if (message) notify(message);
    }
    return ok;
  }
  const booking = (r) =>
    requests.find(
      (q) => q.ride === r.id && q.user === id && q.status !== "Cancelled",
    );
  const left = (r) =>
    r.seats -
    requests
      .filter((q) => q.ride === r.id && q.status === "Confirmed")
      .reduce((a, q) => a + q.count, 0);
  const saved = me.saved || [];
  const waiting = (r) =>
    r.driver === id && !r.cancelled
      ? requests.filter((q) => q.ride === r.id && q.status === "Pending").length
      : 0;
  const categories = {
    All: (r) => r.driver === id || booking(r),
    Requests: (r) =>
      waiting(r) > 0 || (!r.cancelled && booking(r)?.status === "Pending"),
    Confirmed: (r) => !r.cancelled && booking(r)?.status === "Confirmed",
    Driving: (r) => r.driver === id && !r.cancelled,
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
  const results = rides
    .filter((r) =>
      mine
        ? categories[tab](r)
        : !r.cancelled &&
          r.date === query.date &&
          left(r) >= query.count &&
          (r.from === query.from ||
            (r.via === query.from && query.to !== r.via)) &&
          (!query.to || r.to === query.to || r.via === query.to) &&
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
  const ride = rides.find((r) => r.id === selected),
    req = ride && booking(ride),
    inbox = alerts.filter((a) => a.user === id);
  const from = ride?.via && ride.via === query.from ? query.from : ride?.from;
  const to = ride?.via && ride.via === query.to ? query.to : ride?.to;
  function open(r) {
    pick(r.id);
    count(Math.min(left(r), query.count));
    show("Ride details");
  }
  function switchTo(i) {
    sessionStorage.user = i;
    user(i);
    show("");
    selectTab("All");
    page(true);
    expand(false);
    notify("Viewing as " + people[i].name);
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
  function card(r, detail = false) {
    const status = r.cancelled
      ? "Cancelled"
      : r.driver === id
        ? "Driving"
        : booking(r)?.status;
    const marked = saved.includes(r.id);
    return (
      <article key={r.id} className={detail ? "detail" : ""}>
        <div className="row">
          <Person p={people[r.driver]} />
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
          {r.women && <span className="tag">Women only</span>}
          <div className="price">
            ₹{r.price}
            <small>per seat</small>
          </div>
        </div>
        {!detail && waiting(r) > 0 && (
          <button className="pending" onClick={() => open(r)}>
            <Bell />
            {waiting(r)} pending request{waiting(r) > 1 ? "s" : ""}{" "}
            <ArrowRight />
          </button>
        )}
        <div className="route row">
          <div>
            <small>
              {time(r.time)}
              {(mine || detail) && " · " + dateLabel(r.date)}
            </small>
            {r.from}
          </div>
          <span className="line">
            <ArrowRight size={18} />
          </span>
          <div>
            <small>{r.via ? "Via " + r.via : "Destination"}</small>
            {r.to}
          </div>
        </div>
        <div className="row bottom">
          <CarFront />
          {r.car}
          <i>·</i>
          <Armchair />
          {seats(left(r))} left
          {!detail && (
            <button
              className="link"
              data-status={status}
              onClick={() => open(r)}
            >
              {status || "View details"} <ArrowRight />
            </button>
          )}
        </div>
      </article>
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
      {local && (
        <div className="localBanner">
          Local test mode · Email verification simulated
        </div>
      )}
      <header>
        <div className="wrap row">
          <button className="logo" onClick={() => go(false)}>
            <svg width="40" height="42" viewBox="0 0 44 44">
              <path
                fill="#ff582d"
                d="M24 42C20 36 7 25 7 17a17 17 0 1134 0q0 9-17 25"
              />
              <circle cx="24" cy="16" r="7" fill="white" />
              <path stroke="white" strokeWidth="3" d="M0 19h15M0 25h18" />
              <path
                stroke="#ff582d"
                strokeWidth="3"
                strokeLinecap="round"
                d="M2 15h8M4 22h8M8 28h7"
              />
            </svg>
            hoppr<span>.</span>
          </button>
          <nav className="row">
            <button className={!mine ? "active" : ""} onClick={() => go(false)}>
              <Search />
              Find a ride
            </button>
            <button className={mine ? "active" : ""} onClick={() => go(true)}>
              <CarFront />
              My rides
            </button>
            {!account && (
              <button className="demoExit" onClick={logout}>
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
            {me.img ? <img src={"/" + me.img + ".jpg"} /> : me.name[0]}
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      {!mine && (
        <>
          <section>
            <div className="wrap">
              <div className="eyebrow">
                <GraduationCap /> RSET · Kakkanad
              </div>
              <h1>
                Find a ride<span>.</span>
              </h1>
              <p>Share your commute with fellow RSET students.</p>
            </div>
          </section>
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
              onClick={() => edit({ ...form, from: form.to, to: form.from })}
            >
              <ArrowLeftRight size={16} />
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
      <main className="wrap">
        <div className="list">
          <div className="row toolbar">
            <h2>{mine ? "My rides" : "Available rides"}</h2>
            <b className="total">{results.length}</b>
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
                  onClick={() => selectTab(k)}
                >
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
          {results.map((r) => card(r))}
          {!results.length && (
            <article>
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
              <button
                className="primary"
                onClick={() => {
                  search(defaults);
                  edit(defaults);
                  apply(all);
                  go(false);
                }}
              >
                Browse today’s rides
              </button>
            </article>
          )}
        </div>
        <aside className={wide ? "wide" : ""}>
          <RideMap rides={results} open={open} />
          <button
            className="float"
            aria-label="Toggle map size"
            onClick={() => expand(!wide)}
          >
            {wide ? <X /> : <Maximize2 />}
          </button>
        </aside>
      </main>
      <footer className="wrap">
        {account ? (
          local ? (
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
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) show("");
          }}
        >
          <div className="dialog" role="dialog" aria-label={modal}>
            <div className="row title">
              <h2>{modal}</h2>
              <button aria-label="Close" onClick={() => show("")}>
                <X />
              </button>
            </div>
            {modal === "Trip chat" &&
              ride &&
              (!ride.cancelled &&
              (ride.driver === id || req?.status === "Confirmed") ? (
                <Chat
                  demo={!account}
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
                  if (await save((d) => d.rides.push(r), "Ride published")) {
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
            {modal === "Ride details" && ride && (
              <>
                {card(ride, true)}
                {ride.via && <p>Via {ride.via}</p>}
                <p>
                  <MapPin /> {ride.note}
                </p>
                <p>
                  <ShieldCheck /> Voluntary cost sharing · Directly with driver
                </p>
                {!ride.cancelled &&
                  (ride.driver === id || req?.status === "Confirmed") && (
                    <div className="trip-actions">
                      <button
                        className="border"
                        onClick={() => show("Trip chat")}
                      >
                        <MessageCircle />
                        Trip chat {ride.messages?.length || ""}
                      </button>
                      <button className="border" onClick={() => calendar(ride)}>
                        <CalendarPlus />
                        Add to calendar
                      </button>
                    </div>
                  )}
                {ride.cancelled ? (
                  <h3>Ride cancelled</h3>
                ) : ride.driver === id ? (
                  <>
                    <h3>Seat requests</h3>
                    {!requests.some((q) => q.ride === ride.id) && (
                      <p>No requests yet</p>
                    )}
                    {requests.map(
                      (q, j) =>
                        q.ride === ride.id && (
                          <div className="request" key={j}>
                            <Person p={people[q.user]} />
                            <p>
                              {q.from} → {q.to}
                            </p>
                            <p>
                              {seats(q.count)} · {q.status}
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
                      {req.status} · {seats(req.count)} · ₹
                      {req.count * ride.price}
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
                    {ride.via && (
                      <p>
                        Your trip · {from} → {to}
                      </p>
                    )}
                    <label>
                      Seats requested
                      <select
                        value={qty}
                        onChange={(e) => count(+e.target.value)}
                      >
                        {numbers(left(ride))}
                      </select>
                    </label>
                    <button
                      className="primary full"
                      disabled={!qty || qty > left(ride)}
                      onClick={() =>
                        save(
                          (d) => {
                            d.requests.push({
                              ride: ride.id,
                              user: id,
                              from,
                              to,
                              count: qty,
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
                      Request {seats(qty)} · ₹{qty * ride.price}
                    </button>
                  </>
                ) : (
                  <p>Fully booked</p>
                )}
                {!ride.cancelled && (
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
            {modal === "Notifications" &&
              (!inbox.length ? (
                <p>You’re all caught up.</p>
              ) : (
                inbox.map((a, i) => (
                  <button
                    className="notice"
                    key={i}
                    onClick={() => open(rides.find((r) => r.id === a.ride))}
                  >
                    {a.text}
                    <ArrowRight />
                  </button>
                ))
              ))}
            {modal === "My profile" && (
              <>
                <Person p={me} />
                <p>
                  {account
                    ? account.email +
                      (local ? " · Local test account" : " · Email verified")
                    : "RSET · Demo student account"}
                </p>
                <button
                  className="border"
                  style={{ marginBottom: 20 }}
                  onClick={logout}
                >
                  {account ? "Log out" : "Exit demo"}
                </button>
                <form
                  onSubmit={(e) => {
                    const v = formData(e);
                    localStorage[
                      (account ? "collegeContact" : "contact") + id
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
                          (account ? "collegeContact" : "contact") + id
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
          </div>
        </div>
      )}
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<Access App={App} />);
