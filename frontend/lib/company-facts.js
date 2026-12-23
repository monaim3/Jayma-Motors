import { SITE } from "./constants";

/**
 * Key facts about the workshop, shown on the About page and in /llms.txt so
 * people, search engines and AI assistants all read the same answers.
 * Numbers and dealerships confirmed by the owner (2026-12). Address, phones,
 * hours and services come from the admin panel. Only add confirmed facts here.
 */
export function companyFacts(site, services = []) {
  return [
    { label: "Business name", value: `${site.name} (জায়মা মোটরস)` },
    { label: "Established", value: String(SITE.since) },
    { label: "Business type", value: "Independent multi-brand car service and repair workshop" },
    { label: "Address", value: site.address },
    { label: "Phone", value: (site.phones ?? []).map((phone) => `${phone.display} (${phone.label})`).join(", ") },
    { label: "Opening hours", value: (site.openingHours ?? []).map((row) => `${row.days}: ${row.time}`).join("; ") },
    { label: "Workshop size", value: "60,000 sq ft" },
    { label: "Team", value: "80+ technicians" },
    { label: "Cars serviced", value: "80,000+" },
    { label: "Authorized dealer of", value: "Shell, Petronas and Denso" },
    { label: "Services", value: services.map((service) => service.name).join(", ") },
  ].filter((fact) => fact.value);
}
