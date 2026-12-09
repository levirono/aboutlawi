import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listPublicProjectSlugs } from "@/server/db/queries/content";
import { absoluteUrl, projectPath } from "@/server/utils/seo";
import { PAGES, PAGE_PATHS } from "@/shared/constants";

/** Every public page plus each visible project, read from the database on request. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const projects = await listPublicProjectSlugs();

  const pages: MetadataRoute.Sitemap = PAGES.map((page) => ({
    url: absoluteUrl(PAGE_PATHS[page]),
    changeFrequency: page === "home" ? "weekly" : "monthly",
    priority: page === "home" ? 1 : 0.8,
  }));

  const projectPages: MetadataRoute.Sitemap = projects.map((project) => ({
    url: absoluteUrl(projectPath(project.slug)),
    lastModified: project.updatedAt,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...pages, ...projectPages];
}
