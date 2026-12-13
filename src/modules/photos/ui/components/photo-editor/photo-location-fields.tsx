import { useFormContext } from "react-hook-form";
import type { PhotoEditorValues } from "../../../hooks/use-photo-editor";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const coordinates = [
  ["latitude", "Latitude", "e.g. 37.7749"],
  ["longitude", "Longitude", "e.g. -122.4194"],
] as const;

export function PhotoLocationFields() {
  const { control } = useFormContext<PhotoEditorValues>();
  return (
    <section className="space-y-4 rounded-lg bg-[#FAFAFA] p-4 dark:bg-[#0A0A0A] sm:p-5">
      <div>
        <h3 className="text-sm font-medium text-[#171717] dark:text-[#FAFAFA]">
          Coordinates
        </h3>
        <p className="mt-1 text-xs text-[#8F8F8F]">
          Moving the map marker also updates these values.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {coordinates.map(([name, label, placeholder]) => (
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
                    step="any"
                    value={field.value ?? ""}
                    onChange={({ target }) =>
                      field.onChange(
                        target.value === "" ? undefined : target.valueAsNumber,
                      )
                    }
                    placeholder={placeholder}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </div>
    </section>
  );
}
