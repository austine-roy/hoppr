export const places = {
  "RSET Campus": [10.0064, 76.3547],
  "Edappally Metro": [10.025, 76.309],
  Kakkanad: [10.016, 76.342],
  "Vyttila Hub": [9.967, 76.32],
  "Aluva Railway Station": [10.108, 76.356],
  "Ernakulam South": [9.969, 76.291],
  "Lulu Mall": [10.028, 76.308],
  Infopark: [10.011, 76.363],
  Palarivattom: [10.005, 76.303],
  Kaloor: [9.994, 76.291],
  "Kochi Airport": [10.152, 76.397],
  Thrippunithura: [9.95, 76.35],
  "Ernakulam North": [9.991, 76.287],
  "MG Road": [9.983, 76.282],
  "Fort Kochi": [9.966, 76.242],
  CUSAT: [10.043, 76.327],
};
export const campus = Object.keys(places)[0];
export function day(n = 0) {
  return new Date(Date.now() + 19800000 + n * 86400000)
    .toISOString()
    .slice(0, 10);
}
export const initial = {
  people: [
    "Aditya Nair",
    "Arjun Menon",
    "Meera Joseph",
    "Rahul Varghese",
    "Ananya Paul",
    "Kevin Mathew",
  ].map((name, i) => ({
    name,
    img: [75, 32, 44, 11, 68, 52][i],
    dept: ["CSE", "CSE", "ECE", "ME", "IT", "EEE"][i],
    year: [3, 4, 3, 2, 4, 3][i],
    rating: [4.9, 4.9, 4.8, 4.7, 5, 4.9][i],
    women: i === 2 || i === 4,
  })),
  rides: Array.from({ length: 16 }, (_, i) => {
    const k = i % 8;
    return {
      sample: true,
      id: i,
      driver: (k % 5) + 1,
      from: campus,
      to: Object.keys(places)[k + 1],
      date: day(Math.floor(i / 8)),
      time: [
        "15:30",
        "15:45",
        "16:00",
        "16:15",
        "16:30",
        "17:00",
        "17:15",
        "18:00",
      ][k],
      car: [
        "Hyundai i20",
        "Maruti Suzuki Swift",
        "Honda City",
        "Tata Nexon",
        "Volkswagen Polo",
      ][k % 5],
      price: [40, 20, 35, 70, 50, 40, 15, 30][k],
      seats: [3, 2, 1, 3, 2, 3, 1, 2][k],
      women: k === 1,
      via: [
        "Kakkanad",
        "",
        "",
        "Kakkanad",
        "Vyttila Hub",
        "Edappally Metro",
        "",
        "",
      ][k],
      note: "Meet at the main gate, near the security cabin.",
    };
  }),
  requests: [],
  alerts: [],
};
