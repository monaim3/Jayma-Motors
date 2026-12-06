import { Download, Phone } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { buttonClasses } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SITE } from "@/lib/constants";

const PDF = "/catalog/jayma-motors-catalog.pdf";

/** "/catalog/pages/page-04" — each page exists as -1200.webp and -2400.webp (2400×3397). */
const pageSrc = (index) => `/catalog/pages/page-${String(index + 1).padStart(2, "0")}`;

/** The 14 catalog pages, rendered from the PDF with PyMuPDF. */
const PAGES = [
  "Cover: Jayma Motors workshop catalog, edition 2026",
  "Welcome to Jayma Motors: 60,000 sq ft, 80+ technicians, one roof",
  "Message from Md. Shahidul Islam Mollah, Managing Director",
  "One location, every job: mechanical, electrical, body and paint work in-house",
  "DENSO technical training for our technicians at the workshop",
  "EV and hybrid corner, detailing, polishing and PPF studio",
  "Services: engine and brake servicing, computerized diagnosis and more",
  "Services continued: painting and detailing, wheel alignment and balancing",
  "Workshop equipment: 2-post, 4-post and scissor lifts, machines and tools",
  "Authorized dealer of Shell Helix, Petronas, DENSO and more",
  "Our clients: trusted by leading companies",
  "Safety: fire hydrant system and fire extinguishers",
  "Sister concerns: Smart Car Ltd., Smart Car Solution and more",
  "Find us: 441-442, Evercare Hospital Road, Vatara, Dhaka 1212. Hotline 01711-949110",
];

export const metadata = {
  title: "Workshop Catalog",
  description:
    "Jayma Motors workshop catalog 2026: our 60,000 sq ft workshop in Vatara, Dhaka, 80+ technicians, services, equipment, authorized dealers and clients.",
  alternates: { canonical: "/catalog" },
  openGraph: { images: [{ url: "/catalog/pages/page-01-1200.webp", width: 1200, height: 1699 }] },
};

/**
 * Catalog (QR code on the Managing Director's business card → jaymamotors.com/catalog).
 * Shown as page images, not the PDF itself: phone browsers and QR-scanner apps
 * often can't display a PDF (Android downloads it or shows a blank page).
 * The PDF stays available as a download.
 */
export default function CatalogPage() {
  return (
    <>
      <PageHero
        eyebrow="Catalog 2026"
        title={
          <>
            Workshop <span className="text-brand-500">Catalog</span>
          </>
        }
        intro="Bangladesh's biggest workshop, page by page: our team, services, equipment and the brands we work with."
        crumbs={[{ label: "Catalog" }]}
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={PDF} download className={buttonClasses({})}>
            <Download aria-hidden="true" />
            Download PDF
          </a>
          <a href={SITE.phoneHref} className={buttonClasses({ variant: "outline-light" })}>
            <Phone aria-hidden="true" />
            {SITE.phone}
          </a>
        </div>
      </PageHero>

      <section aria-label="Catalog pages">
        <Container className="pb-12 2xl:pb-16">
          <ol className="mx-auto flex max-w-3xl flex-col gap-4 sm:gap-6">
            {PAGES.map((alt, index) => (
              <li key={alt}>
                {/*
                  Plain <img>, not next/image: the optimizer re-compresses to quality 75,
                  which blurs the catalog's small text. These files are already sized
                  WebP (1200 px for phones, 2400 px for sharp laptop/retina screens).
                */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${pageSrc(index)}-1200.webp`}
                  srcSet={`${pageSrc(index)}-1200.webp 1200w, ${pageSrc(index)}-2400.webp 2400w`}
                  sizes="(min-width: 800px) 768px, 100vw"
                  alt={alt}
                  width={2400}
                  height={3397}
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  decoding="async"
                  className="h-auto w-full rounded-lg bg-white shadow-lg shadow-black/40"
                />
              </li>
            ))}
          </ol>
          <div className="mt-8 text-center">
            <a href={PDF} download className={buttonClasses({})}>
              <Download aria-hidden="true" />
              Download the catalog (PDF)
            </a>
          </div>
        </Container>
      </section>
    </>
  );
}
