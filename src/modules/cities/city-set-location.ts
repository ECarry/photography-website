import { and, eq, inArray, notInArray, or } from "drizzle-orm";
import { citySets, photos } from "@/db/schema";

const regionalCountryCodes = ["JP", "TW"];

export interface CitySetLocation {
  countryCode?: string | null;
  city?: string | null;
  region?: string | null;
}

export function usesRegionForCitySet(countryCode?: string | null) {
  return !!countryCode && regionalCountryCodes.includes(countryCode);
}

export function publicCityPhotoMatch() {
  return and(cityPhotoMatch(), eq(photos.visibility, "public"));
}

export function cityPhotoMatch() {
  return and(
    eq(photos.country, citySets.country),
    eq(photos.countryCode, citySets.countryCode),
    or(
      and(
        inArray(citySets.countryCode, regionalCountryCodes),
        eq(photos.region, citySets.city),
      ),
      and(
        notInArray(citySets.countryCode, regionalCountryCodes),
        eq(photos.city, citySets.city),
      ),
    ),
  );
}

export function getCitySetName(location: CitySetLocation) {
  return usesRegionForCitySet(location.countryCode)
    ? location.region
    : location.city;
}

export function getCitySetPhotoNameColumn(countryCode?: string | null) {
  return usesRegionForCitySet(countryCode) ? photos.region : photos.city;
}
