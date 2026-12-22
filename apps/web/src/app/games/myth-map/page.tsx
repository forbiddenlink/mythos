import Link from "next/link";
import { MythMapGame } from "@/components/games/MythMapGame";
import { AboutThisPage } from "@/components/layout/about-this-page";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { getMythMapPlaces } from "@/lib/data/myth-map-places";
import { generateBaseMetadata } from "@/lib/metadata";

export const metadata = generateBaseMetadata({
  title: "Myth Map: Daily Mythology Geography Game",
  description:
    "Three places from world mythology a day. Read the clue, pin each one on an unlabelled map, and see how close you came.",
  url: "/games/myth-map",
  keywords: [
    "mythology game",
    "mythology map",
    "daily geography game",
    "map guessing game",
  ],
});

export default function MythMapPage() {
  return (
    <div className="min-h-screen">
      <PageHeader
        eyebrow="Daily game"
        mark="labyrinth"
        title="Myth Map"
        lede="Three places from myth, one unlabelled map. Pin where each story happened."
      />

      <Container className="section-space-sm">
        <MythMapGame places={getMythMapPlaces()} />
      </Container>

      <AboutThisPage title="How scoring works">
        <p>
          Each place is worth up to 100 points. A pin within 50 km scores full
          marks, 500 km away scores about 74, and 1,000 km about 53. Opening the
          hint keeps 75% of the points for that place.
        </p>
        <p>
          The game asks only about places the atlas marks as real locations.
          Realms such as Asgard and Duat have no address, so they are left out.
          See every place, real and mythic, on the{" "}
          <Link href="/locations">locations map</Link>.
        </p>
        <p>Map outline: Natural Earth, public domain.</p>
      </AboutThisPage>
    </div>
  );
}
