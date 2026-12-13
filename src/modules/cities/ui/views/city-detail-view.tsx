"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, MapPin } from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { CityDetailHeader } from "../components/city-detail-header";
import { CityDescriptionForm } from "../components/city-description-form";
import { CityCoverPreview } from "../components/city-cover-preview";
import { CityPhotoGrid } from "../components/city-photo-grid";

interface CityDetailViewProps {
  city: string;
}

export function CityDetailView({ city }: CityDetailViewProps) {
  const trpc = useTRPC();
  const { data: cityData } = useSuspenseQuery(
    trpc.city.getOne.queryOptions({ city }),
  );

  if (!cityData) {
    return (
      <main className="min-h-full bg-[#FAFAFA] dark:bg-[#0A0A0A]">
        <div className="mx-auto flex min-h-[60vh] max-w-[1400px] flex-col items-center justify-center px-4 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-white text-[#8F8F8F] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717]">
            <MapPin className="size-6" />
          </div>
          <h1 className="mt-5 text-xl font-semibold tracking-[-0.6px] text-[#171717] dark:text-[#FAFAFA]">
            City not found
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#8F8F8F]">
            This city collection may have been removed.
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-5 h-9 rounded-md bg-white text-[#4D4D4D] shadow-[0_0_0_1px_rgba(0,0,0,0.08)] dark:bg-[#171717] dark:text-[#B3B3B3]"
          >
            <Link href="/dashboard/cities">
              <ArrowLeft className="size-4" />
              All cities
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-full bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-6 md:py-8 xl:px-8">
        <CityDetailHeader cityData={cityData} />
        <div className="mt-7 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)]">
          <CityDescriptionForm key={cityData.id} cityData={cityData} />
          <CityCoverPreview cityData={cityData} />
        </div>
        <CityPhotoGrid cityData={cityData} />
      </div>
    </main>
  );
}

export function CityDetailLoadingView() {
  return (
    <main className="min-h-full bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-7 md:px-6 md:py-8 xl:px-8">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-5 h-10 w-60" />
        <Skeleton className="mt-3 h-4 w-64" />
        <div className="mt-7 grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-[220px] rounded-xl" />
          <Skeleton className="h-[220px] rounded-xl" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-x-[1px] gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="min-w-0">
              <Skeleton className="aspect-[4/5] w-full rounded-none" />
              <div className="mx-auto mt-1.5 max-w-[220px] space-y-2 px-1">
                <Skeleton className="mx-auto h-3 w-2/3" />
                <Skeleton className="mx-auto h-2.5 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
