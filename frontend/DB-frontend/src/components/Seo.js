
const BASE_URL = "https://yourdomain.com";
const BRAND = "DentalBuddy";

export default function Seo({
  title,
  description = "All-in-one dental practice manager: patients, appointments, billing, inventory, lab, analytics.",
  path = "/",
  image = "/og-image.png",
  noindex = false,
}) {
  const fullTitle = title ? `${title} — ${BRAND}` : `${BRAND} | Dental Clinic Software`;
  const url = `${BASE_URL}${path}`;
  const img = image.startsWith("http") ? image : `${BASE_URL}${image}`;

  const jsonLdOrg = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "DentalBuddy",
    url: BASE_URL,
    logo: `${BASE_URL}/icons/icon-512.png`,
  };

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}

      {/* Open Graph */}
      <meta property="og:type" content="website" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={img} />
      <meta property="og:site_name" content={BRAND} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={img} />

      {/* JSON-LD (Organization) */}
      <script type="application/ld+json">
        {JSON.stringify(jsonLdOrg)}
      </script>
    </>
  );
}
