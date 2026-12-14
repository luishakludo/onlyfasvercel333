import { PixelScripts } from "@/components/landing/pixel-scripts"
import SalesPageLayout from "../page/layout"
import { UtmifyScripts } from "./utmify-scripts"

const META_PIXEL_ID = "1148335331148737"

export default function SalesPageTwoLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PixelScripts facebook={META_PIXEL_ID} />
      <UtmifyScripts />
      <SalesPageLayout>{children}</SalesPageLayout>
    </>
  )
}
