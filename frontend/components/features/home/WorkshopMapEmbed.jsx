import { SITE } from "@/lib/constants";
import { cn } from "@/lib/utils";

/**
 * Free Google Maps embed (no key), opened in satellite view on the business listing,
 * so it shows the "JAYMA MOTORS" pin and Google's newest photo of the workshop.
 * The 3D map (WorkshopMap3D) used Esri's photo from 2026-02-05, taken before the shed was built.
 */
const MAP_EMBED = `https://maps.google.com/maps?q=${encodeURIComponent(
  `${SITE.name}, Vatara, Dhaka`,
)}&t=k&z=18&output=embed`;

/**
 * The iframe is taller than its box and shifted up by CROP px, hiding Google's white
 * place card (top-left; our own "Visit the workshop" card replaces it). Side effect,
 * wanted: the pin sits CROP/2 above the middle, so the shed south of it shows.
 * Google's credits and controls along the bottom stay visible.
 */
const CROP = 180;

export function WorkshopMapEmbed({ className }) {
  return (
    <div className={cn("relative overflow-hidden bg-ink-900", className)}>
      <iframe
        title={`${SITE.name} on Google Maps`}
        src={MAP_EMBED}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        className="absolute inset-x-0 w-full border-0"
        style={{ top: -CROP, height: `calc(100% + ${CROP}px)` }}
      />
    </div>
  );
}
