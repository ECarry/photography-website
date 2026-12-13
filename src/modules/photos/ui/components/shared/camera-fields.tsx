import { useFormContext } from "react-hook-form";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { CameraValues } from "../../../lib/camera-fields";
import { ApertureSelector } from "../aperture-selector";
import { ExposureCompensationSelector } from "../exposure-compensation-selector";
import { ISOSelector } from "../iso-selector";
import { ShutterSpeedSelector } from "../shutter-speed-selector";

const cameraFields = [
  ["make", "Camera Make", "e.g., Canon"],
  ["model", "Camera Model", "e.g., EOS R5"],
  ["lensModel", "Lens Model", "e.g., RF 24-70mm f/2.8L"],
] as const;

const focalFields = [
  ["focalLength", "Focal Length (mm)"],
  ["focalLength35mm", "35mm Equivalent (mm)"],
] as const;

const exposureFields = [
  ["fNumber", "Aperture", ApertureSelector],
  ["exposureTime", "Shutter Speed", ShutterSpeedSelector],
  ["iso", "ISO", ISOSelector],
  ["exposureCompensation", "Compensation (EV)", ExposureCompensationSelector],
] as const;

export function CameraFields({ variant }: { variant: "editor" | "upload" }) {
  const { control } = useFormContext<CameraValues>();
  const upload = variant === "upload";
  const heading = upload
    ? "col-span-full text-xs font-semibold tracking-wide text-muted-foreground"
    : "col-span-full text-xs font-medium tracking-wide text-[#8F8F8F]";
  const spacing = upload ? "border-t pt-5" : "pt-2";

  return (
    <>
      <div className="grid grid-cols-1 gap-4 @sm:grid-cols-2">
        {upload && <h4 className={heading}>Camera &amp; lens</h4>}
        {cameraFields.map(([name, label, placeholder]) => (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <FormItem
                className={
                  name === "lensModel" ? "col-span-full mt-1" : undefined
                }
              >
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    placeholder={placeholder}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </div>
      <div className={`grid grid-cols-1 gap-4 @sm:grid-cols-2 ${spacing}`}>
        <h4 className={heading}>Focal length</h4>
        {focalFields.map(([name, label]) => (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="number"
                    step="0.1"
                    placeholder="50"
                    value={field.value ?? ""}
                    onChange={({ target }) =>
                      field.onChange(
                        target.value === "" ? undefined : target.valueAsNumber,
                      )
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </div>
      <div
        className={`grid grid-cols-1 items-start gap-4 @sm:grid-cols-2 @3xl:grid-cols-4 ${spacing}`}
      >
        <h4 className={heading}>Exposure settings</h4>
        {exposureFields.map(([name, label, Selector]) => (
          <FormField
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                  <Selector value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </div>
    </>
  );
}
