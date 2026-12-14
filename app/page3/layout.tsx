import { PixelScripts } from "@/components/landing/pixel-scripts"
import SalesPageLayout from "../page/layout"

const META_PIXEL_ID = "1181057741029508"
const UTMIFY_PIXEL_ID = "6b19f2bcbfaea06b7cd41601"

export default function SalesPageThreeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PixelScripts facebook={META_PIXEL_ID} utmify={UTMIFY_PIXEL_ID} utmifyIsStripe />
      <div className="theme-rose">
        <SalesPageLayout>{children}</SalesPageLayout>
      </div>
    </>
  )
}
