import { describe, expectTypeOf, it } from "vitest";
import type {
  Artifact as EntityArtifact,
  Creature as EntityCreature,
  Deity as EntityDeity,
  Pantheon as EntityPantheon,
  Relationship as EntityRelationship,
  Story as EntityStory,
} from "@/types/Entity";
import type {
  Artifact as SchemaArtifact,
  Creature as SchemaCreature,
  Deity as SchemaDeity,
  Pantheon as SchemaPantheon,
  Relationship as SchemaRelationship,
  Story as SchemaStory,
} from "@/lib/schemas";

// CLAUDE.md: the Zod catalog schemas and the Entity interfaces must stay in
// sync. These are compile-time checks (tsc, run in CI). Each pair lists the
// keys declared on only one side. The lists record drift that already exists;
// a new one-sided key fails typecheck. Shrink a list when you close a gap,
// and never grow it to make a new field compile.

// looseObject schemas add a string index signature; compare declared keys only.
type Keys<T> = keyof { [K in keyof T as string extends K ? never : K]: 1 };
type OnlyIn<A, B> = Exclude<Keys<A>, Keys<B>>;

describe("Entity interfaces and Zod schemas", () => {
  it("Deity", () => {
    expectTypeOf<OnlyIn<SchemaDeity, EntityDeity>>().toEqualTypeOf<
      "originalLanguageName" | "primarySourceExcerpts" | "furtherReading"
    >();
    expectTypeOf<OnlyIn<EntityDeity, SchemaDeity>>().toEqualTypeOf<
      "traditionRole" | "sources"
    >();
  });

  it("Story", () => {
    expectTypeOf<OnlyIn<SchemaStory, EntityStory>>().toEqualTypeOf<
      "primarySourceExcerpts" | "furtherReading"
    >();
    expectTypeOf<OnlyIn<EntityStory, SchemaStory>>().toEqualTypeOf<
      "name" | "description" | "sources"
    >();
  });

  it("Creature", () => {
    expectTypeOf<OnlyIn<SchemaCreature, EntityCreature>>().toBeNever();
    expectTypeOf<OnlyIn<EntityCreature, SchemaCreature>>().toBeNever();
  });

  it("Artifact", () => {
    expectTypeOf<
      OnlyIn<SchemaArtifact, EntityArtifact>
    >().toEqualTypeOf<"type">();
    expectTypeOf<OnlyIn<EntityArtifact, SchemaArtifact>>().toBeNever();
  });

  it("Pantheon", () => {
    expectTypeOf<OnlyIn<SchemaPantheon, EntityPantheon>>().toBeNever();
    expectTypeOf<OnlyIn<EntityPantheon, SchemaPantheon>>().toEqualTypeOf<
      | "pantheonId"
      | "imageUrl"
      | "figuresLabel"
      | "livingTradition"
      | "isCollection"
    >();
  });

  it("Relationship", () => {
    expectTypeOf<OnlyIn<SchemaRelationship, EntityRelationship>>().toBeNever();
    expectTypeOf<OnlyIn<EntityRelationship, SchemaRelationship>>().toBeNever();
  });
});
