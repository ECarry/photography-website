import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "@/trpc/init";
import { desc, eq, and, getTableColumns } from "drizzle-orm";
import { citySets, photos } from "@/db/schema";
import { TRPCError } from "@trpc/server";
import { db } from "@/db";
import { CACHE_TAGS, createCachedQuery } from "@/lib/cache";
import { getCitySetPhotoNameColumn } from "@/modules/cities/city-set-location";
import {
  publicCityCovers,
  publicCitySets,
} from "@/modules/cities/server/public-city-sets";

const getCitySetsCached = createCachedQuery(
  async () => publicCitySets(),
  ["travel.getCitySets.v2"],
  { tags: [CACHE_TAGS.photos] },
);

const getOneCached = createCachedQuery(
  async (citySetId: string) => {
    const covers = publicCityCovers(citySetId);
    const [citySet] = await db
      .select({ ...getTableColumns(citySets), coverPhotoId: covers.photoId })
      .from(citySets)
      .innerJoin(covers, eq(covers.citySetId, citySets.id));

    if (!citySet) {
      return null;
    }

    // Match the same city/region field used when this city set was created.
    const photoCityColumn = getCitySetPhotoNameColumn(citySet.countryCode);
    const cityPhotos = await db
      .select()
      .from(photos)
      .where(
        and(
          eq(photos.country, citySet.country),
          eq(photos.countryCode, citySet.countryCode),
          eq(photoCityColumn, citySet.city),
          eq(photos.visibility, "public"),
        ),
      )
      .orderBy(desc(photos.dateTimeOriginal), desc(photos.createdAt));

    if (cityPhotos.length === 0) {
      return null;
    }

    const publicCoverPhoto =
      cityPhotos.find((photo) => photo.id === citySet.coverPhotoId) ??
      cityPhotos[0];

    return {
      ...citySet,
      coverPhotoId: publicCoverPhoto.id,
      photoCount: cityPhotos.length,
      photos: cityPhotos,
    };
  },
  ["travel.getOne.v2"],
  { tags: [CACHE_TAGS.photos] },
);

export const travelRouter = createTRPCRouter({
  getCitySets: publicProcedure.query(async () => {
    return getCitySetsCached();
  }),
  resolveLegacyCity: publicProcedure
    .input(
      z.object({
        city: z.string().trim().min(1),
      }),
    )
    .query(async ({ input }) => {
      const matches = (await getCitySetsCached()).filter(
        (citySet) => citySet.city === input.city,
      );

      if (matches.length === 0) {
        return { status: "not-found" as const };
      }
      if (matches.length > 1) {
        return { status: "ambiguous" as const };
      }

      return {
        status: "found" as const,
        citySetId: matches[0].id,
        city: matches[0].city,
      };
    }),
  getOne: publicProcedure
    .input(
      z.object({
        citySetId: z.uuid(),
      }),
    )
    .query(async ({ input }) => {
      const data = await getOneCached(input.citySetId);

      if (!data) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "City not found",
        });
      }

      return data;
    }),
});
