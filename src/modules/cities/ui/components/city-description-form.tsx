import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useCityDescription } from "../../hooks/use-city-description";
import type { CityDetail } from "../../types";

export function CityDescriptionForm({ cityData }: { cityData: CityDetail }) {
  const { form, onSubmit, isPending } = useCityDescription(
    cityData.city,
    cityData.id,
    cityData.description,
  );
  return (
    <section className="rounded-xl bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717] sm:p-6">
      <div className="mb-4">
        <h2 className="text-[14px] font-medium tracking-[-0.28px] text-[#171717] dark:text-[#FAFAFA]">
          About this place
        </h2>
        <p className="mt-1 text-xs text-[#8F8F8F]">
          Add a short note to remember this destination.
        </p>
      </div>
      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-3">
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="sr-only">City description</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Write a note about this city..."
                    className="min-h-[112px] resize-y rounded-md border-0 bg-[#FAFAFA] px-3 py-2.5 text-sm shadow-[0_0_0_1px_rgba(0,0,0,0.08)] focus-visible:ring-0 focus-visible:shadow-[0_0_0_1px_#005FCC] dark:bg-[#0A0A0A]"
                    rows={4}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isPending}
              className="h-9 rounded-md bg-[#0072F5] px-4 text-sm font-medium text-white shadow-none hover:bg-[#005FCC]"
            >
              {isPending ? "Saving..." : "Save note"}
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}
