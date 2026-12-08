import type * as React from "react";
import Link from "next/link";
import {
  AboutThisPage,
  type AboutThisPageProps,
} from "@/components/layout/about-this-page";

interface SourcesAndMethodProps {
  /** Page-specific account of where this page's data comes from. */
  children: React.ReactNode;
  size?: AboutThisPageProps["size"];
  className?: string;
}

/**
 * "Sources and method" note for pages that aggregate catalog entries instead
 * of presenting one entry's own bibliography. The page supplies what it
 * aggregates; this adds the shared pointers to the works catalog and the
 * project page, so every aggregate page ends the same way.
 */
export function SourcesAndMethod({
  children,
  size,
  className,
}: SourcesAndMethodProps) {
  return (
    <AboutThisPage title="Sources and method" size={size} className={className}>
      {children}
      <p>
        Citations for an individual figure or story sit on its own page. The{" "}
        <Link href="/sources">Sources &amp; References</Link> page lists the
        works the atlas draws on, and <Link href="/about">About</Link> describes
        the project.
      </p>
    </AboutThisPage>
  );
}
