import { redirect } from "next/navigation";
import { DEFAULT_VENUE_SLUG } from "@/lib/current-venue";

export default function Home() {
  redirect(`/v/${DEFAULT_VENUE_SLUG}`);
}
