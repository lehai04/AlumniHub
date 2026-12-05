import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import type { Pool } from "pg";
import {
  defaultHubContent,
  newHubEntry,
} from "../../frontend/lib/noi-dung-the-alumni.ts";
import {
  alumniImageIsPublic,
  publicAlumniHub,
  validateAlumniHub,
} from "../src/noi-dung-the-alumni.ts";
import { homepageStore } from "../src/noi-dung-trang-chu.ts";

test("alumni CMS validates nested links, image sources, dates and image focal metadata", () => {
  assert.equal(
    validateAlumniHub(JSON.stringify(defaultHubContent)),
    JSON.stringify(defaultHubContent),
  );
  for (const patch of [
    { href: "javascript:alert(1)" },
    { href: "//example.test" },
    { href: "https://user:password@example.test" },
    { date: "2026-02-30" },
    {
      images: [
        {
          src: "data:image/svg+xml,evil",
          alt: "",
          fit: "cover",
          x: 50,
          y: 50,
          zoom: 1,
        },
      ],
    },
    {
      images: [
        {
          src: "/images/test.jpg",
          alt: "",
          fit: "fill",
          x: 50,
          y: 50,
          zoom: 1,
        },
      ],
    },
    {
      images: [
        {
          src: "/images/test.jpg",
          alt: "",
          fit: "cover",
          x: 101,
          y: 50,
          zoom: 1,
        },
      ],
    },
    {
      images: [
        {
          src: "/images/test.jpg",
          alt: "",
          fit: "cover",
          x: 50,
          y: 50,
          zoom: 8,
        },
      ],
    },
  ]) {
    const content = structuredClone(defaultHubContent);
    Object.assign(content.sections.services[0], patch);
    assert.throws(() => validateAlumniHub(JSON.stringify(content)), {
      status: 400,
    });
  }
  const duplicate = structuredClone(defaultHubContent);
  duplicate.sections.faqs.push(duplicate.sections.faqs[0]);
  assert.throws(() => validateAlumniHub(JSON.stringify(duplicate)), {
    status: 400,
  });
});

test("hidden CMS entries and their photos are unavailable to public readers", () => {
  const content = structuredClone(defaultHubContent);
  const slot = `alumni${"a".repeat(32)}`;
  content.sections.leaders.push({
    ...newHubEntry("Private draft name"),
    id: "hidden-person",
    visible: false,
    images: [
      {
        src: `/api/pages/alumni-card/images/${slot}`,
        alt: "private",
        fit: "cover",
        x: 50,
        y: 20,
        zoom: 1,
      },
    ],
  });
  const encoded = JSON.stringify(content);
  assert.ok(!publicAlumniHub(encoded).includes("Private draft name"));
  assert.equal(alumniImageIsPublic(encoded, slot), false);
  content.sections.leaders[0].visible = true;
  assert.equal(alumniImageIsPublic(JSON.stringify(content), slot), true);
});

test("alumni image upload decodes real images and rejects truncated files before a database write", async () => {
  let writes = 0;
  const store = homepageStore(
    {
      query: async () => {
        writes++;
        return { rowCount: 1, rows: [{ revision: writes }] };
      },
    } as unknown as Pool,
    "alumni-card",
  );
  const slot = `alumni${"b".repeat(32)}` as const;
  await assert.rejects(
    store.writeImage(
      slot,
      "image/png",
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]),
      0,
    ),
    { status: 415 },
  );
  assert.equal(writes, 0);
  const bytes = await readFile(
    new URL(
      "../../frontend/public/assets/alumni-cards/official/2.png",
      import.meta.url,
    ),
  );
  await store.writeImage(slot, "image/png", bytes, 0);
  assert.equal(writes, 1);
});
