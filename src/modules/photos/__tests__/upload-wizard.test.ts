import { describe, expect, it, vi } from "vitest";
import { buildPhotoPayload } from "../ui/components/multi-step-form/lib/build-photo-payload";
import { createPendingUploads } from "../ui/components/multi-step-form/lib/pending-uploads";
import {
  initialUpload,
  uploadReducer,
} from "../ui/components/multi-step-form/lib/upload-reducer";

vi.mock("@/modules/mapbox/hooks/use-get-address", () => ({}));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));

const imageInfo = {
  width: 300,
  height: 200,
  aspectRatio: 1.5,
  blurhash: "preview",
};
const uploaded = uploadReducer(initialUpload, {
  type: "uploaded",
  url: "photos/first.jpg",
  imageInfo,
  exif: {
    model: "Camera",
    iso: 100,
    latitude: 0,
    longitude: 120,
    gpsAltitude: 10,
  },
});

describe("photo upload wizard", () => {
  it("applies EXIF once and preserves edits when revisiting the same file", () => {
    const metadata = uploadReducer(uploaded, { type: "next", step: 0 });
    expect(metadata.data.iso).toBe(100);
    const back = uploadReducer(metadata, {
      type: "back",
      step: 1,
      draft: { iso: 200, model: "", exposureCompensation: 0, title: "Harbor" },
    });
    const next = uploadReducer(back, { type: "next", step: 0 });
    expect(next.data).toMatchObject({
      iso: 200,
      model: "",
      exposureCompensation: 0,
      title: "Harbor",
    });
    expect(uploadReducer(next, { type: "next", step: 0 }).step).toBe(1);
  });

  it("keeps the caption but clears file-specific fields on replacement", () => {
    const state = uploadReducer(uploaded, {
      type: "next",
      step: 0,
      draft: { description: "Evening" },
    });
    const replaced = uploadReducer(state, { type: "replace" });
    expect(replaced.data).toEqual({
      ...initialUpload.data,
      description: "Evening",
    });
    expect(buildPhotoPayload(replaced.data, null)).toBeNull();
    expect(uploadReducer(replaced, { type: "reset" })).toEqual(initialUpload);
  });

  it("keeps zero coordinates and maps a region to the city without sending raw EXIF", () => {
    const payload = buildPhotoPayload(uploaded.data, {
      type: "FeatureCollection",
      query: [120, 0],
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [120, 0] },
          properties: {
            name: "Street",
            full_address: "Street, Taipei",
            place_formatted: "Taipei",
            context: {
              country: { name: "Taiwan", country_code: "TW" },
              region: { name: "Taipei" },
              locality: null,
              place: { name: "District" },
            },
          },
        },
      ],
    });
    expect(payload).toMatchObject({
      latitude: 0,
      longitude: 120,
      city: "Taipei",
      gpsAltitude: 10,
      aspectRatio: 1.5,
      width: 300,
      height: 200,
      blurData: "preview",
    });
    expect(payload).not.toHaveProperty("exif");
    expect(payload).not.toHaveProperty("imageInfo");
  });
});

describe("pending photo uploads", () => {
  const upload = { key: "photos/new.jpg", deleteToken: "test" };

  it("cleans a late upload that finishes after the modal closes", () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    const uploads = createPendingUploads(remove);
    const close = uploads.mount();
    close();
    uploads.track(upload);
    expect(remove).toHaveBeenCalledWith(upload);
  });

  it("does not submit twice or remove a committed photo on close", () => {
    const remove = vi.fn();
    const uploads = createPendingUploads(remove);
    const close = uploads.mount();
    uploads.track(upload);
    expect(uploads.beginSave(upload.key)).toBe(true);
    expect(uploads.beginSave(upload.key)).toBe(false);
    close();
    uploads.commit();
    expect(remove).not.toHaveBeenCalled();
  });

  it("cleans only abandoned files while saving and rolls back a failed save once", async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    const uploads = createPendingUploads(remove);
    const close = uploads.mount();
    uploads.track({ key: "old" });
    uploads.track(upload);
    uploads.beginSave(upload.key);
    close();
    expect(remove.mock.calls).toEqual([[{ key: "old" }]]);
    expect(await uploads.rollback()).toBe(true);
    expect(remove.mock.calls).toEqual([[{ key: "old" }], [upload]]);
  });

  it("allows retry when creation and cleanup both fail", async () => {
    const remove = vi.fn().mockRejectedValueOnce(new Error("Offline"));
    const uploads = createPendingUploads(remove);
    const close = uploads.mount();
    uploads.track(upload);
    uploads.beginSave(upload.key);
    expect(await uploads.rollback()).toBe(false);
    expect(uploads.beginSave(upload.key)).toBe(true);
    uploads.commit();
    close();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
