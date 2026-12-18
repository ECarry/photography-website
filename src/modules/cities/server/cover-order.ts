import { asc, desc, sql } from "drizzle-orm";
import { photos } from "@/db/schema";

export function fallbackCoverOrder() {
  return [
    desc(photos.isFavorite),
    sql`${photos.dateTimeOriginal} DESC NULLS LAST`,
    desc(photos.createdAt),
    asc(photos.id),
  ];
}
