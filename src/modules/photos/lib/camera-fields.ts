import { z } from "zod";

export const cameraSchema = z.object({
  make: z.string().optional(),
  model: z.string().optional(),
  lensModel: z.string().optional(),
  focalLength: z.number().optional(),
  focalLength35mm: z.number().optional(),
  fNumber: z.number().optional(),
  iso: z.number().optional(),
  exposureTime: z.number().optional(),
  exposureCompensation: z.number().optional(),
});

export type CameraValues = z.infer<typeof cameraSchema>;

type CameraSource = {
  [K in keyof CameraValues]: CameraValues[K] | null;
};

export function cameraDefaults(source?: CameraSource): CameraValues {
  return {
    make: source?.make ?? undefined,
    model: source?.model ?? undefined,
    lensModel: source?.lensModel ?? undefined,
    focalLength: source?.focalLength ?? undefined,
    focalLength35mm: source?.focalLength35mm ?? undefined,
    fNumber: source?.fNumber ?? undefined,
    iso: source?.iso ?? undefined,
    exposureTime: source?.exposureTime ?? undefined,
    exposureCompensation: source?.exposureCompensation ?? undefined,
  };
}
