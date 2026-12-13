import type { Photo } from "@/db/schema";
import { getCitySetName } from "@/modules/cities/city-set-location";
import {
  fetchAddressByCoordinates,
  type AddressData,
} from "@/modules/mapbox/hooks/use-get-address";

type Coordinates = Pick<Photo, "latitude" | "longitude">;

export async function resolvePhotoLocation(
  original: Coordinates,
  values: Partial<Coordinates>,
) {
  const latitude = values.latitude ?? null;
  const longitude = values.longitude ?? null;
  if (latitude === original.latitude && longitude === original.longitude) {
    return { latitude, longitude };
  }

  // Changed coordinates must replace the entire address, including cleared fields.
  const address =
    latitude != null && longitude != null
      ? await fetchAddressByCoordinates({ lat: latitude, lng: longitude })
      : null;
  return { latitude, longitude, ...photoAddressFields(address) };
}

export function photoAddressFields(address: AddressData) {
  const properties = address?.features[0]?.properties;
  const context = properties?.context;
  const countryCode = context?.country?.country_code ?? null;
  const region = context?.region?.name ?? null;
  return {
    country: context?.country?.name ?? null,
    countryCode,
    region,
    city:
      getCitySetName({ countryCode, region, city: context?.place?.name }) ??
      null,
    district: context?.locality?.name ?? null,
    fullAddress: properties?.full_address ?? null,
    placeFormatted: properties?.place_formatted ?? null,
  };
}
