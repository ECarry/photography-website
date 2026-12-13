import { QueryClient } from "@tanstack/react-query";
import { createTRPCClient } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { describe, expect, it, vi } from "vitest";
import type { AppRouter } from "@/trpc/routers/_app";
import { cityQueries } from "../lib/city-query-utils";
import type { CityPhoto } from "../types";

vi.unmock("react");

function setup() {
  const client = new QueryClient();
  const trpc = createTRPCOptionsProxy<AppRouter>({
    client: createTRPCClient<AppRouter>({ links: [] }),
    queryClient: client,
  });
  const city = {
    id: "city",
    city: "Tokyo",
    country: "Japan",
    countryCode: "JP",
    description: null,
    photoCount: 2,
    coverPhotoId: "first",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const photos = ["first", "second"].map((id) => ({
    id,
    title: id,
    url: `${id}.jpg`,
    blurData: `${id}-blur`,
    visibility: "public",
    isFavorite: false,
  })) as CityPhoto[];
  const detail = trpc.city.getOne.queryKey({ city: city.city });
  const list = trpc.city.getMany.queryKey();
  client.setQueryData(detail, { ...city, photos });
  client.setQueryData(list, [
    {
      ...city,
      coverPhotoUrl: photos[0].url,
      coverPhotoTitle: photos[0].title,
      coverPhotoBlurData: photos[0].blurData,
    },
  ]);
  return {
    client,
    trpc,
    detail,
    list,
    queries: cityQueries(client, trpc, city.city),
  };
}

describe("city cache updates", () => {
  it("rolls back both covers without losing a newer favorite or note", async () => {
    const { client, detail, list, queries } = setup();
    const rollback = await queries.setCover({
      cityId: "city",
      photoId: "second",
    });
    expect(client.getQueryData(detail)?.coverPhotoId).toBe("second");
    expect(client.getQueryData(list)?.[0]).toMatchObject({
      coverPhotoId: "second",
      coverPhotoUrl: "second.jpg",
      coverPhotoTitle: "second",
      coverPhotoBlurData: "second-blur",
    });
    await queries.updatePhoto({ id: "first", isFavorite: true });
    client.setQueryData(list, (rows) =>
      rows?.map((row) => ({ ...row, description: "New note" })),
    );
    rollback?.();
    expect(client.getQueryData(detail)?.coverPhotoId).toBe("first");
    expect(client.getQueryData(detail)?.photos[0].isFavorite).toBe(true);
    expect(client.getQueryData(list)?.[0]).toMatchObject({
      coverPhotoId: "first",
      coverPhotoUrl: "first.jpg",
      coverPhotoTitle: "first",
      coverPhotoBlurData: "first-blur",
      description: "New note",
    });
  });

  it("keeps a concurrent cover change when a favorite update fails", async () => {
    const { client, detail, queries } = setup();
    const rollback = await queries.updatePhoto({
      id: "second",
      isFavorite: true,
    });
    expect(client.getQueryData(detail)?.photos[1].isFavorite).toBe(true);
    await queries.setCover({ cityId: "city", photoId: "second" });
    rollback?.();
    expect(client.getQueryData(detail)?.photos[1].isFavorite).toBe(false);
    expect(client.getQueryData(detail)?.coverPhotoId).toBe("second");
  });

  it("does not show private photos as new covers", async () => {
    const { client, detail, list, queries } = setup();
    await queries.updatePhoto({ id: "second", visibility: "private" });
    await queries.setCover({ cityId: "city", photoId: "second" });
    expect(client.getQueryData(detail)?.coverPhotoId).toBe("first");
    expect(client.getQueryData(list)?.[0].coverPhotoId).toBe("first");
  });

  it("invalidates both homepage limits without invalidating unrelated cities", async () => {
    const { client, trpc, queries } = setup();
    const keys = [9, 12].map((limit) =>
      trpc.home.getCitySets.queryKey({ limit }),
    );
    for (const key of keys) client.setQueryData(key, []);
    const other = trpc.city.getOne.queryKey({ city: "Osaka" });
    client.setQueryData(other, null);
    await queries.invalidate();
    for (const key of keys)
      expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(client.getQueryState(other)?.isInvalidated).toBe(false);
  });
});
