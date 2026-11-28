const REGION_CODES = `AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(
  " "
);

const names = () => new Intl.DisplayNames(["en"], { type: "region" });

let countries: string[] | null = null;

export function countryNames(): string[] {
  if (countries) return countries;
  const display = names();
  countries = REGION_CODES.map((code) => display.of(code))
    .filter((name): name is string => typeof name === "string" && name.length > 2)
    .sort((a, b) => a.localeCompare(b));
  return countries;
}

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const MARKUP = /[<>]/;

export function validateBillingAddress(input: { country?: unknown; billingState?: unknown }):
  | { error: string }
  | { country: string; billingState: string } {
  const countryRaw = typeof input.country === "string" ? input.country.trim() : "";
  if (!countryRaw) return { error: "Country is required" as const };
  if (countryRaw.length > 80 || MARKUP.test(countryRaw)) return { error: "Choose a country from the list" as const };
  const country = countryNames().find((name) => name.toLowerCase() === countryRaw.toLowerCase());
  if (!country) return { error: "Choose a country from the list" as const };

  const stateRaw = typeof input.billingState === "string" ? input.billingState.trim() : "";
  if (!stateRaw) return { error: "State is required" as const };
  if (stateRaw.length > 80 || MARKUP.test(stateRaw)) {
    return { error: "Enter a real state or region, up to 80 characters" as const };
  }
  if (country === "India") {
    const state = INDIAN_STATES.find((name) => name.toLowerCase() === stateRaw.toLowerCase());
    if (!state) return { error: "Choose an Indian state or union territory" as const };
    return { country, billingState: state };
  }
  return { country, billingState: stateRaw };
}
