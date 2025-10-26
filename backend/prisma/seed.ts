import { PrismaClient, VenueType } from "@prisma/client";
import bcrypt from "bcrypt";
const prisma = new PrismaClient();

// ---------- helpers ----------
const fmt = (u: string, w = 1600) => `${u}?auto=format&fit=crop&w=${w}&q=80`;
function take(pool: string[], n: number) {
  const out: string[] = [];
  for (let i = 0; i < n && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}
function pick(pool: string[], n: number, start = 0) {
  return Array.from({ length: n }, (_, i) => pool[(start + i) % pool.length]);
}

// ---------- curated image pools (Unsplash CDN) ----------
// EXTERIORS (unique across venues)
const confExteriorPool = [
  "https://images.unsplash.com/photo-1529429612779-c8e40ef2f36e",
  "https://images.unsplash.com/photo-1466534111027-1d9b9a953f23",
  "https://images.unsplash.com/photo-1509395176047-4a66953fd231",
  "https://images.unsplash.com/photo-1501183638710-841dd1904471",
  "https://images.unsplash.com/photo-1502877338535-766e1452684a",
  "https://images.unsplash.com/photo-1479839672679-a46483c0e7c8",
  "https://images.unsplash.com/photo-1494526585095-c41746248156",
  "https://images.unsplash.com/photo-1526045478516-99145907023c",
  "https://images.unsplash.com/photo-1481026469463-66327c86e544",
  "https://images.unsplash.com/photo-1517673132405-b8f39aa39b9b",
  "https://images.unsplash.com/photo-1505394033641-40c6ad1178d7",
  "https://images.unsplash.com/photo-1487956382158-bb926046304a",
  "https://images.unsplash.com/photo-1519710164239-da123dc03ef4",
  "https://images.unsplash.com/photo-1482192505345-5655af888cc4",
  "https://images.unsplash.com/photo-1529428459416-6d74e0f8f0c5",
  "https://images.unsplash.com/photo-1526045612212-70caf35c14df",
  "https://images.unsplash.com/photo-1497366216548-37526070297c",
  "https://images.unsplash.com/photo-1522071820081-009f0129c71c",
  "https://images.unsplash.com/photo-1531058020387-3be344556be6",
  "https://images.unsplash.com/photo-1526045612212-70caf35c14df",
];

const sportsExteriorPool = [
  "https://images.unsplash.com/photo-1461896836934-ffe607ba8211",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba",
  "https://images.unsplash.com/photo-1538805060514-97d9cc17730c",
  "https://images.unsplash.com/photo-1522778119026-d647f0596c20",
  "https://images.unsplash.com/photo-1502560111047-cd59a543f8ed",
  "https://images.unsplash.com/photo-1519311965067-36d3e5f7e0ad",
  "https://images.unsplash.com/photo-1554260570-9140fd3b7616",
  "https://images.unsplash.com/photo-1546519638-68e109498ffc",
  "https://images.unsplash.com/photo-1517832207067-4db24a2ae47c",
  "https://images.unsplash.com/photo-1508609349937-5ec4ae374ebf",
  "https://images.unsplash.com/photo-1560272564-c83b66b1ad12",
  "https://images.unsplash.com/photo-1555967522-37949fc21dcb",
  "https://images.unsplash.com/photo-1517649763962-0c623066013b",
  "https://images.unsplash.com/photo-1521417531058-94bf3d6b2a18",
  "https://images.unsplash.com/photo-1515523110800-9415d13b84a1",
  "https://images.unsplash.com/photo-1517836357463-d25dfeac3438",
  "https://images.unsplash.com/photo-1534158914592-062992fbe900",
  "https://images.unsplash.com/photo-1511295742368-ef54d2f5f7bd",
  "https://images.unsplash.com/photo-1518098268026-4e89f1a2cd8e",
  "https://images.unsplash.com/photo-1501436513145-30f24e19fcc8",
];

// ROOM INTERIORS (suggestive; we try to avoid repeats across rooms/events by taking first)
const confInteriorPool: string[] = [
  "https://images.unsplash.com/photo-1557804506-669a67965ba0",
  "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4",
  "https://images.unsplash.com/photo-1521587760476-6c12a4b040da",
  "https://images.unsplash.com/photo-1524758631624-e2822e304c36",
  "https://images.unsplash.com/photo-1542744173-8e7e53415bb0",
  "https://images.unsplash.com/photo-1551836022-d5d88e9218df",
  "https://images.unsplash.com/photo-1497366216548-37526070297c",
  "https://images.unsplash.com/photo-1521737604893-d14cc237f11d",
  "https://images.unsplash.com/photo-1531058020387-3be344556be6",
  "https://images.unsplash.com/photo-1522071820081-009f0129c71c",
  "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b",
  "https://images.unsplash.com/photo-1515165562835-c3b8b5d9b1a0",
  "https://images.unsplash.com/photo-1504384308090-c894fdcc538d",
  "https://images.unsplash.com/photo-1508997449629-303059a039c0",
  "https://images.unsplash.com/photo-1527980965255-d3b416303d12",
  "https://images.unsplash.com/photo-1542744173-05336fcc7ad4",
  "https://images.unsplash.com/photo-1541560052-77ec1bbc09ec",
  "https://images.unsplash.com/photo-1545239351-1141bd82e8a6",
  "https://images.unsplash.com/photo-1543269865-cbf427effbad",
  "https://images.unsplash.com/photo-1583124057398-55fd8f9f6fbe",
];

const footballInteriorPool: string[] = [
  "https://images.unsplash.com/photo-1518098268026-4e89f1a2cd8e",
  "https://images.unsplash.com/photo-1501436513145-30f24e19fcc8",
  "https://images.unsplash.com/photo-1511295742368-ef54d2f5f7bd",
  "https://images.unsplash.com/photo-1508609349937-5ec4ae374ebf",
  "https://images.unsplash.com/photo-1555967522-37949fc21dcb",
  "https://images.unsplash.com/photo-1517832207067-4db24a2ae47c",
  "https://images.unsplash.com/photo-1554260570-9140fd3b7616",
  "https://images.unsplash.com/photo-1519311965067-36d3e5f7e0ad",
];

const basketballInteriorPool: string[] = [
  "https://images.unsplash.com/photo-1517649763962-0c623066013b",
  "https://images.unsplash.com/photo-1546519638-68e109498ffc",
  "https://images.unsplash.com/photo-1517836357463-d25dfeac3438",
  "https://images.unsplash.com/photo-1534158914592-062992fbe900",
  "https://images.unsplash.com/photo-1515523110800-9415d13b84a1",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba",
  "https://images.unsplash.com/photo-1554260570-9140fd3b7616",
  "https://images.unsplash.com/photo-1517832207067-4db24a2ae47c",
];

const tennisInteriorPool: string[] = [
  "https://images.unsplash.com/photo-1521417531058-94bf3d6b2a18",
  "https://images.unsplash.com/photo-1506126613408-eca07ce68773",
  "https://images.unsplash.com/photo-1562774053-701939374585",
  "https://images.unsplash.com/photo-1517336714731-489689fd1ca8",
  "https://images.unsplash.com/photo-1530863138120-70d974b5f3f1",
  "https://images.unsplash.com/photo-1519741497674-611481863552",
];

const swimmingInteriorPool: string[] = [
  "https://images.unsplash.com/photo-1506126613408-eca07ce68773",
  "https://images.unsplash.com/photo-1519311965067-36d3e5f7e0ad",
  "https://images.unsplash.com/photo-1517832207067-4db24a2ae47c",
  "https://images.unsplash.com/photo-1496317899792-9d7dbcd928a1",
  "https://images.unsplash.com/photo-1534158914592-062992fbe900",
  "https://images.unsplash.com/photo-1554260570-9140fd3b7616",
];

const volleyballInteriorPool: string[] = [
  "https://images.unsplash.com/photo-1518611012118-696072aa579a",
  "https://images.unsplash.com/photo-1534158914592-062992fbe900",
  "https://images.unsplash.com/photo-1517649763962-0c623066013b",
  "https://images.unsplash.com/photo-1515523110800-9415d13b84a1",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba",
  "https://images.unsplash.com/photo-1554260570-9140fd3b7616",
];

const multiInteriorPool: string[] = [
  "https://images.unsplash.com/photo-1515523110800-9415d13b84a1",
  "https://images.unsplash.com/photo-1517649763962-0c623066013b",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba",
  "https://images.unsplash.com/photo-1554260570-9140fd3b7616",
  "https://images.unsplash.com/photo-1534158914592-062992fbe900",
  "https://images.unsplash.com/photo-1508609349937-5ec4ae374ebf",
];

// EVENT INTERIORS (SEPARATE POOLS – distinct from room pools; 2 per event)
const confEventPool: string[] = [
  "https://images.unsplash.com/photo-1511578314322-379afb476865", // keynote stage
  "https://images.unsplash.com/photo-1519389950473-47ba0277781c", // audience seats
  "https://images.unsplash.com/photo-1522199710521-72d69614c702", // workshop tables
  "https://images.unsplash.com/photo-1503428593586-e225b39bddfe", // expo aisle
  "https://images.unsplash.com/photo-1498050108023-c5249f4df085", // tech talk vibe
  "https://images.unsplash.com/photo-1551836022-4a9b1d1d3a2b",   // theatre close
];

const footballEventPool: string[] = [
  "https://images.unsplash.com/photo-1517649763962-0c623066013b", // training hall alt
  "https://images.unsplash.com/photo-1518098268026-4e89f1a2cd8e",
  "https://images.unsplash.com/photo-1511295742368-ef54d2f5f7bd",
  "https://images.unsplash.com/photo-1501436513145-30f24e19fcc8",
  "https://images.unsplash.com/photo-1555967522-37949fc21dcb",
  "https://images.unsplash.com/photo-1508609349937-5ec4ae374ebf",
];

const basketballEventPool: string[] = [
  "https://images.unsplash.com/photo-1546519638-68e109498ffc", // hoop close
  "https://images.unsplash.com/photo-1517836357463-d25dfeac3438",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba",
  "https://images.unsplash.com/photo-1534158914592-062992fbe900",
  "https://images.unsplash.com/photo-1515523110800-9415d13b84a1",
  "https://images.unsplash.com/photo-1554260570-9140fd3b7616",
];

const tennisEventPool: string[] = [
  "https://images.unsplash.com/photo-1517336714731-489689fd1ca8",
  "https://images.unsplash.com/photo-1521417531058-94bf3d6b2a18",
  "https://images.unsplash.com/photo-1506126613408-eca07ce68773",
  "https://images.unsplash.com/photo-1562774053-701939374585",
];

const swimmingEventPool: string[] = [
  "https://images.unsplash.com/photo-1519311965067-36d3e5f7e0ad",
  "https://images.unsplash.com/photo-1496317899792-9d7dbcd928a1",
  "https://images.unsplash.com/photo-1517832207067-4db24a2ae47c",
  "https://images.unsplash.com/photo-1506126613408-eca07ce68773",
];

const volleyballEventPool: string[] = [
  "https://images.unsplash.com/photo-1518611012118-696072aa579a",
  "https://images.unsplash.com/photo-1534158914592-062992fbe900",
  "https://images.unsplash.com/photo-1515523110800-9415d13b84a1",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba",
];

const multiEventPool: string[] = [
  "https://images.unsplash.com/photo-1515523110800-9415d13b84a1",
  "https://images.unsplash.com/photo-1517649763962-0c623066013b",
  "https://images.unsplash.com/photo-1519681393784-d120267933ba",
  "https://images.unsplash.com/photo-1554260570-9140fd3b7616",
];

// ---------- data ----------
type Sport = "FOOTBALL" | "BASKETBALL" | "VOLLEYBALL" | "SWIMMING" | "TENNIS" | "MULTI" | null;

const VENUES: Array<{
  name: string;
  type: VenueType;
  sport: Sport;
  address: string;
  description: string;
  roomNames: [string, string];
}> = [
  { name: "Riverside Convention Center", type: "CONFERENCE", sport: null, address: "12 River St, Brookfield", description: "Modern waterfront convention center with full AV support.", roomNames: ["Grand Ballroom", "Breakout A"] },
  { name: "Stonebridge Arena",           type: "SPORTS",     sport: "BASKETBALL", address: "1 Arena Way, Stonebridge", description: "Indoor arena configured for basketball and indoor games.", roomNames: ["Court 1", "Court 2"] },
  { name: "Harborview Pavilion",         type: "CONFERENCE", sport: null, address: "45 Pier Ave, Harborview",  description: "Glass-fronted pavilion overlooking the marina.", roomNames: ["Harbor Hall", "Workshop Room"] },
  { name: "Summit Court Arena",          type: "SPORTS",     sport: "BASKETBALL", address: "88 Summit Blvd, Crest City", description: "Training courts and gym for team practices.", roomNames: ["Training Court", "Practice Court"] },
  { name: "Skyline Forum",               type: "CONFERENCE", sport: null, address: "300 Skyline Rd, Metro Heights", description: "Top-floor forum with skyline views and flexible seating.", roomNames: ["Forum A", "Forum B"] },
  { name: "Lakeside Sports Complex",     type: "SPORTS",     sport: "FOOTBALL", address: "200 Lake Loop, Northshore", description: "Multi-pitch complex for football training and club matches.", roomNames: ["Pitch A", "Pitch B"] },
  { name: "Grand Oak Hall",              type: "CONFERENCE", sport: null, address: "17 Oak Lane, Oldtown",      description: "Warm oak-paneled halls for talks and workshops.", roomNames: ["Oak Hall", "Maple Room"] },
  { name: "Aurora Expo Hall",            type: "CONFERENCE", sport: null, address: "9 Aurora Dr, Midtown",      description: "Expansive expo floor for demos and exhibitions.", roomNames: ["Expo Floor", "Briefing Room"] },
  { name: "Cedar Park Arena",            type: "SPORTS",     sport: "VOLLEYBALL", address: "51 Cedar Ave, Westgate",    description: "Community arena with indoor volleyball courts.", roomNames: ["Court A", "Court B"] },
  { name: "Crescent City Aquatics Center", type: "SPORTS",   sport: "SWIMMING", address: "77 Crescent Ave, Crescent City", description: "Aquatics center with competition lanes and seating.", roomNames: ["Main Pool", "Training Pool"] },
];

// map sport → room pools / event pools
function sportRoomPool(s: Sport) {
  switch (s) {
    case "FOOTBALL":   return footballInteriorPool;
    case "BASKETBALL": return basketballInteriorPool;
    case "TENNIS":     return tennisInteriorPool;
    case "SWIMMING":   return swimmingInteriorPool;
    case "VOLLEYBALL": return volleyballInteriorPool;
    case "MULTI":
    default:           return multiInteriorPool;
  }
}
function sportEventPool(s: Sport) {
  switch (s) {
    case "FOOTBALL":   return footballEventPool;
    case "BASKETBALL": return basketballEventPool;
    case "TENNIS":     return tennisEventPool;
    case "SWIMMING":   return swimmingEventPool;
    case "VOLLEYBALL": return volleyballEventPool;
    case "MULTI":
    default:           return multiEventPool;
  }
}

async function main() {
  // clean DB
  await prisma.$transaction([
    prisma.image.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.event.deleteMany(),
    prisma.room.deleteMany(),
    prisma.venue.deleteMany(),
    prisma.tag.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  // admin
  const admin = await prisma.user.create({
    data: { email: "demo@user.com", name: "Demo User", role: "ADMIN", password: await bcrypt.hash("demo123", 10) },
  });

  // tags
  await prisma.tag.createMany({
    data: [
      { name: "Tech" }, { name: "Workshop" }, { name: "Meetup" }, { name: "Community" },
      { name: "Football" }, { name: "Basketball" }, { name: "Tennis" }, { name: "Swimming" }, { name: "Volleyball" }, { name: "Fitness" },
    ],
    skipDuplicates: true,
  });
  const tags = await prisma.tag.findMany();

  for (const v of VENUES) {
    const venue = await prisma.venue.create({
      data: { name: v.name, type: v.type, address: v.address, description: v.description },
    });

    // --- EXTERIORS (unique per venue) ---
    const exts = v.type === "SPORTS" ? take(sportsExteriorPool, 4) : take(confExteriorPool, 4);
    await prisma.image.createMany({
      data: exts.map((u, i) => ({ url: fmt(u, 1600), alt: `${venue.name} exterior ${i + 1}`, venueId: venue.id })),
    });

    // --- ROOMS (suggestive interiors, prefer no repeats by taking) ---
    const roomA = await prisma.room.create({
      data: { venueId: venue.id, name: v.roomNames[0], capacity: v.type === "SPORTS" ? 36 : 220 },
    });
    const roomB = await prisma.room.create({
      data: { venueId: venue.id, name: v.roomNames[1], capacity: v.type === "SPORTS" ? 28 : 140 },
    });

    if (v.type === "SPORTS") {
      const pool = sportRoomPool(v.sport);
      const aImgs = take(pool, 4);
      const bImgs = take(pool, 4);
      const a = aImgs.length === 4 ? aImgs : pick(multiInteriorPool, 4);
      const b = bImgs.length === 4 ? bImgs : pick(multiInteriorPool, 4, 4);
      await prisma.image.createMany({
        data: [
          ...a.map((u, i) => ({ url: fmt(u, 1400), alt: `${roomA.name} interior ${i + 1}`, roomId: roomA.id })),
          ...b.map((u, i) => ({ url: fmt(u, 1400), alt: `${roomB.name} interior ${i + 1}`, roomId: roomB.id })),
        ],
      });
    } else {
      const aImgs = take(confInteriorPool, 4);
      const bImgs = take(confInteriorPool, 4);
      const a = aImgs.length === 4 ? aImgs : pick(confInteriorPool, 4);
      const b = bImgs.length === 4 ? bImgs : pick(confInteriorPool, 4, 4);
      await prisma.image.createMany({
        data: [
          ...a.map((u, i) => ({ url: fmt(u, 1400), alt: `${roomA.name} interior ${i + 1}`, roomId: roomA.id })),
          ...b.map((u, i) => ({ url: fmt(u, 1400), alt: `${roomB.name} interior ${i + 1}`, roomId: roomB.id })),
        ],
      });
    }

    // --- Sample EVENT (2 images from dedicated event pools) ---
    const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

    const eventTags: { id: string }[] = [];
    if (v.type === "SPORTS") {
      const t1 = tags.find(t => t.name === (v.sport || "Fitness"));
      const t2 = tags.find(t => t.name === "Fitness");
      if (t1) eventTags.push({ id: t1.id });
      if (t2) eventTags.push({ id: t2.id });
    } else {
      const t1 = tags.find(t => t.name === "Tech");
      const t2 = tags.find(t => t.name === "Workshop");
      if (t1) eventTags.push({ id: t1.id });
      if (t2) eventTags.push({ id: t2.id });
    }

    const event = await prisma.event.create({
      data: {
        title: v.type === "SPORTS" ? `Training @ ${roomA.name}` : `Talk @ ${roomA.name}`,
        description: `Auto-seeded ${v.type === "SPORTS" ? "sports" : "conference"} event at ${venue.name}.`,
        roomId: roomA.id,
        startsAt: start,
        endsAt: end,
        tags: { connect: eventTags },
      },
    });

    // pull 2 images from EVENT-ONLY pool (distinct from room pools)
    let evPool = v.type === "SPORTS" ? sportEventPool(v.sport) : confEventPool;
    // Prefer to take() (no repeats across events). If pool gets short, fall back with pick().
    let imgs = take(evPool, 2);
    if (imgs.length < 2) imgs = [...imgs, ...pick(evPool, 2 - imgs.length)];

    await prisma.image.createMany({
      data: imgs.map((u, i) => ({ url: fmt(u, 1400), alt: `${event.title} ${i + 1}`, eventId: event.id })),
    });

    // (optional) a small booking so UI has data
    await prisma.booking.create({
      data: { userId: admin.id, eventId: event.id, quantity: 2, status: "CONFIRMED" },
    });
  }
  // in prisma/seed.ts
await prisma.user.upsert({
  where: { email: "admin@example.com" },
  update: {},
  create: { email: "admin@example.com", password: "<hashed>", name: "Admin", role: "ADMIN" },
});
await prisma.user.upsert({
  where: { email: "user@example.com" },
  update: {},
  create: { email: "user@example.com", password: "<hashed>", name: "User", role: "USER" },
});


  console.log("✅ Seeded: 10 venues, 2 rooms each, unique exteriors, suggestive room interiors, and 2 event images from separate pools.");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(async () => prisma.$disconnect());
