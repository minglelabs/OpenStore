import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DemoAppPage } from "@/components/store/demo-app-page";
import { ListingPage } from "@/components/store/listing-page";
import { demoEnabled } from "@/lib/demo";
import { getListing } from "@/server/listings";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = getListing((await params).slug);

  return listing
    ? { title: `${listing.name} on OpenStore`, description: listing.summary }
    : {};
}

export default async function AppPage({ params }: Props) {
  const { slug } = await params;
  const listing = getListing(slug);

  if (listing) return <ListingPage listing={listing} />;
  if (demoEnabled) return <DemoAppPage slug={slug} />;
  notFound();
}
