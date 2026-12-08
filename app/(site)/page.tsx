import type { Metadata } from "next";
import { JsonLd } from "@/components/site/json-ld";
import { SitePage } from "@/components/site/site-page";
import { listPublicSocialLinks } from "@/server/db/queries/content";
import { getSiteSettings } from "@/server/db/queries/site";
import { homeJsonLd, pageMetadata } from "@/server/utils/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("home");
}

export default async function HomePage() {
  const [settings, socialLinks] = await Promise.all([getSiteSettings(), listPublicSocialLinks()]);

  return (
    <>
      {settings && <JsonLd data={homeJsonLd(settings, socialLinks)} />}
      <SitePage page="home" />
    </>
  );
}
