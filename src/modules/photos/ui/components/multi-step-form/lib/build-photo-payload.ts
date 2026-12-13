import type { AddressData } from "@/modules/mapbox/hooks/use-get-address";
import { photoAddressFields } from "@/modules/photos/lib/photo-location";
import type { PhotoFormData } from "../types";

export function buildPhotoPayload(data: PhotoFormData, address: AddressData) {
  const { imageInfo, ...fields } = data;
  if (!data.url || !imageInfo) return null;
  delete fields.exif;
  const { width, height, blurhash } = imageInfo;
  const hasLocation = fields.latitude != null && fields.longitude != null;
  return {
    ...fields,
    width,
    height,
    aspectRatio: width / height,
    blurData: blurhash,
    ...photoAddressFields(hasLocation ? address : null),
  };
}
