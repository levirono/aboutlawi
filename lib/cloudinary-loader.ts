"use client";

import type { ImageLoaderProps } from "next/image";

const UPLOAD_SEGMENT = "/image/upload/";

/**
 * Serves `next/image` straight from Cloudinary's CDN with on-the-fly resizing
 * (f_auto, q_auto, w_<width>), so the Next.js server never downloads images itself.
 * Non-Cloudinary sources are returned unchanged.
 */
export default function cloudinaryLoader({ src, width, quality }: ImageLoaderProps): string {
  const index = src.indexOf(UPLOAD_SEGMENT);
  if (!src.startsWith("https://res.cloudinary.com/") || index === -1) return src;
  const transform = ["f_auto", `q_${quality ?? "auto"}`, "c_limit", `w_${width}`].join(",");
  const splitAt = index + UPLOAD_SEGMENT.length;
  return `${src.slice(0, splitAt)}${transform}/${src.slice(splitAt)}`;
}
