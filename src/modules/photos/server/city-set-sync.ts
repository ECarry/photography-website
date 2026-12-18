import { and, eq, exists, sql, type SQL } from "drizzle-orm";
import type { DatabaseExecutor } from "@/db/atomic-execute";
import {
  cityPhotoMatch,
  getCitySetName,
  type CitySetLocation,
} from "@/modules/cities/city-set-location";
import { citySets, photos } from "@/db/schema";
import { fallbackCoverOrder } from "@/modules/cities/server/cover-order";

type Photo = typeof photos.$inferSelect;
type CitySetPhoto = CitySetLocation & {
  id: string;
  country?: string | null;
};

export function buildCitySetUpsertQuery(
  database: DatabaseExecutor,
  photo: CitySetPhoto,
) {
  const cityName = getCitySetName(photo);
  if (!photo.country || !photo.countryCode || !cityName) return null;

  return database
    .insert(citySets)
    .values({
      country: photo.country,
      countryCode: photo.countryCode,
      city: cityName,
      photoCount: 1,
      coverPhotoId: photo.id,
    })
    .onConflictDoUpdate({
      target: [citySets.country, citySets.city],
      set: {
        countryCode: photo.countryCode,
        photoCount: sql`${citySets.photoCount} + 1`,
        coverPhotoId: sql`COALESCE(${citySets.coverPhotoId}, ${photo.id})`,
        updatedAt: new Date(),
      },
    });
}

export async function addPhotoToCitySet(
  database: DatabaseExecutor,
  photo: CitySetPhoto,
) {
  const query = buildCitySetUpsertQuery(database, photo);
  if (query) await query;
}

function buildCitySetRemovalQueries(
  database: DatabaseExecutor,
  photoId: string,
  cityCondition: SQL,
) {
  // The non-null FK needs a private fallback only when no public member remains.
  const replacementCoverPhoto = sql`(
    SELECT ${photos.id}
    FROM ${photos}
    WHERE ${cityPhotoMatch()} AND ${photos.id} != ${photoId}
    ORDER BY (${photos.visibility} = 'public') DESC,
      ${sql.join(fallbackCoverOrder(), sql`, `)}
    LIMIT 1
  )`;

  return [
    database
      .delete(citySets)
      .where(sql`${cityCondition} AND ${citySets.photoCount} <= 1`),
    database
      .update(citySets)
      .set({
        photoCount: sql`${citySets.photoCount} - 1`,
        coverPhotoId: sql`CASE
          WHEN ${citySets.coverPhotoId} = ${photoId}
          THEN COALESCE(${replacementCoverPhoto}, ${citySets.coverPhotoId})
          ELSE ${citySets.coverPhotoId}
        END`,
        updatedAt: new Date(),
      })
      .where(sql`${cityCondition} AND ${citySets.photoCount} > 1`),
  ] as const;
}

export function buildPhotoRemovalBatch(
  database: DatabaseExecutor,
  photoId: string,
) {
  const target = eq(photos.id, photoId);
  const cityCondition = exists(
    database
      .select({ id: photos.id })
      .from(photos)
      .where(and(target, cityPhotoMatch())),
  );

  // Separate statements give waiting deletes a fresh READ COMMITTED snapshot.
  // NO KEY UPDATE allows another transaction's cover FK check to take KEY SHARE.
  return [
    database
      .select({ id: photos.id })
      .from(photos)
      .where(target)
      .for("no key update"),
    database
      .select({ id: citySets.id })
      .from(citySets)
      .where(cityCondition)
      .for("update"),
    ...buildCitySetRemovalQueries(database, photoId, cityCondition),
    database.delete(photos).where(target).returning(),
  ] as const;
}

export function buildCitySetSyncQueries(
  database: DatabaseExecutor,
  previousPhoto: Photo,
  updatedPhoto: Photo,
) {
  const previousCity = getCitySetName(previousPhoto);
  const updatedCity = getCitySetName(updatedPhoto);
  const isSameCity =
    previousPhoto.country === updatedPhoto.country &&
    previousCity === updatedCity;

  if (isSameCity) {
    if (
      updatedPhoto.country &&
      updatedCity &&
      updatedPhoto.countryCode &&
      previousPhoto.countryCode !== updatedPhoto.countryCode
    ) {
      return [
        database
          .update(citySets)
          .set({
            countryCode: updatedPhoto.countryCode,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(citySets.country, updatedPhoto.country),
              eq(citySets.city, updatedCity),
            ),
          ),
      ];
    }
    return [];
  }

  const addCitySet = buildCitySetUpsertQuery(database, updatedPhoto);
  const previousCityCondition =
    previousPhoto.country && previousPhoto.countryCode && previousCity
      ? and(
          eq(citySets.country, previousPhoto.country),
          eq(citySets.countryCode, previousPhoto.countryCode),
          eq(citySets.city, previousCity),
        )
      : undefined;
  return [
    ...(previousCityCondition
      ? buildCitySetRemovalQueries(
          database,
          previousPhoto.id,
          previousCityCondition,
        )
      : []),
    ...(addCitySet ? [addCitySet] : []),
  ];
}

export async function syncPhotoCitySet(
  database: DatabaseExecutor,
  previousPhoto: Photo,
  updatedPhoto: Photo,
) {
  for (const query of buildCitySetSyncQueries(
    database,
    previousPhoto,
    updatedPhoto,
  )) {
    await query;
  }
}
