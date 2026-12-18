import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { citySets, photos } from "@/db/schema";
import { publicCityPhotoMatch } from "../city-set-location";

export function publicCityCovers(citySetId?: string) {
  // Rank only public members, then apply the homepage limit to cities, not photos.
  return db
    .selectDistinctOn([citySets.id], {
      citySetId: citySets.id,
      photoId: sql<string>`${photos.id}`.as("public_cover_id"),
    })
    .from(citySets)
    .innerJoin(photos, publicCityPhotoMatch())
    .where(citySetId ? eq(citySets.id, citySetId) : undefined)
    .orderBy(
      citySets.id,
      desc(sql`(${photos.id} = ${citySets.coverPhotoId})`),
      desc(photos.isFavorite),
      sql`${photos.dateTimeOriginal} DESC NULLS LAST`,
      desc(photos.createdAt),
      asc(photos.id),
    )
    .as("covers");
}

export function publicCitySets() {
  const covers = publicCityCovers();
  return db
    .select({
      id: citySets.id,
      country: citySets.country,
      countryCode: citySets.countryCode,
      city: citySets.city,
      coverPhotoId: photos.id,
      coverPhoto: {
        url: photos.url,
        title: photos.title,
        blurData: photos.blurData,
      },
    })
    .from(citySets)
    .innerJoin(covers, eq(covers.citySetId, citySets.id))
    .innerJoin(photos, eq(photos.id, covers.photoId))
    .orderBy(desc(citySets.updatedAt), asc(citySets.id));
}
