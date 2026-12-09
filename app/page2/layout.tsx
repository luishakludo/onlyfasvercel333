import { PixelScripts } from "@/components/landing/pixel-scripts"
import SalesPageLayout from "../page/layout"

const META_PIXEL_ID = "1181057741029508"

export default function SalesPageTwoLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PixelScripts facebook={META_PIXEL_ID} />
      <SalesPageLayout>{children}</SalesPageLayout>
    </>
  )
}
