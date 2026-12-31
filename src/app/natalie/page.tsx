import type { Metadata, Viewport } from "next"
import { La_Belle_Aurore } from "next/font/google"
import RedHairedGirl from "./RedHairedGirl"

const titleFont = La_Belle_Aurore({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-title",
})

// Überraschung: nirgends verlinken und nicht in Suchmaschinen aufnehmen.
export const metadata: Metadata = {
  title: "Red Haired Girl",
  description: "",
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: "#4a0b1c",
  viewportFit: "cover",
}

export default function NataliePage() {
  return (
    <div className={titleFont.variable}>
      <RedHairedGirl />
    </div>
  )
}
