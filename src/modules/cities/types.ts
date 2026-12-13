import { inferRouterOutputs } from "@trpc/server";
import { appRouter } from "@/trpc/routers/_app";

export type CityGetMany = inferRouterOutputs<
  typeof appRouter
>["city"]["getMany"];

export type CityGetOne = inferRouterOutputs<typeof appRouter>["city"]["getOne"];
export type CityDetail = NonNullable<CityGetOne>;
export type CityPhoto = CityDetail["photos"][number];
