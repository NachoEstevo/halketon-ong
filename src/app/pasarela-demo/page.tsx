import type { Metadata } from "next";

import { DonationGatewayDemo } from "@/components/donations/donation-gateway-demo";

export const metadata: Metadata = {
  title: "Vueltito checkout demo",
  description: "Mockup filmable de checkout con donacion integrada"
};

export default function PasarelaDemoPage() {
  return <DonationGatewayDemo />;
}
