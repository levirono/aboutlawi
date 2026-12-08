import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { getSiteSettings } from "@/server/db/queries/site";

/** Fallback 1200×630 share image, used when no Open Graph image is uploaded in site settings. */
export async function GET() {
  await connection();
  const settings = await getSiteSettings();
  const title = settings?.seoTitle ?? settings?.siteName ?? "Portfolio";
  const description = settings?.seoDescription;

  return new ImageResponse(
    (
      <div tw="flex h-full w-full flex-col justify-between bg-zinc-900 p-20 text-zinc-50">
        <div tw="flex text-3xl text-zinc-400">{settings?.siteName}</div>
        <div tw="flex flex-col">
          <div tw="flex text-7xl font-bold leading-tight">{title}</div>
          {description && <div tw="mt-6 flex text-3xl leading-snug text-zinc-400">{description}</div>}
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
