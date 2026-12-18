import { DEFAULT_PAGE, DEFAULT_PHOTO_PAGE_SIZE, PHOTO_PAGE_SIZES } from "@/constants";
import {
  createLoader,
  parseAsInteger,
  parseAsNumberLiteral,
  parseAsString,
  parseAsStringEnum,
} from "nuqs/server";

export const filtersSearchParams = {
  search: parseAsString.withDefault("").withOptions({ clearOnDefault: true }),
  page: parseAsInteger
    .withDefault(DEFAULT_PAGE)
    .withOptions({ clearOnDefault: true }),
  pageSize: parseAsNumberLiteral(PHOTO_PAGE_SIZES)
    .withDefault(DEFAULT_PHOTO_PAGE_SIZE)
    .withOptions({ clearOnDefault: true }),
  orderBy: parseAsStringEnum(["asc", "desc"] as const)
    .withDefault("desc")
    .withOptions({ clearOnDefault: true }),
  visibility: parseAsStringEnum(["all", "public", "private"] as const)
    .withDefault("all")
    .withOptions({ clearOnDefault: true }),
  favorite: parseAsStringEnum(["all", "favorites", "not-favorites"] as const)
    .withDefault("all")
    .withOptions({ clearOnDefault: true }),
  city: parseAsString.withDefault("").withOptions({ clearOnDefault: true }),
};

export const loadSearchParams = createLoader(filtersSearchParams);

export const clearedPhotoFilters = {
  search: null,
  page: null,
  orderBy: null,
  visibility: null,
  favorite: null,
  city: null,
};
