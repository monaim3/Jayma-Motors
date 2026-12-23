import { SITE } from "./constants";

/** Stable ids so service pages can point at the one business record. */
export const BUSINESS_ID = `${SITE.url}/#business`;
export const WEBSITE_ID = `${SITE.url}/#website`;

const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** "9:00 AM" → "09:00" */
function to24h(hours, minutes, meridiem) {
  let h = Number(hours) % 12;
  if (meridiem.toUpperCase() === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${minutes}`;
}

/**
 * Opening hours as schema.org data. Only rows we can read for sure
 * ("Every day" + "9:00 AM – 9:00 PM") are turned into data; anything else is
 * left out rather than guessed.
 */
function openingHours(rows) {
  const specs = [];
  for (const row of rows ?? []) {
    const time = String(row.time ?? "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*[–—-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (!time || !/^(every ?day|daily|7 days)/i.test(String(row.days ?? "").trim())) continue;
    specs.push({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ALL_DAYS,
      opens: to24h(time[1], time[2], time[3]),
      closes: to24h(time[4], time[5], time[6]),
    });
  }
  return specs;
}

/**
 * The workshop as one schema.org AutoRepair record, plus the website. Shown on
 * every public page so Google, Maps and AI assistants all read the same name,
 * address, phone, hours and services.
 */
export function businessJsonLd(site, services = []) {
  const hours = openingHours(site.openingHours);
  const sameAs = [
    ...new Set([...Object.values(site.social ?? {}), ...SITE.officialProfiles, SITE.googlePlaceUrl].filter(Boolean)),
  ];

  return [
    {
      "@context": "https://schema.org",
      "@type": "AutoRepair",
      "@id": BUSINESS_ID,
      name: site.name,
      alternateName: "জায়মা মোটরস",
      description: site.description,
      slogan: SITE.tagline,
      url: SITE.url,
      logo: `${SITE.url}/brand/logo.png`,
      image: [
        `${SITE.url}/og-image.jpg`,
        `${SITE.url}/images/about/team.webp`,
        `${SITE.url}/images/about/paint-booth.webp`,
      ],
      telephone: site.phones?.[0]?.href?.replace(/^tel:/, "") ?? site.phone,
      email: site.email,
      foundingDate: String(SITE.since),
      address: {
        "@type": "PostalAddress",
        streetAddress: site.address.replace(/,?\s*Vatara.*$/i, ""),
        addressLocality: "Vatara, Dhaka",
        addressRegion: "Dhaka",
        postalCode: "1212",
        addressCountry: "BD",
      },
      geo: { "@type": "GeoCoordinates", latitude: SITE.geo.lat, longitude: SITE.geo.lng },
      hasMap: site.mapsUrl,
      ...(hours.length ? { openingHoursSpecification: hours } : {}),
      areaServed: { "@type": "City", name: "Dhaka" },
      contactPoint: (site.phones ?? []).map((phone) => ({
        "@type": "ContactPoint",
        telephone: phone.href?.replace(/^tel:/, ""),
        contactType: "customer service",
        areaServed: "BD",
        availableLanguage: ["Bengali", "English"],
      })),
      ...(sameAs.length ? { sameAs } : {}),
      ...(services.length
        ? {
            hasOfferCatalog: {
              "@type": "OfferCatalog",
              name: "Car services",
              itemListElement: services.map((service) => ({
                "@type": "Offer",
                itemOffered: {
                  "@type": "Service",
                  name: service.name,
                  url: `${SITE.url}/services/${service.slug}`,
                },
              })),
            },
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: site.name,
      url: SITE.url,
      inLanguage: "en",
      publisher: { "@id": BUSINESS_ID },
    },
  ];
}
