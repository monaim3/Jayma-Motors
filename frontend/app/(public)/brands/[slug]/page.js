import { jsonLdHtml } from "@/lib/json-ld";
import { ArrowRight, CalendarCheck, Car, Check, ChevronRight, Phone, Plus, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WhatsAppIcon } from "@/components/brand/WhatsAppIcon";
import { ContactBand } from "@/components/features/home/ContactBand";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { getServices, getSite } from "@/lib/api/content";
import { BRAND_PAGES, BRAND_WHY_US, getBrandPage } from "@/lib/brand-pages";
import { BUSINESS_ID } from "@/lib/business-schema";
import { BOOKING_HREF, SITE } from "@/lib/constants";

export function generateStaticParams() {
  return BRAND_PAGES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const brand = getBrandPage(slug);
  if (!brand) return {};
  return {
    title: brand.meta.title,
    description: brand.meta.description,
    alternates: { canonical: `/brands/${slug}` },
  };
}

/**
 * Brand landing page (Toyota, Mercedes-Benz, BMW): models we see, common jobs
 * (each linked to its service page), why us, FAQ, contact band. Content lives in
 * lib/brand-pages.js; jobs whose service is not published are shown without a link.
 */
export default async function BrandPage({ params }) {
  const { slug } = await params;
  const brand = getBrandPage(slug);
  if (!brand) notFound();
  const [site, services] = await Promise.all([getSite(), getServices()]);
  const serviceSlugs = new Set(services.map((service) => service.slug));
  const title = `${brand.name} service & repair`;

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: `${brand.name} Service & Repair`,
      description: brand.meta.description,
      serviceType: "Car service and repair",
      areaServed: { "@type": "City", name: "Dhaka" },
      url: `${SITE.url}/brands/${slug}`,
      provider: { "@type": "AutoRepair", "@id": BUSINESS_ID, name: site.name },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: brand.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
        { "@type": "ListItem", position: 2, name: "Services", item: `${SITE.url}/services` },
        { "@type": "ListItem", position: 3, name: title },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        // Static content from our own code, not user input.
        dangerouslySetInnerHTML={jsonLdHtml(jsonLd)}
      />

      {/* Hero: text left, models right */}
      <section className="relative isolate overflow-hidden pt-32 pb-10 lg:pt-36 2xl:pb-15">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_80%_at_80%_0%,rgb(162_34_31/0.35),transparent_70%)]"
        />
        <Container className="grid items-start gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          <div>
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-sm text-zinc-400">
                <li className="flex items-center gap-1.5">
                  <Link href="/" className="hover:text-brand-500">
                    Home
                  </Link>
                  <ChevronRight className="size-3.5 text-zinc-600" aria-hidden="true" />
                </li>
                <li className="flex items-center gap-1.5">
                  <Link href="/services" className="hover:text-brand-500">
                    Services
                  </Link>
                  <ChevronRight className="size-3.5 text-zinc-600" aria-hidden="true" />
                </li>
                <li aria-current="page" className="text-zinc-200">
                  {brand.name}
                </li>
              </ol>
            </nav>

            <p className="mt-8 text-sm font-semibold tracking-widest text-brand-500 uppercase">
              {brand.name} specialists · Dhaka
            </p>
            <h1 className="mt-2 font-display text-4xl leading-[1.05] font-medium text-white sm:text-5xl">
              {brand.headline}
            </h1>
            <div className="mt-5 space-y-3 text-lg leading-relaxed text-zinc-400">
              {brand.intro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button href={BOOKING_HREF} size="lg" className="shadow-lg shadow-brand-900/50">
                <CalendarCheck aria-hidden="true" />
                Book a {brand.name} service
              </Button>
              <Button href={site.phoneHref} size="lg" variant="outline-light">
                <Phone aria-hidden="true" />
                {site.phone}
              </Button>
            </div>

            <p className="mt-8 flex items-center gap-2 text-sm text-zinc-300">
              <ShieldCheck className="size-4 text-brand-500" aria-hidden="true" />
              Independent multi-brand workshop · price agreed before work
            </p>
          </div>

          <div className="rounded-card border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm sm:p-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Car className="size-5 text-brand-500" aria-hidden="true" />
              {brand.name} models we service
            </h2>
            <dl className="mt-5 space-y-4">
              {brand.models.map((group) => (
                <div key={group.label}>
                  <dt className="text-xs font-semibold tracking-widest text-zinc-500 uppercase">{group.label}</dt>
                  <dd className="mt-2 flex flex-wrap gap-2">
                    {group.items.map((model) => (
                      <span
                        key={model}
                        className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-sm text-zinc-200"
                      >
                        {model}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-sm text-zinc-500">Other {brand.name} models too — just ask.</p>
          </div>
        </Container>
      </section>

      {/* Common jobs, each linked to its service page */}
      <section aria-labelledby="jobs-heading">
        <Container className="py-10 2xl:py-15">
          <h2 id="jobs-heading" className="font-display text-3xl font-medium text-white sm:text-4xl">
            What {brand.name} owners <span className="text-brand-500">bring to us</span>
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {brand.jobs.map((job) => {
              const linked = serviceSlugs.has(job.service);
              const body = (
                <>
                  <h3 className="font-bold text-white">{job.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{job.text}</p>
                  {linked && (
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-500">
                      Learn more
                      <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  )}
                </>
              );
              const card = "block h-full rounded-card border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm";
              return (
                <li key={job.title}>
                  {linked ? (
                    <Link
                      href={`/services/${job.service}`}
                      className={`group ${card} transition duration-300 hover:-translate-y-0.5 hover:border-brand-500/50 hover:bg-brand-600/10`}
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className={card}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* Why us */}
      <section aria-labelledby="why-heading">
        <Container className="py-10 2xl:py-15">
          <div className="grid gap-8 rounded-card border border-brand-500/30 bg-brand-600/[0.07] p-6 sm:p-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center">
            <div>
              <h2 id="why-heading" className="font-display text-3xl font-medium text-white sm:text-4xl">
                Why {brand.name} owners <span className="text-brand-500">choose Jayma</span>
              </h2>
              <Button
                href={site.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                variant="outline-light"
                className="mt-6"
              >
                <WhatsAppIcon className="text-[#25D366]" />
                Ask a question on WhatsApp
              </Button>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {BRAND_WHY_US.map((point) => (
                <li key={point} className="flex gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span className="text-zinc-300">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* FAQ */}
      <section aria-labelledby="brand-faq-heading">
        <Container className="py-10 2xl:py-15">
          <h2 id="brand-faq-heading" className="font-display text-3xl font-medium text-white sm:text-4xl">
            Common <span className="text-brand-500">questions</span>
          </h2>
          <div className="mt-6 grid gap-3 lg:grid-cols-2">
            {brand.faqs.map((faq) => (
              <details
                key={faq.q}
                className="group h-fit rounded-card border border-white/10 bg-white/[0.03] backdrop-blur-sm open:border-brand-500/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-bold text-white sm:p-6 [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-brand-500 transition duration-300 group-open:rotate-45 group-open:border-brand-500 group-open:bg-brand-600 group-open:text-white">
                    <Plus className="size-4" aria-hidden="true" />
                  </span>
                </summary>
                <p className="-mt-1 px-5 pb-5 leading-relaxed text-zinc-400 sm:px-6 sm:pb-6">{faq.a}</p>
              </details>
            ))}
          </div>

          {/* Other brands: internal links between the brand pages. */}
          <p className="mt-10 text-sm text-zinc-400">
            We also service{" "}
            {BRAND_PAGES.filter((other) => other.slug !== slug).map((other, i, list) => (
              <span key={other.slug}>
                <Link href={`/brands/${other.slug}`} className="font-semibold text-brand-500 hover:underline">
                  {other.name}
                </Link>
                {i < list.length - 1 ? " and " : ""}
              </span>
            ))}{" "}
            cars, and most other brands on Dhaka&apos;s roads.
          </p>
        </Container>
      </section>

      <ContactBand />
    </>
  );
}
