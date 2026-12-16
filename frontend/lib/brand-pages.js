/**
 * Brand landing pages (/brands/[slug]) for "<brand> service in Dhaka" searches.
 * Owner rules (2026-12): no prices, no durations, never claim to be an authorized
 * dealer or service centre for the car brand. Facts only from jayma-company-facts:
 * 80+ technicians, 18 years, 80,000+ cars, 12 two-post lifts, 2 paint booths,
 * Launch/Autool diagnostics, CVT/ATF machine, AC gas machine, hybrid & EV corners,
 * certified technicians for European and luxury cars, PPF/detailing studio.
 * Each job links to a live service page (slug must exist in the admin panel).
 */

/** Shared "why us" points; same facts as the catalogue. */
export const BRAND_WHY_US = [
  "18 years in service, 80,000+ cars serviced",
  "80+ technicians in a 60,000 sq ft workshop",
  "12 two-post lifts, so less waiting",
  "Genuine spare parts; authorized dealer for Shell, Petronas and Denso",
  "Open every day, 9 AM – 9 PM",
];

export const BRAND_PAGES = [
  {
    slug: "toyota",
    name: "Toyota",
    meta: {
      title: "Toyota Service & Repair in Dhaka",
      description:
        "Independent Toyota specialist in Vatara, Dhaka: Corolla, Allion, Axio, Premio, Aqua, Prius, Harrier, Noah and Hiace. Computerized diagnosis, CVT service, hybrid checks, AC and body work.",
    },
    headline: "Toyota service & repair in Dhaka",
    intro: [
      "Toyota is the most common car on Dhaka's roads, and the brand we see most at Jayma Motors. Since 2008 we have serviced Toyotas of every age, from a 15-year-old Corolla to a new Harrier hybrid.",
      "Our 80+ technicians and dealer-level diagnostic tools are under one roof in our 60,000 sq ft workshop in Vatara.",
    ],
    models: [
      { label: "Sedans", items: ["Corolla", "Axio", "Allion", "Premio"] },
      { label: "Hybrids", items: ["Aqua", "Prius", "Axio Hybrid", "Corolla Cross Hybrid"] },
      { label: "SUVs", items: ["Harrier", "Corolla Cross", "RAV4", "Land Cruiser Prado"] },
      { label: "Microbuses & vans", items: ["Noah", "Hiace"] },
    ],
    jobs: [
      {
        title: "Computerized diagnosis",
        text: "We read Toyota fault codes and live data with Launch and Autool scanners, so we fix the cause, not just the warning light.",
        service: "computerized-diagnosis",
      },
      {
        title: "CVT & automatic transmission fluid",
        text: "Most recent Allion, Premio, Axio and Corolla models use a CVT. We change the fluid with a dedicated CVT/ATF machine.",
        service: "routine-maintenance",
      },
      {
        title: "Hybrid system check",
        text: "For Aqua, Prius and Axio Hybrid: hybrid battery health, inverter cooling and hybrid warning lights.",
        service: "hybrid-ev-service",
      },
      {
        title: "AC service for Dhaka's heat",
        text: "Leak check and gas refill with an automatic AC gas machine.",
        service: "car-ac-service",
      },
      {
        title: "Engine oil change",
        text: "Genuine Shell or Petronas oil in the grade your Toyota needs, with a new oil filter every time.",
        service: "engine-oil-change",
      },
      {
        title: "Engine, brakes & suspension",
        text: "Engine tune-ups, brake pads and discs, and suspension noise.",
        service: "engine-brake-servicing",
      },
      {
        title: "Dent & paint repair",
        text: "Panel repair and paint in our two paint booths.",
        service: "denting",
      },
      {
        title: "Wheel alignment & balancing",
        text: "Computerized alignment and balancing for a straight, smooth drive.",
        service: "wheel-alignment",
      },
    ],
    faqs: [
      {
        q: "Are you a Toyota authorized service center?",
        a: "No. Jayma Motors is an independent multi-brand workshop. We use genuine or OEM-grade parts and Toyota-compatible diagnostic tools, and we explain every job before we start.",
      },
      {
        q: "Do you service Toyota hybrids like the Aqua and Prius?",
        a: "Yes. We have a dedicated hybrid corner, and we check the hybrid battery, inverter cooling and hybrid warning lights.",
      },
      {
        q: "Can you change CVT fluid in my Allion or Premio?",
        a: "Yes, with a dedicated CVT/ATF machine.",
      },
      {
        q: "Do I need an appointment?",
        a: "Walk-ins are welcome every day from 9 AM to 9 PM. Booking online or by phone gets you a slot faster.",
      },
    ],
  },
  {
    slug: "mercedes-benz",
    name: "Mercedes-Benz",
    meta: {
      title: "Mercedes-Benz Service & Repair in Dhaka",
      description:
        "Independent Mercedes-Benz workshop in Vatara, Dhaka: C-Class, E-Class, S-Class, GLC, GLE and G-Class. Technicians trained for European cars, computerized diagnosis, AC, paint and PPF.",
    },
    headline: "Mercedes-Benz service & repair in Dhaka",
    intro: [
      "A Mercedes-Benz needs a workshop that knows European cars. At Jayma Motors our technicians are certified for European and luxury vehicles, and our diagnostic systems read Mercedes-Benz fault codes and live data.",
      "Since 2008 we have looked after everything from older C-Class sedans to the G-Class in our 60,000 sq ft workshop in Vatara.",
    ],
    models: [
      { label: "Sedans", items: ["C-Class", "E-Class", "S-Class"] },
      { label: "SUVs", items: ["GLA", "GLC", "GLE", "G-Class"] },
    ],
    jobs: [
      {
        title: "Computerized diagnosis",
        text: "Warning lights, electrical faults and engine problems traced with Launch and Autool diagnostic systems.",
        service: "computerized-diagnosis",
      },
      {
        title: "Oil change & scheduled service",
        text: "Genuine Shell or Petronas engine oil in the grade your engine needs, new filters and fluid checks, done to the maker's service schedule.",
        service: "engine-oil-change",
      },
      {
        title: "Automatic transmission fluid",
        text: "Gearbox fluid change with a dedicated ATF machine.",
        service: "routine-maintenance",
      },
      {
        title: "Brakes & suspension",
        text: "Brake pads and discs, and suspension noise and wear.",
        service: "engine-brake-servicing",
      },
      {
        title: "AC service",
        text: "Leak check and gas refill with an automatic AC gas machine.",
        service: "car-ac-service",
      },
      {
        title: "Paint, polish & PPF",
        text: "Paint repair in our booths, and polishing, ceramic coating and paint protection film in our detailing studio.",
        service: "detailing-ppf",
      },
    ],
    faqs: [
      {
        q: "Are you a Mercedes-Benz authorized service center?",
        a: "No. Jayma Motors is an independent multi-brand workshop with technicians certified for European and luxury vehicles. We use genuine or OEM-grade parts and explain every job before we start.",
      },
      {
        q: "Can you read Mercedes-Benz warning lights and fault codes?",
        a: "Yes. Our Launch and Autool diagnostic systems read Mercedes-Benz fault codes and live data, so we can find the cause before replacing parts.",
      },
      {
        q: "Do you do PPF and ceramic coating for Mercedes-Benz cars?",
        a: "Yes, in our detailing and PPF studio.",
      },
      {
        q: "Do I need an appointment?",
        a: "Walk-ins are welcome every day from 9 AM to 9 PM. Booking online or by phone gets you a slot faster.",
      },
    ],
  },
  {
    slug: "bmw",
    name: "BMW",
    meta: {
      title: "BMW Service & Repair in Dhaka",
      description:
        "Independent BMW workshop in Vatara, Dhaka: 3 Series, 5 Series, 7 Series, X1, X3 and X5. Technicians trained for European cars, computerized diagnosis, brakes, AC, paint and PPF.",
    },
    headline: "BMW service & repair in Dhaka",
    intro: [
      "BMWs are built to be driven, and they need careful, correct servicing to stay that way. At Jayma Motors our technicians are certified for European and luxury vehicles, and our diagnostic systems read BMW fault codes and live data.",
      "Since 2008 we have serviced BMW sedans and SUVs in our 60,000 sq ft workshop in Vatara.",
    ],
    models: [
      { label: "Sedans", items: ["3 Series", "5 Series", "7 Series"] },
      { label: "SUVs", items: ["X1", "X3", "X5"] },
    ],
    jobs: [
      {
        title: "Computerized diagnosis",
        text: "Warning lights, electrical faults and engine problems traced with Launch and Autool diagnostic systems.",
        service: "computerized-diagnosis",
      },
      {
        title: "Oil change & scheduled service",
        text: "Genuine Shell or Petronas engine oil in the grade your engine needs, new filters and fluid checks, done to the maker's service schedule.",
        service: "engine-oil-change",
      },
      {
        title: "Automatic transmission fluid",
        text: "Gearbox fluid change with a dedicated ATF machine.",
        service: "routine-maintenance",
      },
      {
        title: "Brakes & suspension",
        text: "Brake pads and discs, and suspension noise and wear.",
        service: "engine-brake-servicing",
      },
      {
        title: "AC service",
        text: "Leak check and gas refill with an automatic AC gas machine.",
        service: "car-ac-service",
      },
      {
        title: "Paint, polish & PPF",
        text: "Paint repair in our booths, and polishing, ceramic coating and paint protection film in our detailing studio.",
        service: "detailing-ppf",
      },
    ],
    faqs: [
      {
        q: "Are you a BMW authorized service center?",
        a: "No. Jayma Motors is an independent multi-brand workshop with technicians certified for European and luxury vehicles. We use genuine or OEM-grade parts and explain every job before we start.",
      },
      {
        q: "Can you read BMW warning lights and fault codes?",
        a: "Yes. Our Launch and Autool diagnostic systems read BMW fault codes and live data, so we can find the cause before replacing parts.",
      },
      {
        q: "Do you do PPF and ceramic coating for BMWs?",
        a: "Yes, in our detailing and PPF studio.",
      },
      {
        q: "Do I need an appointment?",
        a: "Walk-ins are welcome every day from 9 AM to 9 PM. Booking online or by phone gets you a slot faster.",
      },
    ],
  },
];

export const getBrandPage = (slug) => BRAND_PAGES.find((brand) => brand.slug === slug);
