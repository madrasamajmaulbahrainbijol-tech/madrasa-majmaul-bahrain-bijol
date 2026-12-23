import type { MetadataRoute } from "next";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://madrasamajmaulbahrain.in";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/courses", "/admission", "/results", "/donate", "/login"];
  const now = new Date();

  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/results" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : 0.8,
  }));
}
