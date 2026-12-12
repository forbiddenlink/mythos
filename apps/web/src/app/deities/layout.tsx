import type { Metadata } from "next";
import { getDeities, getTraditionCount } from "@/lib/data/catalog";
import { generateBaseMetadata } from "@/lib/metadata";

export const metadata: Metadata = generateBaseMetadata({
  // Searchers type "all gods" and "list of gods"; the title says so and
  // carries the real counts. Same pattern as the /pantheons title.
  title: `All Gods and Goddesses: ${getDeities().length} Deities by Tradition`,
  description: `A list of ${getDeities().length} gods and goddesses from ${getTraditionCount()} mythologies, including Greek, Norse, Egyptian, Hindu and Japanese. Filter by tradition or domain.`,
  url: "/deities",
  keywords: [
    "deities",
    "gods",
    "goddesses",
    "Greek gods",
    "Norse gods",
    "Egyptian gods",
    "Roman gods",
    "Hindu deities",
    "mythology directory",
  ],
});

export default function DeitiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
