import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { cityQueries } from "../lib/city-query-utils";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const cityDescriptionSchema = z.object({
  description: z.string().optional(),
});

type CityDescriptionForm = z.infer<typeof cityDescriptionSchema>;

export function useCityDescription(
  city: string,
  cityId: string,
  description: string | null,
) {
  const trpc = useTRPC();
  const queries = cityQueries(useQueryClient(), trpc, city);
  const form = useForm<CityDescriptionForm>({
    resolver: zodResolver(cityDescriptionSchema),
    values: { description: description ?? "" },
  });
  const updateDescription = useMutation(
    trpc.city.updateDescription.mutationOptions({
      onSuccess: async () => {
        await queries.invalidate();
        toast.success("Description updated successfully");
      },
      onError: (error) => {
        toast.error(error.message || "Failed to update description");
      },
    }),
  );
  const onSubmit = form.handleSubmit((values) => {
    updateDescription.mutate({ cityId, description: values.description ?? "" });
  });
  return { form, onSubmit, isPending: updateDescription.isPending };
}
