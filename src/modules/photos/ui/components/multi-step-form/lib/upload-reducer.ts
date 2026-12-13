import type { AddressData } from "@/modules/mapbox/hooks/use-get-address";
import { cameraDefaults } from "@/modules/photos/lib/camera-fields";
import type { TExifData, TImageInfo } from "@/modules/photos/lib/utils";
import { INITIAL_FORM_VALUES, STEP_CONFIG, type PhotoFormData } from "../types";

interface UploadState {
  step: number;
  status: "editing" | "submitting" | "complete";
  data: PhotoFormData;
  address: AddressData;
}

export const initialUpload: UploadState = {
  step: 0,
  status: "editing",
  data: INITIAL_FORM_VALUES,
  address: null,
};

type Action =
  | {
      type: "uploaded";
      url: string;
      exif: TExifData | null;
      imageInfo: TImageInfo;
    }
  | { type: "next" | "back"; step: number; draft?: Partial<PhotoFormData> }
  | { type: "address"; address: AddressData }
  | { type: "submit" | "complete" | "retry" | "replace" | "reset" };

export function uploadReducer(state: UploadState, action: Action): UploadState {
  const { data, step } = state;
  switch (action.type) {
    case "uploaded": {
      const { url, exif, imageInfo } = action;
      return {
        ...state,
        address: null,
        data: {
          ...data,
          url,
          exif,
          imageInfo,
          ...cameraDefaults(exif ?? undefined),
          latitude: exif?.latitude,
          longitude: exif?.longitude,
          gpsAltitude: exif?.gpsAltitude,
          dateTimeOriginal: exif?.dateTimeOriginal,
        },
      };
    }
    case "next":
    case "back": {
      // The outgoing step stays mounted during its exit animation.
      if (action.step !== step || state.status !== "editing" || !data.url)
        return state;
      const target = step + (action.type === "next" ? 1 : -1);
      if (target < 0 || target >= STEP_CONFIG.length) return state;
      return { ...state, step: target, data: { ...data, ...action.draft } };
    }
    case "address":
      return { ...state, address: action.address };
    case "submit":
      return { ...state, status: "submitting" };
    case "complete":
      return { ...state, status: "complete" };
    case "retry":
      return { ...state, status: "editing" };
    case "replace":
      return {
        ...initialUpload,
        data: {
          ...INITIAL_FORM_VALUES,
          title: data.title,
          description: data.description,
          visibility: data.visibility,
          isFavorite: data.isFavorite,
        },
      };
    case "reset":
      return initialUpload;
  }
}
