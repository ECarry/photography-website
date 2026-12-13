import type { QueryClient } from "@tanstack/react-query";
import type { useTRPC } from "@/trpc/client";
import type { CityGetMany, CityPhoto } from "../types";

type Cover = Pick<
  CityGetMany[number],
  "coverPhotoId" | "coverPhotoUrl" | "coverPhotoBlurData" | "coverPhotoTitle"
>;
type PhotoChanges = Partial<Pick<CityPhoto, "visibility" | "isFavorite">>;

export function cityQueries(
  client: QueryClient,
  trpc: ReturnType<typeof useTRPC>,
  city: string,
) {
  const detail = trpc.city.getOne.queryKey({ city });
  const list = trpc.city.getMany.queryKey();

  async function invalidate() {
    await Promise.all([
      client.invalidateQueries({ queryKey: detail }),
      client.invalidateQueries({ queryKey: list }),
      client.invalidateQueries(trpc.home.getCitySets.queryFilter()),
      client.invalidateQueries(trpc.travel.getCitySets.queryFilter()),
    ]);
  }

  async function setCover({
    cityId,
    photoId,
  }: {
    cityId: string;
    photoId: string;
  }) {
    await Promise.all([
      client.cancelQueries({ queryKey: detail }),
      client.cancelQueries({ queryKey: list }),
    ]);
    const previous = client.getQueryData(detail);
    const photo = previous?.photos.find((item) => item.id === photoId);
    if (!previous || previous.id !== cityId || photo?.visibility !== "public")
      return;

    const row = client.getQueryData(list)?.find((item) => item.id === cityId);
    function updateRow(cover: Cover, expectedId: string) {
      client.setQueryData(list, (cities) =>
        cities?.map((item) =>
          item.id === cityId && item.coverPhotoId === expectedId
            ? { ...item, ...cover }
            : item,
        ),
      );
    }

    client.setQueryData(detail, { ...previous, coverPhotoId: photoId });
    if (row) {
      updateRow(
        {
          coverPhotoId: photoId,
          coverPhotoUrl: photo.url,
          coverPhotoBlurData: photo.blurData,
          coverPhotoTitle: photo.title,
        },
        row.coverPhotoId,
      );
    }

    // A favorite or description edit can finish while the cover request is pending.
    return () => {
      client.setQueryData(detail, (current) =>
        current?.coverPhotoId === photoId
          ? { ...current, coverPhotoId: previous.coverPhotoId }
          : current,
      );
      if (row) {
        const {
          coverPhotoId,
          coverPhotoUrl,
          coverPhotoBlurData,
          coverPhotoTitle,
        } = row;
        updateRow(
          { coverPhotoId, coverPhotoUrl, coverPhotoBlurData, coverPhotoTitle },
          photoId,
        );
      }
    };
  }

  async function updatePhoto({
    id,
    visibility,
    isFavorite,
  }: PhotoChanges & { id?: string }) {
    await client.cancelQueries({ queryKey: detail });
    const previous = client
      .getQueryData(detail)
      ?.photos.find((photo) => photo.id === id);
    if (!previous) return;

    function patch(changes: PhotoChanges) {
      client.setQueryData(
        detail,
        (current) =>
          current && {
            ...current,
            photos: current.photos.map((photo) =>
              photo.id === id ? { ...photo, ...changes } : photo,
            ),
          },
      );
    }

    if (visibility !== undefined) {
      patch({ visibility });
      return () => patch({ visibility: previous.visibility });
    }
    if (isFavorite !== undefined) {
      patch({ isFavorite });
      return () => patch({ isFavorite: previous.isFavorite });
    }
  }

  return { invalidate, setCover, updatePhoto };
}
