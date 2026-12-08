import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { getSiteSettings } from "@/server/db/queries/site";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the site name's initial on the monochrome background. */
export default async function AppleIcon() {
  await connection();
  const settings = await getSiteSettings();
  const initial = (settings?.siteName ?? "P").trim().charAt(0).toUpperCase();

  return new ImageResponse(
    (
      <div tw="flex h-full w-full items-center justify-center bg-zinc-900 text-8xl font-bold text-zinc-50">{initial}</div>
    ),
    size,
  );
}
