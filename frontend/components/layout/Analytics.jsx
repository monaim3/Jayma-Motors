import Script from "next/script";
import { SITE } from "@/lib/constants";

/** Google tag for GA4 (account "Jayma Motors", jaymamotors@gmail.com). */
const GOOGLE_TAG_ID = "GTM-PR46SX7J";

/**
 * Google Analytics on the public website only (not admin or account pages),
 * and only on the live domain so test copies and local runs aren't counted.
 * Loads after the page is idle so it never slows the hero.
 */
export function Analytics() {
  if (SITE.url !== "https://jaymamotors.com") return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`} strategy="lazyOnload" />
      <Script id="google-tag" strategy="lazyOnload">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
      </Script>
    </>
  );
}
