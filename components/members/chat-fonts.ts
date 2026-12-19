import { Bricolage_Grotesque, DM_Sans } from "next/font/google"

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  weight: ["600", "700", "800"],
})

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dmsans",
})

/** Mesmas fontes da plataforma InPriv (/home), carregadas aqui porque o chat aparece em páginas de venda fora dela. */
export const inprivFontClass = `${bricolage.variable} ${dmSans.variable}`
