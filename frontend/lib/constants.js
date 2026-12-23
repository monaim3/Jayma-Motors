/**
 * Fallback business details (Step 2 §1). From F2 on, the header and footer
 * read these from Laravel's public settings; these values are the defaults.
 */
export const SITE = {
  name: "Jayma Motors",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  description:
    "Multi-brand car service and repair workshop in Vatara, Dhaka since 2008. Computerized diagnosis, engine & brake service, denting, painting and authorized Shell Helix lubricants.",
  // Search-result snippet: keep under 160 characters (Google and Bing cut longer ones).
  metaDescription:
    "Multi-brand car service and repair workshop in Vatara, Dhaka since 2008. Diagnosis, engine, brakes, denting, painting and genuine Shell Helix oils.",
  tagline: "Your Car's Care, Our Commitment",
  taglineBn: "আপনার গাড়ির যত্ন, আমাদের অঙ্গীকার — জায়মা মোটরস, যেখানে বিশ্বস্ততা মেলে দক্ষতায়!",
  since: 2008,
  phone: "01711-949110",
  phoneHref: "tel:+8801711949110",
  // Second hotline (owner, 2026-11-09).
  hotline: "01347-544000",
  hotlineHref: "tel:+8801347544000",
  whatsappHref: "https://wa.me/8801711949110",
  email: "jaymamotors@gmail.com",
  // Same wording as the Google Business Profile (owner, 2026-12-05).
  address: "441-442, Evercare Hospital Road, Vatara, Dhaka 1212, Bangladesh",
  /**
   * Workshop map position: the open plot on the south side of Kuwaiti Masjid
   * Road (beside the pond), marked by the owner on the satellite map. The
   * Google Business pin now matches it (23.8076367, 90.4276655, checked 2026-11-09).
   */
  geo: { lat: 23.807437, lng: 90.427828 },
  social: {
    facebook: "https://www.facebook.com/jaymamotors",
  },
  // Other official profiles, for structured data and /llms.txt (not shown as icons).
  officialProfiles: [
    "https://www.linkedin.com/company/jayma-motors",
    "https://www.youtube.com/@jaymamotors",
    "https://www.tiktok.com/@jaymamotors",
  ],
  // Google Business listing (place ID ChIJEbiRprPHVTcRY_mnWjW2_BA).
  googleReviewsUrl: "https://search.google.com/local/reviews?placeid=ChIJEbiRprPHVTcRY_mnWjW2_BA",
  googleWriteReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJEbiRprPHVTcRY_mnWjW2_BA",
  googlePlaceUrl: "https://www.google.com/maps/place/?q=place_id:ChIJEbiRprPHVTcRY_mnWjW2_BA",
};

/**
 * Booking link. Until the /book-appointment page exists (B3), it points straight
 * at the home booking form: a redirect to "/#appointment" loses the #anchor in
 * client navigation, so the button would do nothing on the home page.
 */
export const BOOKING_HREF = "/#appointment";
/** Same for products: the Shell Helix section until /products is built. */
export const PRODUCTS_HREF = "/#shell-helix";

export const PUBLIC_NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: PRODUCTS_HREF, label: "Products" },
  { href: "/gallery", label: "Gallery" },
  { href: "/blog", label: "Blog" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

export const FOOTER_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/service-enquiry", label: "Service Enquiry" },
  { href: BOOKING_HREF, label: "Book Appointment" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
];

export const ACCOUNT_NAV = [
  { href: "/account", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/account/vehicles", label: "My Vehicles", icon: "Car" },
  { href: "/account/appointments", label: "Appointments", icon: "CalendarDays" },
  { href: "/account/service-history", label: "Service History", icon: "Wrench" },
  { href: "/account/reviews", label: "My Reviews", icon: "Star" },
  { href: "/account/profile", label: "Profile", icon: "UserRound" },
];

/** Admin sidebar groups (Step 5 §4.4). `permission` hides items the role cannot use. */
/** `soon: true` = not built yet; hidden from the menu until it is. */
export const ADMIN_NAV = [
  {
    label: "Operations",
    items: [
      { href: "/admin", label: "Dashboard", icon: "LayoutDashboard", permission: "dashboard.view" },
      { href: "/admin/appointments", label: "Appointments", icon: "CalendarDays", permission: "appointments.manage" },
      { href: "/admin/enquiries", soon: true, label: "Enquiries", icon: "Inbox", permission: "enquiries.manage" },
      {
        href: "/admin/service-records",
        soon: true,
        label: "Service Records",
        icon: "Wrench",
        permission: "service-records.manage",
      },
      { href: "/admin/customers", label: "Customers", icon: "Users", permission: "customers.manage" },
      { href: "/admin/vehicles", label: "Vehicles", icon: "Car", permission: "vehicles.manage" },
    ],
  },
  {
    label: "Website",
    items: [
      { href: "/admin/services", label: "Services", icon: "Settings2", permission: "content.manage" },
      { href: "/admin/products", soon: true, label: "Products", icon: "Package", permission: "content.manage" },
      { href: "/admin/posts", soon: true, label: "Blog", icon: "Newspaper", permission: "content.manage" },
      { href: "/admin/gallery", soon: true, label: "Gallery", icon: "Images", permission: "content.manage" },
      { href: "/admin/reviews", soon: true, label: "Reviews", icon: "Star", permission: "reviews.moderate" },
      {
        href: "/admin/client-logos",
        soon: true,
        label: "Client Logos",
        icon: "BadgeCheck",
        permission: "content.manage",
      },
      { href: "/admin/pages", soon: true, label: "Pages", icon: "FileText", permission: "content.manage" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/settings", label: "Settings", icon: "SlidersHorizontal", permission: "settings.manage" },
      { href: "/admin/users", label: "Users", icon: "UserCog", permission: "users.manage" },
      { href: "/admin/audit-log", label: "Audit Log", icon: "History", permission: "audit-logs.view" },
    ],
  },
];

/** Status → badge tone (Step 5 §2.3). */
export const STATUS_TONES = {
  pending: "warning",
  new: "warning",
  confirmed: "info",
  contacted: "info",
  in_progress: "info",
  checked_in: "violet",
  completed: "success",
  approved: "success",
  converted: "success",
  published: "success",
  cancelled: "neutral",
  rejected: "neutral",
  no_show: "neutral",
  expired: "outline",
  closed: "outline",
  draft: "outline",
};
