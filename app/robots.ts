import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/courses", "/admission", "/results", "/donate", "/login"],
        disallow: ["/admin/", "/student/", "/api/"],
      },
    ],
  };
}
