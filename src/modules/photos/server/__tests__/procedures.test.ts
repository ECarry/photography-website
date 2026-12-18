import { describe, it, expect, beforeEach, vi } from "vitest";
import { createAuthedCaller, buildPhotoInput } from "@/test/helpers";
import { db } from "@/db";
import { photos, citySets } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/modules/auth/lib/get-session";
import { publicCitySets } from "@/modules/cities/server/public-city-sets";

// Clean up test data before each test
beforeEach(async () => {
  await db.delete(citySets);
  await db.delete(photos);
});

describe("photos.create", () => {
  it("shows a public regional cover even when the first photo was private", async () => {
    const caller = createAuthedCaller();
    const location = { country: "Japan", countryCode: "JP", region: "Tokyo" };
    await caller.photos.create(
      buildPhotoInput({ ...location, city: "Shibuya", visibility: "private" }),
    );
    expect(await publicCitySets()).toEqual([]);

    const photo = await caller.photos.create(
      buildPhotoInput({ ...location, city: "Shinjuku", url: "photos/public.jpg" }),
    );
    expect(await publicCitySets().limit(1)).toMatchObject([
      {
        city: "Tokyo",
        coverPhotoId: photo.id,
        coverPhoto: { url: photo.url },
      },
    ]);
  });

  it("keeps a public cover when a favorite is added", async () => {
    const caller = createAuthedCaller();
    const location = { country: "France", countryCode: "FR", city: "Paris" };
    const first = await caller.photos.create(buildPhotoInput(location));
    await caller.photos.create(
      buildPhotoInput({ ...location, isFavorite: true }),
    );
    expect(await publicCitySets()).toMatchObject([{ coverPhotoId: first.id }]);
  });

  it("should insert a photo and return it", async () => {
    const caller = createAuthedCaller();
    const input = buildPhotoInput();

    const result = await caller.photos.create(input);

    expect(result).toBeDefined();
    expect(result.title).toBe("Test Photo");
    expect(result.url).toBe("photos/test-photo.jpg");
    expect(result.id).toBeDefined();
  });

  it("should create a city set when photo has location data", async () => {
    const caller = createAuthedCaller();
    const input = buildPhotoInput({
      country: "United States",
      countryCode: "US",
      city: "New York",
      region: "New York",
    });

    await caller.photos.create(input);

    // Verify city set was created
    const [citySet] = await db
      .select()
      .from(citySets)
      .where(eq(citySets.city, "New York"));

    expect(citySet).toBeDefined();
    expect(citySet.country).toBe("United States");
    expect(citySet.photoCount).toBe(1);
  });

  it("should increment city set photo count for same city", async () => {
    const caller = createAuthedCaller();
    const baseInput = {
      country: "United States",
      countryCode: "US",
      city: "New York",
      region: "New York",
    };

    await caller.photos.create(
      buildPhotoInput({ ...baseInput, title: "Photo 1" }),
    );
    await caller.photos.create(
      buildPhotoInput({ ...baseInput, title: "Photo 2" }),
    );

    const [citySet] = await db
      .select()
      .from(citySets)
      .where(eq(citySets.city, "New York"));

    expect(citySet.photoCount).toBe(2);
  });

  it("should use region as city name for JP country code", async () => {
    const caller = createAuthedCaller();
    const input = buildPhotoInput({
      country: "Japan",
      countryCode: "JP",
      city: "Shibuya",
      region: "Tokyo",
    });

    await caller.photos.create(input);

    const [citySet] = await db
      .select()
      .from(citySets)
      .where(eq(citySets.city, "Tokyo"));

    expect(citySet).toBeDefined();
    expect(citySet.city).toBe("Tokyo");
  });

  it("should remove the JP city set when its last photo is deleted", async () => {
    const caller = createAuthedCaller();
    const photo = await caller.photos.create(
      buildPhotoInput({
        country: "Japan",
        countryCode: "JP",
        city: "Shibuya",
        region: "Tokyo",
      }),
    );

    await caller.photos.remove({ id: photo.id });

    const citySetsForTokyo = await db
      .select()
      .from(citySets)
      .where(eq(citySets.city, "Tokyo"));

    expect(citySetsForTokyo).toHaveLength(0);
  });

  it("should not create city set when no location data", async () => {
    const caller = createAuthedCaller();
    const input = buildPhotoInput();

    await caller.photos.create(input);

    const allCitySets = await db.select().from(citySets);
    expect(allCitySets).toHaveLength(0);
  });

  it("should reject unauthenticated requests", async () => {
    // Override getSession to return null (unauthenticated)
    vi.mocked(getSession).mockResolvedValueOnce(null);

    const caller = createAuthedCaller();
    const input = buildPhotoInput();

    await expect(caller.photos.create(input)).rejects.toThrow("UNAUTHORIZED");
  });
});

describe("photos.update", () => {
  it("should update photo fields and updatedAt", async () => {
    const caller = createAuthedCaller();
    const photo = await caller.photos.create(buildPhotoInput());

    const updated = await caller.photos.update({
      id: photo.id,
      title: "Updated Title",
    });

    expect(updated.title).toBe("Updated Title");
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(photo.updatedAt).getTime(),
    );
  });

  it("should return NOT_FOUND for non-existent photo", async () => {
    const caller = createAuthedCaller();

    await expect(
      caller.photos.update({
        id: "00000000-0000-0000-0000-000000000000",
        title: "Nope",
      }),
    ).rejects.toThrow("NOT_FOUND");
  });

  it("should persist editable EXIF fields", async () => {
    const caller = createAuthedCaller();
    const photo = await caller.photos.create(buildPhotoInput());

    const updated = await caller.photos.update({
      id: photo.id,
      make: "Camera Co.",
      model: "Model X",
      lensModel: "Prime 35mm",
      focalLength: 35,
      focalLength35mm: 35,
      fNumber: 2.8,
      iso: 400,
      exposureTime: 0.01,
      exposureCompensation: 0.5,
    });

    expect(updated).toMatchObject({
      make: "Camera Co.",
      model: "Model X",
      lensModel: "Prime 35mm",
      focalLength: 35,
      focalLength35mm: 35,
      fNumber: 2.8,
      iso: 400,
      exposureTime: 0.01,
      exposureCompensation: 0.5,
    });
  });

  it("should move a photo between city sets when its location changes", async () => {
    const caller = createAuthedCaller();
    const photo = await caller.photos.create(
      buildPhotoInput({
        country: "France",
        countryCode: "FR",
        city: "Paris",
        region: "Ile-de-France",
      }),
    );

    const updated = await caller.photos.update({
      id: photo.id,
      latitude: 42.36,
      longitude: -71.06,
      country: "United States",
      countryCode: "US",
      region: "Massachusetts",
      city: "Boston",
      district: null,
      fullAddress: "Boston, MA, United States",
      placeFormatted: "Boston, MA",
    });

    expect(updated.city).toBe("Boston");
    expect(
      await db.select().from(citySets).where(eq(citySets.city, "Paris")),
    ).toHaveLength(0);
    const [boston] = await db
      .select()
      .from(citySets)
      .where(eq(citySets.city, "Boston"));
    expect(boston).toMatchObject({
      country: "United States",
      countryCode: "US",
      photoCount: 1,
      coverPhotoId: photo.id,
    });
  });

  it("should not make a public city cover private", async () => {
    const caller = createAuthedCaller();
    const photo = await caller.photos.create(
      buildPhotoInput({
        country: "France",
        countryCode: "FR",
        city: "Paris",
        visibility: "public",
      }),
    );

    await expect(
      caller.photos.update({ id: photo.id, visibility: "private" }),
    ).rejects.toThrow(
      "Choose another public cover photo before making this photo private",
    );
  });
});

describe("photos.getOne", () => {
  it("should return a photo by id", async () => {
    const caller = createAuthedCaller();
    const created = await caller.photos.create(buildPhotoInput());

    const photo = await caller.photos.getOne({ id: created.id });

    expect(photo).toBeDefined();
    expect(photo.id).toBe(created.id);
  });

  it("should return NOT_FOUND for a missing photo", async () => {
    const caller = createAuthedCaller();
    await expect(
      caller.photos.getOne({ id: "00000000-0000-0000-0000-000000000000" }),
    ).rejects.toThrow("NOT_FOUND");
  });
});

describe("photos.getMany", () => {
  it("should return paginated results", async () => {
    const caller = createAuthedCaller();

    // Create 3 photos
    for (let i = 0; i < 3; i++) {
      await caller.photos.create(
        buildPhotoInput({
          title: `Photo ${i}`,
          dateTimeOriginal: new Date(2024, 0, i + 1),
        }),
      );
    }

    const result = await caller.photos.getMany({ page: 1, pageSize: 2 });

    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(3);
    expect(result.totalPages).toBe(2);
  });

  it("should filter by search term", async () => {
    const caller = createAuthedCaller();
    await caller.photos.create(buildPhotoInput({ title: "Sunset Beach" }));
    await caller.photos.create(buildPhotoInput({ title: "Mountain View" }));

    const result = await caller.photos.getMany({ search: "sunset" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].title).toBe("Sunset Beach");
  });

  it("should escape LIKE wildcards in search", async () => {
    const caller = createAuthedCaller();
    await caller.photos.create(buildPhotoInput({ title: "100% Pure" }));
    await caller.photos.create(buildPhotoInput({ title: "100 Days" }));

    // Search for literal "100%" — should only match "100% Pure", not "100 Days"
    const result = await caller.photos.getMany({ search: "100%" });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].title).toBe("100% Pure");
  });

  it("should reject non-positive page numbers", async () => {
    const caller = createAuthedCaller();
    await expect(caller.photos.getMany({ page: 0 })).rejects.toThrow();
  });

  it("should put undated photos after dated photos in descending order", async () => {
    const caller = createAuthedCaller();
    const dated = await caller.photos.create(
      buildPhotoInput({ dateTimeOriginal: new Date("2024-01-01T00:00:00Z") }),
    );
    const undated = await caller.photos.create(buildPhotoInput());

    const result = await caller.photos.getMany({ orderBy: "desc" });

    expect(result.items.map((photo) => photo.id)).toEqual([
      dated.id,
      undated.id,
    ]);
  });

  it("should filter by visibility, favorite, city, and description search", async () => {
    const caller = createAuthedCaller();
    await caller.photos.create(
      buildPhotoInput({
        title: "Evening",
        description: "Misty mountain at dusk",
        visibility: "public",
        isFavorite: true,
        city: "Kyoto",
      }),
    );
    await caller.photos.create(
      buildPhotoInput({
        title: "Evening",
        description: "Misty mountain at dusk",
        visibility: "private",
        isFavorite: true,
        city: "Kyoto",
      }),
    );

    const result = await caller.photos.getMany({
      visibility: "public",
      favorite: "favorites",
      city: "Kyoto",
      search: "mountain",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].visibility).toBe("public");
  });
});

describe("photos.bulkUpdate", () => {
  it("updates the requested fields on selected photos", async () => {
    const caller = createAuthedCaller();
    const first = await caller.photos.create(buildPhotoInput());
    const second = await caller.photos.create(buildPhotoInput());

    const result = await caller.photos.bulkUpdate({
      ids: [first.id, second.id],
      visibility: "public",
      isFavorite: true,
    });

    expect(result.updatedCount).toBe(2);
    const updatedFirst = await caller.photos.getOne({ id: first.id });
    const updatedSecond = await caller.photos.getOne({ id: second.id });
    expect(updatedFirst).toMatchObject({
      visibility: "public",
      isFavorite: true,
    });
    expect(updatedSecond).toMatchObject({
      visibility: "public",
      isFavorite: true,
    });
  });
});

describe("dashboard.getDashboardStats", () => {
  it("counts undated photos and compares yearly country visits consistently", async () => {
    const caller = createAuthedCaller();
    const currentYear = new Date().getFullYear();

    await caller.photos.create(buildPhotoInput({ title: "Undated 1" }));
    await caller.photos.create(buildPhotoInput({ title: "Undated 2" }));
    await caller.photos.create(
      buildPhotoInput({
        title: "This year",
        country: "France",
        countryCode: "FR",
        dateTimeOriginal: new Date(currentYear, 5, 1),
      }),
    );
    await caller.photos.create(
      buildPhotoInput({
        title: "Last year",
        country: "Japan",
        countryCode: "JP",
        dateTimeOriginal: new Date(currentYear - 1, 5, 1),
      }),
    );

    const stats = await caller.dashboard.getDashboardStats();

    expect(stats.totalPhotos).toBe(4);
    expect(stats.thisYearPhotos).toBe(1);
    expect(stats.thisYearCountries).toBe(1);
    expect(stats.lastYearCountries).toBe(1);
    expect(stats.countriesPercentChange).toBe(0);
  });
});

describe("city.getOne", () => {
  it("returns private as well as public photos to the dashboard", async () => {
    const caller = createAuthedCaller();
    const cityLocation = {
      country: "Japan",
      countryCode: "JP",
      city: "Tokyo",
      region: "Tokyo",
    };

    await caller.photos.create(
      buildPhotoInput({
        ...cityLocation,
        visibility: "public",
      }),
    );
    await caller.photos.create(
      buildPhotoInput({
        ...cityLocation,
        visibility: "private",
      }),
    );

    const result = await caller.city.getOne({ city: "Tokyo" });

    expect(result?.photos).toHaveLength(2);
  });
});

describe("city.updateCoverPhoto", () => {
  it("rejects private photos as city covers", async () => {
    const caller = createAuthedCaller();
    await caller.photos.create(
      buildPhotoInput({
        country: "France",
        countryCode: "FR",
        city: "Paris",
        visibility: "public",
      }),
    );
    const privatePhoto = await caller.photos.create(
      buildPhotoInput({
        country: "France",
        countryCode: "FR",
        city: "Paris",
        visibility: "private",
      }),
    );
    const [citySet] = await db
      .select()
      .from(citySets)
      .where(eq(citySets.city, "Paris"));

    await expect(
      caller.city.updateCoverPhoto({
        cityId: citySet.id,
        photoId: privatePhoto.id,
      }),
    ).rejects.toThrow("Only public photos can be used as a city cover");
  });
});

describe("photos.remove", () => {
  it("decrements the city only once for concurrent deletes of the same photo", async () => {
    const caller = createAuthedCaller();
    const location = { country: "France", countryCode: "FR", city: "Paris" };
    const cover = await caller.photos.create(buildPhotoInput(location));
    const other = await caller.photos.create(buildPhotoInput(location));

    const results = await Promise.allSettled([
      caller.photos.remove({ id: cover.id }),
      caller.photos.remove({ id: cover.id }),
    ]);

    expect(results.find((r) => r.status === "fulfilled")).toMatchObject({
      value: { id: cover.id },
    });
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { code: "NOT_FOUND" },
    });
    expect(await db.select().from(citySets)).toMatchObject([
      { coverPhotoId: other.id, photoCount: 1 },
    ]);
  });

  it("removes the city when its last two photos are deleted concurrently", async () => {
    const caller = createAuthedCaller();
    const location = { country: "Japan", countryCode: "JP", region: "Tokyo" };
    const first = await caller.photos.create(buildPhotoInput(location));
    const second = await caller.photos.create(buildPhotoInput(location));

    await Promise.all([
      caller.photos.remove({ id: first.id }),
      caller.photos.remove({ id: second.id }),
    ]);

    expect(await db.select().from(citySets)).toEqual([]);
    expect(await db.select().from(photos)).toEqual([]);
  });

  it("replaces a deleted cover with a public favorite in the same region", async () => {
    const caller = createAuthedCaller();
    const location = { country: "Japan", countryCode: "JP", region: "Tokyo" };
    const cover = await caller.photos.create(
      buildPhotoInput({ ...location, city: "Shibuya" }),
    );
    await caller.photos.create(
      buildPhotoInput({ ...location, visibility: "private", isFavorite: true }),
    );
    await caller.photos.create(buildPhotoInput(location));
    const favorite = await caller.photos.create(
      buildPhotoInput({ ...location, city: "Shinjuku", isFavorite: true }),
    );

    await caller.photos.remove({ id: cover.id });

    expect(await db.select().from(citySets)).toMatchObject([
      { coverPhotoId: favorite.id, photoCount: 3 },
    ]);
  });

  it("retains a private-only city without exposing it after cover deletion", async () => {
    const caller = createAuthedCaller();
    const location = { country: "France", countryCode: "FR", city: "Paris" };
    const cover = await caller.photos.create(buildPhotoInput(location));
    const remaining = await caller.photos.create(
      buildPhotoInput({ ...location, visibility: "private" }),
    );

    await caller.photos.remove({ id: cover.id });

    expect(await db.select().from(citySets)).toMatchObject([
      { coverPhotoId: remaining.id, photoCount: 1 },
    ]);
    expect(await publicCitySets()).toEqual([]);
  });

  it("should delete a photo", async () => {
    const caller = createAuthedCaller();
    const photo = await caller.photos.create(buildPhotoInput());

    const deleted = await caller.photos.remove({ id: photo.id });
    expect(deleted.id).toBe(photo.id);

    // Verify it's gone
    await expect(caller.photos.getOne({ id: photo.id })).rejects.toThrow(
      "NOT_FOUND",
    );
  });

  it("should delete city set when last photo is removed", async () => {
    const caller = createAuthedCaller();
    const photo = await caller.photos.create(
      buildPhotoInput({
        country: "France",
        countryCode: "FR",
        city: "Paris",
        region: "Île-de-France",
      }),
    );

    await caller.photos.remove({ id: photo.id });

    const allCitySets = await db
      .select()
      .from(citySets)
      .where(eq(citySets.city, "Paris"));

    expect(allCitySets).toHaveLength(0);
  });

  it("should decrement city set count when non-cover photo removed", async () => {
    const caller = createAuthedCaller();

    const photo1 = await caller.photos.create(
      buildPhotoInput({
        title: "Photo 1",
        country: "France",
        countryCode: "FR",
        city: "Paris",
        region: "Île-de-France",
      }),
    );

    const photo2 = await caller.photos.create(
      buildPhotoInput({
        title: "Photo 2",
        country: "France",
        countryCode: "FR",
        city: "Paris",
        region: "Île-de-France",
      }),
    );

    // Remove the second photo (not the cover)
    await caller.photos.remove({ id: photo2.id });

    const [citySet] = await db
      .select()
      .from(citySets)
      .where(eq(citySets.city, "Paris"));

    expect(citySet.photoCount).toBe(1);
    expect(citySet.coverPhotoId).toBe(photo1.id);
  });

  it("should return NOT_FOUND for non-existent photo", async () => {
    const caller = createAuthedCaller();

    await expect(
      caller.photos.remove({ id: "00000000-0000-0000-0000-000000000000" }),
    ).rejects.toThrow("Photo not found");
  });
});
