import { day, initial } from "./data.js";
import { view, change } from "./campus.js";
import { tripAction } from "./trips.js";

// Both roles are fictional. Rooms never use campus credentials or the shared demo database.
const rooms = new Map();
function roomFor(key) {
  for (const [id, room] of rooms)
    if (room.expires < Date.now()) rooms.delete(id);
  if (!rooms.has(key)) {
    if (rooms.size >= 64) throw Error("Too many active demos");
    const data = structuredClone(initial);
    data.people = data.people.slice(0, 2);
    data.rides = [{ ...data.rides[0], date: day() }];
    rooms.set(key, { data, version: 0 });
  }
  const room = rooms.get(key);
  room.expires = Date.now() + 3600000;
  return room;
}
export async function rehearsal(req, res, params) {
  const key = params.get("room"),
    role = params.get("role");
  if (!/^[a-f0-9-]{36}$/.test(key) || !["0", "1"].includes(role)) throw Error();
  const uid = Number(role);
  let command;
  if (req.method === "POST") {
    if (req.headers["content-type"] !== "application/json") throw Error();
    let body = "";
    for await (const part of req) {
      body += part;
      if (body.length > 500000) throw Error();
    }
    command = JSON.parse(body);
  } else if (req.method !== "GET") throw Error();
  const room = roomFor(key);
  const tag = () => '"' + key + "-" + uid + "-" + room.version + '"';
  if (command) {
    if (command.version !== room.version) res.statusCode = 409;
    else {
      const next = structuredClone(room.data);
      if (command.trip) tripAction(next, uid, command.trip);
      else change(next, uid, command.data);
      room.version++;
      room.data = next;
    }
  } else if (req.headers["if-none-match"] === tag()) {
    res.statusCode = 304;
    res.end();
    return;
  }
  res.setHeader("ETag", tag());
  res.end(
    JSON.stringify({ uid, version: room.version, data: view(room.data, uid) }),
  );
}
