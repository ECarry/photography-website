import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePhotoEditor } from "../../../hooks/use-photo-editor";
import { PhotoIdView } from "../../views/photo-id-view";
import { SecondStep } from "../multi-step-form/steps/second-step";

const { photo, mutate, geocode, notify } = vi.hoisted(() => ({
  photo: {
    id: "photo-id",
    title: "Harbour",
    description: "At dusk",
    make: "Canon",
    focalLength: 35.5,
    exposureCompensation: 0,
    latitude: 0,
    longitude: 120,
    url: "harbour.jpg",
  },
  mutate: vi.fn(),
  geocode: vi.fn(),
  notify: vi.fn(),
}));

vi.unmock("react");
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/components/blur-image", () => ({ default: () => null }));
vi.mock("sonner", () => ({ toast: { error: notify } }));
vi.mock("@/modules/mapbox/hooks/use-get-address", () => ({
  fetchAddressByCoordinates: geocode,
}));
vi.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    photos: {
      getOne: { queryOptions: vi.fn() },
      update: { mutationOptions: vi.fn() },
    },
  }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({}),
  useSuspenseQuery: () => ({ data: photo }),
  useMutation: () => ({ mutate, isPending: false }),
}));

beforeEach(() => {
  vi.stubGlobal("React", React);
  vi.clearAllMocks();
});
afterEach(() => vi.unstubAllGlobals());

function editor() {
  const capture = vi.fn<(editor: ReturnType<typeof usePhotoEditor>) => void>();
  function Capture() {
    capture(usePhotoEditor(photo.id));
    return null;
  }
  renderToStaticMarkup(React.createElement(Capture));
  return capture.mock.calls[0][0];
}

describe("photo editor", () => {
  it("shows the same camera and fractional focal length in both forms", () => {
    const edit = renderToStaticMarkup(
      React.createElement(PhotoIdView, { id: photo.id }),
    );
    const upload = renderToStaticMarkup(
      React.createElement(SecondStep, {
        initialData: photo,
        exif: null,
        onNext: vi.fn(),
      }),
    );
    for (const html of [edit, upload]) {
      expect(html).toContain('value="Canon"');
      expect(html).toContain('value="35.5"');
    }
  });

  it("keeps zero values and leaves the address untouched for metadata-only edits", async () => {
    const { form, onSubmit } = editor();
    await onSubmit({ ...form.getValues(), title: "New title" });
    expect(geocode).not.toHaveBeenCalled();
    expect(mutate.mock.calls[0][0]).toMatchObject({
      title: "New title",
      latitude: 0,
      exposureCompensation: 0,
    });
    expect(mutate.mock.calls[0][0]).not.toHaveProperty("city");
  });

  it("clears the old address when a coordinate is removed", async () => {
    await editor().onSubmit({ latitude: 0, longitude: undefined });
    expect(geocode).not.toHaveBeenCalled();
    expect(mutate.mock.calls[0][0]).toMatchObject({
      latitude: 0,
      longitude: null,
      country: null,
      countryCode: null,
      city: null,
      region: null,
      district: null,
      fullAddress: null,
      placeFormatted: null,
    });
  });

  it("uses the Japanese region for a moved photo", async () => {
    geocode.mockResolvedValueOnce({
      features: [
        {
          properties: {
            context: {
              country: { country_code: "JP" },
              region: { name: "Tokyo" },
              place: { name: "Shibuya" },
            },
          },
        },
      ],
    });
    await editor().onSubmit({ latitude: 35, longitude: 139 });
    expect(geocode).toHaveBeenCalledWith({ lat: 35, lng: 139 });
    expect(mutate.mock.calls[0][0]).toMatchObject({
      city: "Tokyo",
      countryCode: "JP",
    });
  });

  it("does not save mismatched coordinates and addresses after a lookup failure", async () => {
    geocode.mockRejectedValueOnce(new Error("Offline"));
    await editor().onSubmit({ latitude: 35, longitude: 139 });
    expect(mutate).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(expect.stringContaining("Offline"));
  });
});
