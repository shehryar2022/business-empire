// Provisional sandbox values in whole game units.
export const businesses = [
  ["Grocery Store", 4200, 52, 30, 5, "Baskets", 3],
  ["Coffee Shop", 6800, 85, 51, 8, "Cups", 5],
  ["Clothing Store", 13000, 164, 99, 10, "Seasonal orders", 8],
  ["Restaurant", 26000, 354, 236, 12, "Table covers", 6],
  ["Supermarket", 53000, 680, 436, 14, "Checkout lanes", 4],
  ["Bank", 105000, 1110, 649, 17, "Service contracts", 2],
  ["Logistics Company", 215000, 2920, 1950, 18, "Freight routes", 9],
  ["Tech Company", 410000, 4250, 2450, 20, "Licences", 7],
  ["eSports Arena", 760000, 9000, 5600, 21, "Tournament tickets", 11],
  ["Shopping Mall", 1500000, 15100, 8550, 22, "Retail concessions", 5],
].map(([name, price, gross, cost, share, driver, risk], i) => ({
  id: "B" + i,
  name,
  price,
  gross: gross / 5,
  cost: cost / 5,
  share,
  driver,
  risk,
  kind: "Business",
  image: "B" + i,
}));
export const houses = [
  [
    "Gali Cottage",
    "Budget Houses",
    "Noor Lane",
    "2 marla · 1 bed",
    5700,
    19,
    4,
    "Exposed brick starter home",
  ],
  [
    "Safa Terrace",
    "Budget Houses",
    "Old Town",
    "3 marla · 2 beds",
    9500,
    33,
    6,
    "Compact gated city home",
  ],
  [
    "Amal House",
    "Standard Houses",
    "Canal East",
    "4 marla · 3 beds",
    18000,
    64,
    11,
    "Two-storey family house",
  ],
  [
    "Jasmine Court",
    "Standard Houses",
    "Gul Park",
    "6 marla · 4 beds",
    32000,
    115,
    21,
    "Family home with driveway",
  ],
  [
    "Zeen Villa",
    "Premium Houses",
    "Palm Road",
    "10 marla · 4 beds",
    94000,
    324,
    59,
    "Contemporary villa",
  ],
  [
    "Sandstone Manor",
    "Premium Houses",
    "Rose Hills",
    "1 kanal · 5 beds",
    185000,
    628,
    105,
    "Stone facade and private garden",
  ],
  [
    "Lake Estate",
    "Luxury Houses",
    "Lake View",
    "2 kanal · 7 beds",
    610000,
    2160,
    410,
    "Poolside residence",
  ],
  [
    "Vista Heights",
    "Apartments",
    "Marine Drive",
    "950 ft² · 2 beds",
    21500,
    80,
    16,
    "High-rise apartment with balcony",
  ],
  [
    "Capital Plaza",
    "Commercial Properties",
    "Finance Square",
    "3,200 ft² · office",
    135000,
    538,
    120,
    "Glass-fronted commercial space",
  ],
].map(([name, category, area, size, price, rent, cost, desc], i) => ({
  name,
  category,
  area,
  size,
  price,
  rent: rent / 5,
  cost: cost / 5,
  desc,
  kind: "Property",
  id: "P" + i,
  image: "P" + i,
}));
export const vehicles = [
  ["Suzuki Mehran VX", 4500, "796 cc", "Discontinued"],
  ["Suzuki Alto VXR", 12500, "658 cc"],
  ["Suzuki Cultus VXL", 18100, "998 cc"],
  ["Suzuki Wagon R VXR", 12300, "998 cc", "Used"],
  ["Suzuki Bolan VX", 9800, "796 cc", "Discontinued"],
  ["Suzuki Ravi Pickup", 10600, "796 cc", "Used"],
  ["Toyota Corolla Altis 1.6", 33400, "1.6 L"],
  ["Honda City 1.2 LS", 28000, "1,199 cc"],
  ["Suzuki Swift GL", 26000, "1,197 cc"],
  ["BMW 330i Sedan", 112000, "2.0 L · 255 hp"],
  ["BMW 740i Sedan", 331000, "3.0 L"],
  ["Honda CD 70 Standard", 1200, "72 cc"],
  ["Honda CG 125 Standard", 1900, "125 cc class"],
  ["Honda CB 150F Standard", 3800, "150 cc class"],
  [
    "Yamaha YBR 125 Standard",
    3100,
    "125 cc class",
    "Used · local assembly ended",
  ],
  ["Suzuki GD 110S Standard", 2500, "113 cc"],
  ["Suzuki GS 150 Standard", 3300, "150 cc class"],
  ["Cessna Skyhawk 172S", 950000, "4 seats · 124 kt max cruise"],
].map(([name, price, desc, status = "Dealer stock"], i) => ({
  id: "V" + i,
  name,
  price,
  desc,
  status,
  category:
    i < 6
      ? "Budget Cars"
      : i < 9
        ? "Standard Cars"
        : i === 9
          ? "Premium Cars"
          : i === 10
            ? "Luxury Cars"
            : i < 17
              ? "Motorcycles"
              : "Airplanes",
  kind: "Vehicle",
  image: "V" + i,
}));
export const sims = ["Basic", "Premium"].map((s, i) => ({
  name: s + " SIM",
  id: "S" + i,
  kind: "SIM",
  price: [150, 500][i],
}));
export const packs = sims.flatMap((s, i) =>
  ["Daily", "Weekly", "Monthly"].map((d, j) => ({
    id: "D" + i + j,
    sim: s.id,
    kind: "Package",
    name: s.name + " · " + d,
    price: [30, 150, 510][j] * (i + 1),
    days: [1, 7, 30][j],
    minutes: [60, 300, 1200][j] * (i + 1),
  })),
);
export const assets = [
  ...businesses,
  ...houses,
  ...vehicles,
  ...sims,
  ...packs,
];
export const markets = [
  ["KSE", "Kite Solar · Renewable power", 120],
  ["IND", "Indus Freight · Logistics", 75],
  ["RIV", "River Foods · Consumer goods", 44],
  ["ORB", "Orbit · Compute token", 245],
  ["ZED", "Zed · Payments token", 66],
  ["LUM", "Lumen · Storage token", 110],
].map(([id, name, price], i) => ({ id, name, price, c: i < 3 ? "WC" : "BC" }));
export function upgrade(a, l) {
  return {
    price: l < 3 ? Math.ceil(a.price * l * 0.04) : l - 2,
    c: l < 3 ? "WC" : "BE",
    minutes: 10 * l * l,
  };
}
