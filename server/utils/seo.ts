import "server-only";
import type { Metadata } from "next";
import { env } from "@/server/env";
import type { Project, PublicSocialLink } from "@/server/db/queries/content";
import { getPageMeta, getSiteSettings, type SiteSettings } from "@/server/db/queries/site";
import { PAGE_LABELS, PAGE_PATHS, type Page } from "@/shared/constants";

/** Generated share image (app/og/route.tsx), used when no Open Graph image is uploaded in site settings. */
export const FALLBACK_OG_IMAGE_PATH = "/og";

/** Public origin: SITE_URL, then the Vercel production domain, then the local dev server. */
export function siteUrl(): URL {
  const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL } = env();
  if (SITE_URL) return new URL(SITE_URL);
  if (VERCEL_PROJECT_PRODUCTION_URL) return new URL(`https://${VERCEL_PROJECT_PRODUCTION_URL}`);
  return new URL("http://localhost:3000");
}

export function absoluteUrl(path: string): string {
  return new URL(path, siteUrl()).toString();
}

type ShareImage = { url: string; alt?: string };

type ShareOptions = {
  path: string;
  title: string;
  description?: string;
  images?: ShareImage[];
  type?: "website" | "article";
};

/** The share image for a page: its own image, else the uploaded site image, else the generated fallback. */
function shareImages(settings: SiteSettings | null, images?: ShareImage[]): ShareImage[] {
  if (images?.length) return images;
  return [{ url: settings?.ogImageUrl ?? FALLBACK_OG_IMAGE_PATH, alt: settings?.siteName }];
}

/**
 * Canonical URL plus complete Open Graph and Twitter blocks. Next.js replaces nested metadata
 * objects instead of merging them, so each page must emit the full set, not just its differences.
 */
async function shareMetadata({ path, title, description, images, type = "website" }: ShareOptions): Promise<Metadata> {
  const settings = await getSiteSettings();
  const resolvedImages = shareImages(settings, images);
  return {
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: settings?.siteName,
      locale: "en_US",
      title,
      description,
      images: resolvedImages,
    },
    twitter: { card: "summary_large_image", title, description, images: resolvedImages },
  };
}

/** Site-wide defaults (origin, title template, description, share image) from site_settings. */
export async function siteMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  if (!settings) return { metadataBase: siteUrl() };
  const description = settings.seoDescription ?? undefined;
  const author = settings.ownerName ?? settings.siteName;
  return {
    metadataBase: siteUrl(),
    title: { default: settings.seoTitle ?? settings.siteName, template: `%s · ${settings.siteName}` },
    description,
    applicationName: settings.siteName,
    authors: [{ name: author, url: "/" }],
    creator: author,
    // No canonical here: a page that forgot its own would otherwise inherit "/" and be dropped as a duplicate.
    ...(await shareMetadata({ path: "/", title: settings.seoTitle ?? settings.siteName, description })),
    alternates: undefined,
  };
}

/** Per-page metadata from page_meta; missing values fall back to the page label and site description. */
export async function pageMetadata(page: Page): Promise<Metadata> {
  const [meta, settings] = await Promise.all([getPageMeta(page), getSiteSettings()]);
  const description = meta?.description ?? settings?.seoDescription ?? undefined;

  if (page === "home") {
    const title = meta?.title ?? settings?.seoTitle ?? settings?.siteName ?? PAGE_LABELS.home;
    return { title: { absolute: title }, description, ...(await shareMetadata({ path: PAGE_PATHS.home, title, description })) };
  }

  const title = meta?.title ?? PAGE_LABELS[page];
  return { title, description, ...(await shareMetadata({ path: PAGE_PATHS[page], title, description })) };
}

export function projectPath(slug: string): string {
  return `${PAGE_PATHS.projects}/${slug}`;
}

/** Metadata for a project detail page, shared as an article with the project's own image. */
export async function projectMetadata(project: Project): Promise<Metadata> {
  const images = project.imageUrl ? [{ url: project.imageUrl, alt: project.imageAlt ?? project.title }] : undefined;
  const share = await shareMetadata({
    path: projectPath(project.slug),
    title: project.title,
    description: project.summary,
    images,
    type: "article",
  });
  return { title: project.title, description: project.summary, keywords: project.tags, ...share };
}

/* ─── Structured data (JSON-LD) ─────────────────────────────────────────── */

export type JsonLdGraph = { "@context": "https://schema.org"; "@graph": Record<string, unknown>[] };

/** Social profiles that identify the owner; contact links (email, WhatsApp) are not profiles. */
function profileUrls(links: PublicSocialLink[]): string[] {
  return links.filter((link) => link.icon !== "email" && link.icon !== "whatsapp" && /^https?:\/\//.test(link.url)).map((link) => link.url);
}

function personNode(settings: SiteSettings, links: PublicSocialLink[]): Record<string, unknown> {
  return {
    "@type": "Person",
    "@id": absoluteUrl("/#person"),
    name: settings.ownerName ?? settings.siteName,
    url: absoluteUrl("/"),
    sameAs: profileUrls(links),
  };
}

/** WebSite and Person nodes for the home page. */
export function homeJsonLd(settings: SiteSettings, links: PublicSocialLink[]): JsonLdGraph {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": absoluteUrl("/#website"),
        url: absoluteUrl("/"),
        name: settings.siteName,
        description: settings.seoDescription ?? undefined,
        inLanguage: "en",
        publisher: { "@id": absoluteUrl("/#person") },
      },
      personNode(settings, links),
    ],
  };
}

/** CreativeWork and breadcrumb nodes for a project detail page. */
export function projectJsonLd(project: Project, settings: SiteSettings | null): JsonLdGraph {
  const url = absoluteUrl(projectPath(project.slug));
  const author = settings ? { "@type": "Person", name: settings.ownerName ?? settings.siteName, url: absoluteUrl("/") } : undefined;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#work`,
        url,
        name: project.title,
        description: project.summary,
        image: project.imageUrl ?? undefined,
        keywords: project.tags.length ? project.tags.join(", ") : undefined,
        dateCreated: project.createdAt.toISOString(),
        dateModified: project.updatedAt.toISOString(),
        sameAs: [project.liveUrl, project.repoUrl].filter((link): link is string => Boolean(link)),
        author,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: PAGE_LABELS.home, item: absoluteUrl(PAGE_PATHS.home) },
          { "@type": "ListItem", position: 2, name: PAGE_LABELS.projects, item: absoluteUrl(PAGE_PATHS.projects) },
          { "@type": "ListItem", position: 3, name: project.title, item: url },
        ],
      },
    ],
  };
}
