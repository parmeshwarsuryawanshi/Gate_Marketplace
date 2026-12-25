import { addCalendarDays, eventStart, hoursUntil, nextWeekday, upcomingAnnual } from "./dates";
import type {
  Category,
  Host,
  MarketEvent,
  Partner,
  Policy,
  RosterSeed,
  ShowSlot,
  StallType,
  Venue,
} from "./types";

export const STANDARD_POLICY: Policy = {
  id: "standard",
  fullRefundDays: 7,
  halfRefundDays: 3,
  balanceDueHours: 48,
  summary:
    "Full refund 7 or more days before setup. Half of the stall fee you already paid, from 3 days out. Inside 48 hours the host keeps that stall fee. The Gate fee returns only with a full refund.",
};

export const FESTIVAL_POLICY: Policy = {
  id: "festival",
  fullRefundDays: 10,
  halfRefundDays: 5,
  balanceDueHours: 72,
  summary:
    "Festival date. Full refund 10 or more days before setup. Half of the stall fee you already paid, from 5 days out. Inside 72 hours the host keeps that stall fee. The Gate fee returns only with a full refund.",
};

const AMANORA_HOST: Host = {
  id: "host_amanora",
  name: "Amanora Experiences",
  kind: "agency",
  rating: 4.8,
  eventsHosted: 214,
  verified: true,
};

const NYATI_HOST: Host = {
  id: "host_nyati",
  name: "Nyati Estate committee",
  kind: "venue_team",
  rating: 4.6,
  eventsHosted: 18,
  verified: true,
};

const EON_HOST: Host = {
  id: "host_eon",
  name: "EON campus life",
  kind: "venue_team",
  rating: 4.5,
  eventsHosted: 27,
  verified: true,
};

const SEASONS_HOST: Host = {
  id: "host_seasons",
  name: "Season & Co.",
  kind: "agency",
  rating: 4.7,
  eventsHosted: 63,
  verified: true,
};

const AMANORA: Venue = {
  id: "venue_amanora",
  name: "Amanora Mall",
  kind: "mall",
  area: "Hadapsar",
  city: "Pune",
  address: "Amanora Mall, Hadapsar, Pune",
};

const NYATI: Venue = {
  id: "venue_nyati",
  name: "Nyati Estate",
  kind: "society",
  area: "Hadapsar",
  city: "Pune",
  address: "Nyati Estate lawn, Hadapsar, Pune",
};

const EON: Venue = {
  id: "venue_eon",
  name: "EON Free Zone",
  kind: "corporate",
  area: "Kharadi",
  city: "Pune",
  address: "EON Free Zone, Kharadi, Pune",
};

const LAWN: Venue = {
  id: "venue_seasons",
  name: "Seasons Lawn",
  kind: "lawn",
  area: "Kalyani Nagar",
  city: "Pune",
  address: "Seasons Lawn, Kalyani Nagar, Pune",
};

export const PARTNERS: Partner[] = [
  {
    id: "p_dj",
    name: "Nightcurrent",
    roles: ["DJ"],
    city: "Pune",
    feeFrom: 18000,
    blurb: "Atrium and lawn sets. The sound desk travels with them.",
    eventsDone: 86,
  },
  {
    id: "p_garba",
    name: "Rang Sagar",
    roles: ["Garba troupe"],
    city: "Pune",
    feeFrom: 25000,
    blurb: "Navratri troupe with a caller and a small dhol line.",
    eventsDone: 40,
  },
  {
    id: "p_decor",
    name: "Haldi Decor",
    roles: ["Decor"],
    city: "Pune",
    feeFrom: 8000,
    blurb: "Entrance arch, aisle lights, and stall flags.",
    eventsDone: 120,
  },
  {
    id: "p_anchor",
    name: "Mic & Mango",
    roles: ["Anchor"],
    city: "Pune",
    feeFrom: 7000,
    blurb: "Host for society programs and employee melas.",
    eventsDone: 64,
  },
  {
    id: "p_carols",
    name: "December Voices",
    roles: ["Live music"],
    city: "Pune",
    feeFrom: 12000,
    blurb: "Four singers for a Christmas market afternoon.",
    eventsDone: 15,
  },
];

const NAMES = [
  "Suta House",
  "Little Loom",
  "Indigo Rack",
  "Linen Month",
  "Apron Club",
  "Clay & Wick",
  "Paper Kite",
  "Stitch Diary",
  "Noon Jewellery",
  "Copper Leaf",
  "Golddust",
  "Plant Aunty",
  "Pot & Stem",
  "Fern & Pot",
  "Bead Alley",
  "Bangle Row",
  "Scarf Day",
  "The Brownie Tin",
  "Sugar Window",
  "Honeycomb Co.",
  "Cocoa Route",
  "Fudge Counter",
  "Aaji's Jar",
  "Masala Mail",
  "Pickle Post",
  "Chai Basket",
  "Spice Tin",
  "Kitchen Step",
  "Wax Tablet",
  "Green Stair",
  "Batik Bench",
  "Thread Count",
  "Ring Road",
  "Earthen",
  "Truffle Note",
  "Haldi Home",
];

function craft(price: number, quantity: number): StallType {
  return {
    id: "craft",
    code: "A",
    name: "Craft stall",
    size: "3×3 ft",
    price,
    quantity,
    includes: ["1 table", "2 chairs", "1 light"],
    power: false,
    food: false,
    maxPerCategory: 4,
  };
}

function food(price: number, quantity: number, max = 2): StallType {
  return {
    id: "food",
    code: "F",
    name: "Food stall",
    size: "6×3 ft",
    price,
    quantity,
    includes: ["2 tables", "one power point", "water point nearby"],
    power: true,
    food: true,
    maxPerCategory: max,
  };
}

function corner(price: number, quantity: number): StallType {
  return {
    id: "corner",
    code: "C",
    name: "Corner stall",
    size: "3×3 ft, aisle end",
    price,
    quantity,
    includes: ["1 table", "2 chairs", "extra sign space"],
    power: true,
    food: false,
    maxPerCategory: 2,
  };
}

function nightStall(price: number, quantity: number): StallType {
  return {
    id: "night",
    code: "N",
    name: "Night stall",
    size: "3×3 ft",
    price,
    quantity,
    includes: ["1 table", "power until 11:30pm"],
    power: true,
    food: true,
    maxPerCategory: 3,
  };
}

function seats(
  eventKey: string,
  stallTypeId: string,
  code: string,
  categories: Category[],
  cursor: { n: number },
  pending: number,
  balancesIn: boolean,
): RosterSeed[] {
  return categories.map((category, index) => {
    const pendingRow = index >= categories.length - pending;
    const name =
      cursor.n < NAMES.length
        ? NAMES[cursor.n]
        : `${NAMES[cursor.n % NAMES.length]} ${Math.floor(cursor.n / NAMES.length) + 1}`;
    cursor.n += 1;
    return {
      id: `seed-${eventKey}-${code}-${index + 1}`,
      businessName: name,
      category,
      stallTypeId,
      stallNumber: `${code}-${index + 1}`,
      status: pendingRow ? "pending_approval" : "confirmed",
      balancePaid: pendingRow ? false : balancesIn || index % 2 === 0,
    };
  });
}

export function getCatalog(now = new Date()) {
  const saturday = nextWeekday(6, 0, now);
  const nextSaturday = addCalendarDays(saturday, 7);
  const sunday = nextWeekday(0, 0, now);
  const nextSunday = addCalendarDays(sunday, 7);
  const friday = nextWeekday(5, 0, now);
  const laterFriday = nextWeekday(5, 7, now);
  const societySunday = nextWeekday(0, 7, now);
  const christmas = upcomingAnnual(12, 19, now);
  const cursor = { n: 0 };

  const balanceDue = (date: string, start: string, policy: Policy) =>
    hoursUntil(eventStart(date, start), now) <= policy.balanceDueHours;

  const saturdayPaid = balanceDue(saturday, "11:00", STANDARD_POLICY);

  const events: MarketEvent[] = [
    {
      id: `amanora-sat-${saturday}`,
      slug: `amanora-saturday-${saturday}`,
      title: "Saturday Bazaar",
      theme: "weekly",
      summary:
        "The weekly courtyard market. Chocolate, clothes, home shelves, and a busier walk-in crowd after 4.",
      venue: AMANORA,
      host: AMANORA_HOST,
      date: saturday,
      start: "11:00",
      end: "20:00",
      setup: "8:00–10:30",
      teardown: "9:00pm",
      footfall: "About 10,000 people through the courtyard",
      expectedBuyers: 40,
      entryNote:
        "Service gate B, Hadapsar side. Park in P2 — the first two hours are on the host. Food stalls get one power point. No loudspeaker at the stall.",
      rules: [
        "One stall per business.",
        "Packaging and display stay inside your marked feet.",
        "The mall's own shops stay the mall's. Do not put their brands on your stall.",
      ],
      board: [
        "Aisle lights come on at 10:30.",
        "Bring your own extension. The host does not keep spares.",
      ],
      stallTypes: [craft(1800, 20), food(3500, 8), corner(4200, 4)],
      shows: [],
      policy: STANDARD_POLICY,
      series: "amanora-sat",
      seriesLabel: "Every Saturday",
      roster: [
        ...seats(
          `sat-${saturday}`,
          "craft",
          "A",
          [
            "Clothing",
            "Clothing",
            "Clothing",
            "Clothing",
            "Handmade",
            "Handmade",
            "Handmade",
            "Jewellery",
            "Jewellery",
            "Jewellery",
            "Plants",
            "Plants",
            "Accessories",
            "Chocolates",
            "Chocolates",
            "Chocolates",
          ],
          cursor,
          0,
          saturdayPaid,
        ),
        ...seats(
          `sat-${saturday}`,
          "food",
          "F",
          ["Chocolates", "Chocolates", "Home food", "Home food", "Handmade", "Handmade"],
          cursor,
          1,
          saturdayPaid,
        ),
        ...seats(
          `sat-${saturday}`,
          "corner",
          "C",
          ["Clothing", "Jewellery", "Accessories", "Plants"],
          cursor,
          0,
          saturdayPaid,
        ),
      ],
    },
    {
      id: `amanora-sun-${sunday}`,
      slug: `amanora-sunday-${sunday}`,
      title: "Sunday Bazaar",
      theme: "weekly",
      summary: "The same courtyard on Sunday. A little quieter, and the right day when Saturday is full.",
      venue: AMANORA,
      host: AMANORA_HOST,
      date: sunday,
      start: "12:00",
      end: "20:00",
      setup: "9:00–11:30",
      teardown: "9:00pm",
      footfall: "About 7,000 people through the courtyard",
      expectedBuyers: 30,
      entryNote:
        "Service gate B. Sunday setup starts at 9. The food power point is shared with the Saturday plan — one point per food stall.",
      rules: ["One stall per business.", "Sunday teardown is firm. The courtyard resets for the mall night."],
      board: ["A handmade stall is waiting on approval. Craft seats are still open."],
      stallTypes: [craft(1800, 20), food(3500, 8), corner(4200, 4)],
      shows: [],
      policy: STANDARD_POLICY,
      series: "amanora-sun",
      seriesLabel: "Every Sunday",
      roster: [
        ...seats(
          `sun-${sunday}`,
          "craft",
          "A",
          ["Clothing", "Clothing", "Handmade", "Jewellery", "Plants", "Accessories", "Chocolates", "Handmade"],
          cursor,
          1,
          balanceDue(sunday, "12:00", STANDARD_POLICY),
        ),
        ...seats(
          `sun-${sunday}`,
          "food",
          "F",
          ["Chocolates", "Home food", "Handmade"],
          cursor,
          0,
          balanceDue(sunday, "12:00", STANDARD_POLICY),
        ),
        ...seats(
          `sun-${sunday}`,
          "corner",
          "C",
          ["Jewellery"],
          cursor,
          0,
          balanceDue(sunday, "12:00", STANDARD_POLICY),
        ),
      ],
    },
    {
      id: `amanora-sat-${nextSaturday}`,
      slug: `amanora-saturday-${nextSaturday}`,
      title: "Saturday Bazaar",
      theme: "weekly",
      summary: "Next Saturday's courtyard market. The early list is short, which is when a new stall still gets a good aisle.",
      venue: AMANORA,
      host: AMANORA_HOST,
      date: nextSaturday,
      start: "11:00",
      end: "20:00",
      setup: "8:00–10:30",
      teardown: "9:00pm",
      footfall: "About 10,000 people through the courtyard",
      expectedBuyers: 40,
      entryNote: "Same service gate as this week. The pass for next Saturday is a different code.",
      rules: ["One stall per business.", "Booking this date does not reserve the Saturday after it."],
      board: ["This date is open. Setup rules match the weekly bazaar."],
      stallTypes: [craft(1800, 20), food(3500, 8), corner(4200, 4)],
      shows: [],
      policy: STANDARD_POLICY,
      series: "amanora-sat",
      seriesLabel: "Every Saturday",
      roster: seats(
        `sat-${nextSaturday}`,
        "craft",
        "A",
        ["Clothing", "Handmade", "Jewellery", "Chocolates", "Plants"],
        cursor,
        0,
        false,
      ),
    },
    {
      id: `amanora-sun-${nextSunday}`,
      slug: `amanora-sunday-${nextSunday}`,
      title: "Sunday Bazaar",
      theme: "weekly",
      summary: "Next Sunday at the same mall courtyard.",
      venue: AMANORA,
      host: AMANORA_HOST,
      date: nextSunday,
      start: "12:00",
      end: "20:00",
      setup: "9:00–11:30",
      teardown: "9:00pm",
      footfall: "About 7,000 people through the courtyard",
      expectedBuyers: 30,
      entryNote: "Service gate B. Bring the pass for this date, not last week's.",
      rules: ["One stall per business."],
      board: [],
      stallTypes: [craft(1800, 20), food(3500, 8), corner(4200, 4)],
      shows: [],
      policy: STANDARD_POLICY,
      series: "amanora-sun",
      seriesLabel: "Every Sunday",
      roster: seats(
        `sun-${nextSunday}`,
        "craft",
        "A",
        ["Clothing", "Home food", "Accessories"],
        cursor,
        0,
        false,
      ),
    },
    {
      id: `nyati-winter-${societySunday}`,
      slug: `nyati-winter-${societySunday}`,
      title: "Winter lawn mela",
      theme: "winter",
      summary:
        "A society lawn, a short cultural program, and room for a handful of stalls. Residents and their guests are the crowd.",
      venue: NYATI,
      host: NYATI_HOST,
      date: societySunday,
      start: "16:00",
      end: "21:00",
      setup: "2:00–3:30pm",
      teardown: "9:30pm",
      footfall: "About 800 residents and guests",
      expectedBuyers: 15,
      entryNote:
        "Lawn behind B wing. Do not use the resident lifts for stock — trolleys from the basement. Keep your own music off. The program has the only speakers.",
      rules: [
        "The committee has cleared the lawn for this date.",
        "No plastic balloons and no loud demo of appliances.",
        "Food stalls show FSSAI before they are accepted.",
      ],
      board: ["The anchor is booked. A DJ slot is still open if the committee wants music after the program."],
      stallTypes: [craft(800, 12), food(1500, 5)],
      shows: [
        {
          id: `show-nyati-anchor-${societySunday}`,
          role: "Anchor",
          status: "booked",
          partner: "Mic & Mango",
          fee: 7000,
          note: "Program from 5:30 to 7.",
        },
        {
          id: `show-nyati-dj-${societySunday}`,
          role: "DJ",
          status: "open",
          note: "Optional set after the program. Show fee is separate from stall fees.",
        },
      ],
      policy: STANDARD_POLICY,
      roster: [
        ...seats(
          `nyati-${societySunday}`,
          "craft",
          "A",
          ["Clothing", "Clothing", "Handmade", "Jewellery", "Plants", "Accessories", "Chocolates"],
          cursor,
          0,
          false,
        ),
        ...seats(
          `nyati-${societySunday}`,
          "food",
          "F",
          ["Home food", "Chocolates", "Handmade"],
          cursor,
          0,
          false,
        ),
      ],
    },
    {
      id: `eon-friday-${friday}`,
      slug: `eon-friday-${friday}`,
      title: "Friday employee mela",
      theme: "corporate",
      summary:
        "Employees come down at lunch and again after 4. They pay you directly for what they take. The stall fee is the only payment to the host.",
      venue: EON,
      host: EON_HOST,
      date: friday,
      start: "12:00",
      end: "18:00",
      setup: "10:00–11:30",
      teardown: "6:30pm",
      footfall: "About 2,000 employees",
      expectedBuyers: 20,
      entryNote:
        "Your name goes to the lobby desk the day before. Be inside before 11. Setup during lunch is not allowed.",
      rules: [
        "Visitor pass is for the people named on the booking.",
        "No outside banners on the building glass.",
      ],
      board: ["The campus team still needs an anchor if they want a lucky draw."],
      stallTypes: [craft(1000, 10), food(2000, 4)],
      shows: [
        {
          id: `show-eon-anchor-${friday}`,
          role: "Anchor",
          status: "open",
          note: "Lucky draw around 4:30. Show fee is separate.",
        },
      ],
      policy: STANDARD_POLICY,
      roster: seats(
        `eon-${friday}`,
        "craft",
        "A",
        ["Clothing", "Handmade", "Jewellery", "Chocolates"],
        cursor,
        0,
        balanceDue(friday, "12:00", STANDARD_POLICY),
      ),
    },
    {
      id: `christmas-${christmas}`,
      slug: `christmas-market-${christmas}`,
      title: "Christmas market",
      theme: "christmas",
      summary:
        "A family evening on the lawn. Lights on the aisle, carols in the afternoon, and a DJ call still open for after 7.",
      venue: LAWN,
      host: SEASONS_HOST,
      date: christmas,
      start: "12:00",
      end: "21:00",
      setup: "9:00–11:30",
      teardown: "10:00pm",
      footfall: "About 6,000 over the day",
      expectedBuyers: 25,
      entryNote:
        "Outdoor lawn. Bring weights for your canopy. The host lights the aisle, not the inside of your stall.",
      rules: [
        "Festival cancellation window. Read it before you pay.",
        "Candles and open flame are not allowed.",
      ],
      board: ["Decor and the afternoon singers are booked. The evening DJ is still an open call."],
      stallTypes: [craft(3000, 16), food(5000, 6), corner(6500, 4)],
      shows: [
        {
          id: `show-xmas-decor-${christmas}`,
          role: "Decor",
          status: "booked",
          partner: "Haldi Decor",
          fee: 22000,
          note: "Arch, aisle lights, and stall flags.",
        },
        {
          id: `show-xmas-music-${christmas}`,
          role: "Live music",
          status: "booked",
          partner: "December Voices",
          fee: 14000,
          note: "Four singers, 4pm to 6pm.",
        },
        {
          id: `show-xmas-dj-${christmas}`,
          role: "DJ",
          status: "open",
          note: "After 7. Separate show fee.",
        },
      ] satisfies ShowSlot[],
      policy: FESTIVAL_POLICY,
      roster: seats(
        `xmas-${christmas}`,
        "craft",
        "A",
        ["Handmade", "Jewellery", "Clothing", "Chocolates", "Accessories", "Plants"],
        cursor,
        0,
        false,
      ),
    },
    {
      id: `dj-night-${laterFriday}`,
      slug: `lawn-dj-night-${laterFriday}`,
      title: "Lawn DJ night",
      theme: "night",
      summary:
        "People come for the night, then eat and wander. Same shape as a Navratri garba or a Diwali evening: the show is the reason, and a short row of stalls rides along.",
      venue: LAWN,
      host: SEASONS_HOST,
      date: laterFriday,
      start: "18:00",
      end: "23:00",
      setup: "4:00–5:30pm",
      teardown: "12:30am",
      footfall: "About 1,500",
      expectedBuyers: 12,
      entryNote:
        "Stall power stops at 11:30pm even if the DJ runs later. Pack out by 12:30. No glass bottles.",
      rules: [
        "Food and small accessories only.",
        "The DJ is booked. Do not bring your own speakers.",
      ],
      board: ["Nightcurrent is confirmed. Decor for the entrance is still open."],
      stallTypes: [nightStall(2500, 10)],
      shows: [
        {
          id: `show-dj-${laterFriday}`,
          role: "DJ",
          status: "booked",
          partner: "Nightcurrent",
          fee: 28000,
          note: "8pm to 11:30pm. Sound included.",
        },
        {
          id: `show-dj-decor-${laterFriday}`,
          role: "Decor",
          status: "open",
          note: "Entrance only. Separate from stall fees.",
        },
      ],
      policy: STANDARD_POLICY,
      roster: seats(
        `dj-${laterFriday}`,
        "night",
        "N",
        ["Home food", "Chocolates", "Accessories", "Home food"],
        cursor,
        0,
        false,
      ),
    },
  ];

  return { events, partners: PARTNERS };
}

export function withCustomEvents(custom: MarketEvent[], now = new Date()) {
  return [...getCatalog(now).events, ...custom].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    return a.start.localeCompare(b.start);
  });
}
