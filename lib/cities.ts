// The places a job can be in. To add a city, add one line to CITIES.
// "slug" is what is saved in the database and used in web addresses.

export type Place = { slug: string; name: string; state: string };

export const REMOTE: Place = {
  slug: "remote",
  name: "Remote / Work from home",
  state: "India",
};

// Big BPO hubs first. This order is used for the "Browse by city" links.
export const CITIES: Place[] = [
  { slug: "bengaluru", name: "Bengaluru", state: "Karnataka" },
  { slug: "hyderabad", name: "Hyderabad", state: "Telangana" },
  { slug: "chennai", name: "Chennai", state: "Tamil Nadu" },
  { slug: "pune", name: "Pune", state: "Maharashtra" },
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra" },
  { slug: "delhi", name: "Delhi", state: "Delhi" },
  { slug: "gurugram", name: "Gurugram", state: "Haryana" },
  { slug: "noida", name: "Noida", state: "Uttar Pradesh" },
  { slug: "kolkata", name: "Kolkata", state: "West Bengal" },
  { slug: "ahmedabad", name: "Ahmedabad", state: "Gujarat" },
  { slug: "jaipur", name: "Jaipur", state: "Rajasthan" },
  { slug: "chandigarh", name: "Chandigarh", state: "Chandigarh" },
  { slug: "mohali", name: "Mohali", state: "Punjab" },
  { slug: "lucknow", name: "Lucknow", state: "Uttar Pradesh" },
  { slug: "indore", name: "Indore", state: "Madhya Pradesh" },
  { slug: "bhopal", name: "Bhopal", state: "Madhya Pradesh" },
  { slug: "nagpur", name: "Nagpur", state: "Maharashtra" },
  { slug: "coimbatore", name: "Coimbatore", state: "Tamil Nadu" },
  { slug: "madurai", name: "Madurai", state: "Tamil Nadu" },
  { slug: "tiruchirappalli", name: "Tiruchirappalli", state: "Tamil Nadu" },
  { slug: "kochi", name: "Kochi", state: "Kerala" },
  { slug: "thiruvananthapuram", name: "Thiruvananthapuram", state: "Kerala" },
  { slug: "visakhapatnam", name: "Visakhapatnam", state: "Andhra Pradesh" },
  { slug: "vijayawada", name: "Vijayawada", state: "Andhra Pradesh" },
  { slug: "mysuru", name: "Mysuru", state: "Karnataka" },
  { slug: "mangaluru", name: "Mangaluru", state: "Karnataka" },
  { slug: "bhubaneswar", name: "Bhubaneswar", state: "Odisha" },
  { slug: "patna", name: "Patna", state: "Bihar" },
  { slug: "ranchi", name: "Ranchi", state: "Jharkhand" },
  { slug: "guwahati", name: "Guwahati", state: "Assam" },
  { slug: "dehradun", name: "Dehradun", state: "Uttarakhand" },
  { slug: "surat", name: "Surat", state: "Gujarat" },
  { slug: "vadodara", name: "Vadodara", state: "Gujarat" },
  { slug: "raipur", name: "Raipur", state: "Chhattisgarh" },
  { slug: "kanpur", name: "Kanpur", state: "Uttar Pradesh" },
];

// Remote first, then every city A to Z. Used by dropdowns.
export const PLACE_OPTIONS: { value: string; label: string }[] = [
  { value: REMOTE.slug, label: REMOTE.name },
  ...[...CITIES]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((city) => ({ value: city.slug, label: city.name })),
];

// City names only, used for suggestions while typing
export const CITY_NAMES: string[] = CITIES.map((city) => city.name);

export function findPlace(slug: string | null | undefined): Place | undefined {
  if (!slug) return undefined;
  if (slug === REMOTE.slug) return REMOTE;
  return CITIES.find((city) => city.slug === slug);
}

// "BPO jobs in Hyderabad" or "Remote BPO jobs"
export function placeTitle(slug: string): string {
  const place = findPlace(slug);
  if (!place) return "BPO jobs";
  return place.slug === REMOTE.slug
    ? "Remote BPO jobs"
    : `BPO jobs in ${place.name}`;
}

// The text shown to candidates, for example "Whitefield, Bengaluru".
// Everything that shows a job's location uses this saved text.
export function buildLocation(slug: string, area: string): string {
  if (slug === REMOTE.slug) return "Work from home";
  const name = findPlace(slug)?.name ?? "";
  const cleanArea = area.trim();
  return cleanArea ? `${cleanArea}, ${name}` : name;
}

// The opposite: gets the area back out when editing a job
export function splitLocation(slug: string, location: string): string {
  if (slug === REMOTE.slug) return "";
  const name = findPlace(slug)?.name ?? "";
  if (!name) return location;
  if (location === name) return "";
  const suffix = `, ${name}`;
  return location.endsWith(suffix)
    ? location.slice(0, location.length - suffix.length)
    : location;
}