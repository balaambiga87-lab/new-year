import type { Metadata } from "next";
import ScrapbookApp from "@/components/ScrapbookApp";
import { readSiteContent } from "@/lib/content-store";
import { toPublicContent } from "@/lib/content-types";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await readSiteContent();
  return { title: content.settings.siteTitle || "The Little World of You" };
}

export default async function HomePage() {
  const content = await readSiteContent();
  return <ScrapbookApp initialContent={toPublicContent(content)} />;
}
