"use client";

import { useId, useMemo } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { RelationshipPathExplorer } from "@/components/family-tree/RelationshipPathExplorer";
import { useCatalogState } from "@/hooks/useCatalogState";
import type { ConnectionRelationship } from "@/lib/relationship-path";
import { GitBranch } from "lucide-react";
import { MythosMark } from "@/components/icons/mythos-marks";
import {
  SegmentedControl,
  StageLoading,
  ToolToolbar,
} from "@/components/layout/tool-stage";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Lazy load the heavy tree libraries; each view fetches only its own code.
const FamilyTreeVisualization = dynamic(
  () =>
    import("@/components/family-tree/FamilyTreeVisualization").then((mod) => ({
      default: mod.FamilyTreeVisualization,
    })),
  {
    loading: () => (
      <StageLoading
        mark="constellation"
        label="Drawing the network…"
        className="h-[min(70vh,42rem)] min-h-96 rounded-lg border border-border"
      />
    ),
    ssr: false,
  },
);

const EnhancedFamilyTree = dynamic(
  () =>
    import("@/components/family-tree/EnhancedFamilyTree").then((mod) => ({
      default: mod.EnhancedFamilyTree,
    })),
  {
    loading: () => (
      <StageLoading
        mark="tree"
        label="Drawing the family tree…"
        className="h-[min(72vh,46rem)] min-h-96 rounded-lg border border-border"
      />
    ),
    ssr: false,
  },
);

interface Deity {
  id: string;
  name: string;
  slug: string;
  domain: string[];
  gender: string | null;
  pantheonId?: string;
  imageUrl?: string;
}

interface FamilyTreePageClientProps {
  pantheonsData: Array<{ id: string; name: string }>;
  deitiesData: Deity[];
  relationshipsData: (ConnectionRelationship & {
    description: string | null;
  })[];
}

const VIEW_MODES = ["hierarchical", "network", "connection"] as const;
type ViewMode = (typeof VIEW_MODES)[number];

export function FamilyTreePageClient({
  pantheonsData,
  deitiesData,
  relationshipsData,
}: Readonly<FamilyTreePageClientProps>) {
  const selectId = useId();
  const pantheonIds = pantheonsData.map(({ id }) => id);
  const defaultPantheon = pantheonIds.includes("greek-pantheon")
    ? "greek-pantheon"
    : (pantheonIds[0] ?? "");
  const [selectedPantheon, setSelectedPantheon] = useCatalogState(
    "pantheon",
    defaultPantheon,
    pantheonIds,
    false,
  );
  const [viewMode, setViewMode] = useCatalogState<ViewMode>(
    "view",
    "hierarchical",
    VIEW_MODES,
    false,
  );
  const [figureId, setFigureId] = useCatalogState(
    "figure",
    "",
    undefined,
    false,
  );

  const changePantheon = (id: string) => {
    if (id === selectedPantheon) return;
    setFigureId("");
    setSelectedPantheon(id);
  };

  const { deities, relationships } = useMemo(() => {
    const filteredDeities = deitiesData.filter(
      (d) => d.pantheonId === selectedPantheon,
    );
    const deityIds = new Set(filteredDeities.map((d) => d.id));
    return {
      deities: filteredDeities,
      relationships: relationshipsData.filter(
        (r) => deityIds.has(r.fromDeityId) && deityIds.has(r.toDeityId),
      ),
    };
  }, [deitiesData, relationshipsData, selectedPantheon]);

  const pantheonName =
    pantheonsData.find((p) => p.id === selectedPantheon)?.name ?? "";

  const focusFigure = deities.find((deity) => deity.id === figureId);
  const treeKey = `${selectedPantheon}:${focusFigure?.id ?? ""}`;

  return (
    <div>
      <ToolToolbar label="Family tree controls">
        <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto">
          <label
            htmlFor={selectId}
            className="type-ui font-medium text-muted-foreground"
          >
            Pantheon
          </label>
          <Select value={selectedPantheon} onValueChange={changePantheon}>
            <SelectTrigger
              id={selectId}
              aria-label="Pantheon"
              className="min-h-10 w-full min-w-0 flex-1 sm:w-60 sm:flex-none"
            >
              <SelectValue placeholder="Select Pantheon" />
            </SelectTrigger>
            <SelectContent>
              {pantheonsData.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <SegmentedControl<ViewMode>
          label="Visualization"
          value={viewMode}
          onChange={setViewMode}
          options={[
            {
              value: "hierarchical",
              ariaLabel: "Hierarchical family tree view",
              label: (
                <>
                  <GitBranch className="size-4" aria-hidden="true" />
                  Family tree
                </>
              ),
            },
            {
              value: "network",
              ariaLabel: "Network family tree view",
              label: (
                <>
                  <MythosMark id="constellation" className="size-4" />
                  Network
                </>
              ),
            },
            {
              value: "connection",
              ariaLabel: "Connection path view",
              label: "Connection",
            },
          ]}
        />
        <p className="type-ui text-muted-foreground lg:ml-auto">
          <span className="font-medium text-foreground">{pantheonName}</span>
          {" · "}
          {deities.length} figures · {relationships.length} relationships
        </p>
      </ToolToolbar>

      {focusFigure ? (
        <p className="mt-4 flex flex-wrap items-center gap-x-4 type-ui text-muted-foreground">
          <span>Starting figure: {focusFigure.name}</span>
          <button
            type="button"
            onClick={() => setFigureId("")}
            className="min-h-11 text-gold-text underline underline-offset-4"
          >
            Clear starting figure
          </button>
        </p>
      ) : null}

      <div className="mt-5">
        {deities.length === 0 ? (
          <div className="flex h-96 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border text-center">
            <MythosMark id="tree" className="size-10 text-gold-text" />
            <p className="type-ui text-muted-foreground">
              No family tree data is recorded for this pantheon yet.
            </p>
          </div>
        ) : viewMode === "connection" ? (
          <RelationshipPathExplorer
            key={treeKey}
            deities={deities}
            relationships={relationships}
            startingFigureId={focusFigure?.id}
          />
        ) : relationships.length === 0 ? (
          <section
            aria-labelledby="recorded-figures"
            className="rounded-lg border border-border p-5 sm:p-6"
          >
            <h2 id="recorded-figures" className="type-h3">
              Recorded figures
            </h2>
            <p className="mt-2 type-ui text-muted-foreground">
              The atlas has no recorded relationships for these figures yet.
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
              {deities.map((deity) => (
                <li key={deity.id}>
                  <Link
                    href={`/deities/${deity.slug}`}
                    className="inline-flex min-h-11 items-center text-gold-text underline underline-offset-4"
                  >
                    {deity.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : viewMode === "hierarchical" ? (
          <EnhancedFamilyTree
            key={treeKey}
            deities={deities}
            relationships={relationships}
            focusDeityId={focusFigure?.id}
          />
        ) : (
          <FamilyTreeVisualization
            key={treeKey}
            deities={deities}
            relationships={relationships}
            focusDeityId={focusFigure?.id}
          />
        )}
      </div>
    </div>
  );
}
