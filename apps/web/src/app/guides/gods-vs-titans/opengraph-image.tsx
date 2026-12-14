import { getGuide } from "@/lib/guides";
import { renderOgCard } from "@/lib/og/card";

export const alt = "Gods vs Titans: what is the difference";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const guide = getGuide("gods-vs-titans");
  return renderOgCard({
    eyebrow: "Guide · Hesiod",
    title: guide?.shortTitle ?? "Mythos Atlas guide",
    subtitle: "The Titans, the Olympians and the Titanomachy",
    description: guide?.description,
  });
}
