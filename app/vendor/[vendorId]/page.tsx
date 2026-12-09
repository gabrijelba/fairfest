import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VendorPos } from "@/components/vendor-pos";
import { vendors } from "@/data/vendors";

type Params = { params: Promise<{ vendorId: string }> };

function findVendor(vendorId: string) {
  const id = Number(vendorId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return vendors.find((vendor) => vendor.id === id) ?? null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { vendorId } = await params;
  return { title: findVendor(vendorId)?.name ?? "Štand" };
}

export default async function VendorPage({ params }: Params) {
  const { vendorId } = await params;
  const vendor = findVendor(vendorId);
  if (!vendor) notFound();

  return <VendorPos vendorId={vendor.id} name={vendor.name} menu={vendor.menu} />;
}
