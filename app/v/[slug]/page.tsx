import { notFound } from "next/navigation";
import { getVenueBySlug } from "@/lib/current-venue";
import { VenueChatClient } from "./chat-client";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function VenuePage({ params }: PageProps) {
  const { slug } = await params;
  const venue = await getVenueBySlug(slug);
  if (!venue) notFound();

  return (
    <VenueChatClient
      venueSlug={venue.slug}
      venueName={venue.name}
      venueDescription={venue.description}
    />
  );
}
