// Provisional sandbox values in whole game units.
const existingArt = new Set([
  ...Array.from({ length: 10 }, (_, i) => "B" + i),
  "B16",
  ...Array.from({ length: 10 }, (_, i) => "P" + i),
  "P13",
  "P16",
  ...Array.from({ length: 19 }, (_, i) => "V" + i),
  "V24",
  "V25",
  "V26",
  "V27",
  "V28",
  "V29",
  "V30",
]);

export const businesses = [
  ["Grocery Store", 4200, 52, 30, 5, "Baskets", 3, "Retail"],
  ["Coffee Shop", 6800, 85, 51, 8, "Cups", 5, "Hospitality"],
  ["Clothing Store", 13000, 164, 99, 10, "Seasonal orders", 8, "Retail"],
  ["Restaurant", 26000, 354, 236, 12, "Table covers", 6, "Hospitality"],
  ["Supermarket", 53000, 680, 436, 14, "Checkout lanes", 4, "Retail"],
  ["Bank", 105000, 1110, 649, 17, "Service contracts", 2, "Finance"],
  ["Logistics Company", 215000, 2920, 1950, 18, "Freight routes", 9, "Logistics"],
  ["Tech Company", 410000, 4250, 2450, 20, "Licences", 7, "Technology"],
  ["eSports Arena", 760000, 9000, 5600, 21, "Tournament tickets", 11, "Entertainment"],
  ["Shopping Mall", 1500000, 15100, 8550, 22, "Retail concessions", 5, "Real Estate"],
  ["Pharmacy & Clinic", 38000, 490, 290, 13, "Prescriptions", 3, "Healthcare"],
  ["Auto Dealership", 82000, 980, 610, 15, "Showroom sales", 6, "Automotive"],
  ["Boutique Hotel", 320000, 3750, 2280, 19, "Room nights", 7, "Hospitality"],
  ["Textile Factory", 540000, 6200, 3850, 20, "Export shipments", 8, "Manufacturing"],
  ["Solar Power Plant", 1150000, 12400, 7100, 21, "Megawatt contracts", 4, "Energy"],
  ["FinTech Digital Bank", 2400000, 25500, 14200, 23, "Payment volume", 5, "Finance"],
  ["Private Airline", 4800000, 52000, 31000, 24, "Charter flights", 9, "Aviation"],
  ["Satellite & Space Corp", 9500000, 98000, 55000, 26, "Orbital launches", 10, "Aerospace"],
].map(([name, price, gross, cost, share, driver, risk, category], i) => {
  const id = "B" + i;
  return {
    id,
    name,
    category,
    price,
    gross: gross / 5,
    cost: cost / 5,
    share,
    driver,
    risk,
    kind: "Business",
    image: existingArt.has(id) ? id : "",
  };
});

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
  [
    "Clifton Penthouse",
    "Apartments",
    "Clifton Block 2",
    "4,200 ft² · 4 beds",
    285000,
    1040,
    210,
    "Ocean-view duplex penthouse with terrace",
  ],
  [
    "Port Logistics Hub",
    "Industrial",
    "Port Qasim",
    "12,000 ft² · depot",
    165000,
    640,
    145,
    "Bonded freight warehouse with loading bays",
  ],
  [
    "Tech Park Suite",
    "Commercial Properties",
    "Shahrah-e-Faisal",
    "6,500 ft² · floor",
    240000,
    920,
    190,
    "Enterprise office floor with fiber backbone",
  ],
  [
    "Bahria Farmhouse",
    "Luxury Houses",
    "Superhighway",
    "4 kanal · 6 beds",
    420000,
    1520,
    290,
    "Gated orchard estate with guest pavilion",
  ],
  [
    "Hawksbay Beach Villa",
    "Luxury Houses",
    "Hawksbay Coast",
    "2 kanal · private cove",
    780000,
    2820,
    540,
    "Seafront glass villa with private jetty",
  ],
  [
    "Tariq Retail Arcade",
    "Commercial Properties",
    "Tariq Road",
    "8,000 ft² · 6 shops",
    390000,
    1460,
    310,
    "High-footfall retail plaza with frontage",
  ],
  [
    "Skyline Crown Penthouse",
    "Luxury Houses",
    "Marine Promenade",
    "6,800 ft² · helipad",
    1250000,
    4500,
    850,
    "Full-floor sky residence with private lift",
  ],
  [
    "Emerald Financial Tower",
    "Skyscrapers",
    "Financial District",
    "24 floors · HQ",
    3200000,
    11800,
    2300,
    "Landmark corporate tower with sky lobby",
  ],
].map(([name, category, area, size, price, rent, cost, desc], i) => {
  const id = "P" + i;
  return {
    name,
    category,
    area,
    size,
    price,
    rent: rent / 5,
    cost: cost / 5,
    share: Math.min(20, 10 + Math.floor(i / 2)),
    desc,
    kind: "Property",
    id,
    image: existingArt.has(id) ? id : "",
  };
});

export function taxRate(a) {
  if (!a) return { business: 0, property: 0, maintenance: 0 };
  if (a.kind === "Business") {
    return {
      business: Math.max(10, Math.round(a.price * 0.012)),
      property: 0,
      maintenance: 0,
    };
  }
  if (a.kind === "Property") {
    return {
      business: 0,
      property: Math.max(10, Math.round(a.price * 0.01)),
      maintenance: Math.max(10, Math.round(a.price * 0.012)),
    };
  }
  return { business: 0, property: 0, maintenance: 0 };
}

export const vehicles = [
  ["Suzuki Mehran VX", 4500, "796 cc", "Discontinued", "Budget Cars"],
  ["Suzuki Alto VXR", 12500, "658 cc", "Dealer stock", "Budget Cars"],
  ["Suzuki Cultus VXL", 18100, "998 cc", "Dealer stock", "Budget Cars"],
  ["Suzuki Wagon R VXR", 12300, "998 cc", "Used", "Budget Cars"],
  ["Suzuki Bolan VX", 9800, "796 cc", "Discontinued", "Budget Cars"],
  ["Suzuki Ravi Pickup", 10600, "796 cc", "Used", "Budget Cars"],
  ["Toyota Corolla Altis 1.6", 33400, "1.6 L", "Dealer stock", "Standard Cars"],
  ["Honda City 1.2 LS", 28000, "1,199 cc", "Dealer stock", "Standard Cars"],
  ["Suzuki Swift GL", 26000, "1,197 cc", "Dealer stock", "Standard Cars"],
  ["BMW 330i Sedan", 112000, "2.0 L · 255 hp", "Dealer stock", "Premium Cars"],
  ["BMW 740i Sedan", 331000, "3.0 L", "Dealer stock", "Luxury Cars"],
  ["Honda CD 70 Standard", 1200, "72 cc", "Dealer stock", "Motorcycles"],
  ["Honda CG 125 Standard", 1900, "125 cc class", "Dealer stock", "Motorcycles"],
  ["Honda CB 150F Standard", 3800, "150 cc class", "Dealer stock", "Motorcycles"],
  [
    "Yamaha YBR 125 Standard",
    3100,
    "125 cc class",
    "Used · local assembly ended",
    "Motorcycles",
  ],
  ["Suzuki GD 110S Standard", 2500, "113 cc", "Dealer stock", "Motorcycles"],
  ["Suzuki GS 150 Standard", 3300, "150 cc class", "Dealer stock", "Motorcycles"],
  [
    "Cessna Skyhawk 172S",
    950000,
    "4 seats · 124 kt max cruise",
    "Dealer stock",
    "Airplanes",
  ],
  ["Kia Sportage AWD", 54000, "2.0 L · Panoramic", "Dealer stock", "SUVs"],
  ["Honda Civic RS Turbo", 58000, "1.5 L Turbo · 176 hp", "Dealer stock", "Standard Cars"],
  ["Hyundai Sonata 2.5", 62000, "2.5 L · Executive", "Dealer stock", "Premium Cars"],
  ["Toyota Fortuner Sigma 4", 98000, "2.8 L Diesel · 4x4", "Dealer stock", "SUVs"],
  ["Kawasaki Ninja ZX-6R", 24000, "636 cc · Inline-4", "Import stock", "Motorcycles"],
  ["Ducati Panigale V4", 48000, "1,103 cc · 214 hp", "Import stock", "Motorcycles"],
  ["Mercedes-Benz S580", 410000, "4.0 L V8 Biturbo", "Executive order", "Luxury Cars"],
  ["Porsche 911 Carrera S", 520000, "3.0 L Twin-Turbo · 443 hp", "Showroom order", "Sports Cars"],
  ["Lamborghini Huracán EVO", 890000, "5.2 L V10 · 631 hp", "Bespoke allocation", "Supercars"],
  ["Rolls-Royce Ghost", 1450000, "6.75 L V12 · Bespoke", "Chauffeur spec", "Luxury Cars"],
  ["Bell 407GXi Helicopter", 2600000, "7 seats · VIP Rotorcraft", "Hangar delivery", "Helicopters"],
  ["Azimut 68 Flybridge Yacht", 3900000, "68 ft · 4 cabins", "Marina berth", "Yachts"],
  ["Gulfstream G650ER", 8500000, "19 seats · Ultra-long range", "Charter ready", "Private Jets"],
].map(([name, price, desc, status = "Dealer stock", category], i) => {
  const id = "V" + i;
  return {
    id,
    name,
    price,
    desc,
    status,
    category,
    kind: "Vehicle",
    image: existingArt.has(id) ? id : "",
  };
});

export const CUSTOM_SIM_FEE_WC = 500;
export const FREE_EXEC_PACK = { minutes: 15, hours: 2 };

export const sims = [
  {
    name: "Basic SIM",
    id: "S0",
    kind: "SIM",
    price: 500,
    c: "BC",
    desc: "Random 9-digit SIM number assigned automatically",
  },
  {
    name: "Premium SIM",
    id: "S1",
    kind: "SIM",
    price: 5000,
    c: "WC",
    desc: "Priority SIM tier · Custom 9-digit number option (500 WC) & larger packs",
  },
  {
    name: "Executive SIM",
    id: "S2",
    kind: "SIM",
    price: 10000,
    c: "WC",
    desc: "Executive tier · Custom number (500 WC) & Daily Free Pack (15m / 2h)",
  },
];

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
  ["ENG", "Engro Energy · Power Grid", 95],
  ["HAB", "Habib Capital · Banking", 160],
  ["ORB", "Orbit · Compute token", 245],
  ["ZED", "Zed · Payments token", 66],
  ["LUM", "Lumen · Storage token", 110],
  ["AUR", "Aura · AI Cloud token", 185],
  ["NEX", "Nexus · DeFi token", 88],
].map(([id, name, price], i) => ({ id, name, price, c: i < 5 ? "WC" : "BC" }));

export function upgrade(a, l) {
  return {
    price: l < 3 ? Math.ceil(a.price * l * 0.04) : l - 2,
    c: l < 3 ? "WC" : "BE",
    minutes: 10 * l * l,
  };
}
