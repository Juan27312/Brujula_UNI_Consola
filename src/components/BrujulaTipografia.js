
import {
  Inter,
  Plus_Jakarta_Sans,
} from "next/font/google";

export const brujulaInter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--br-inter",
  weight: ["400", "500", "600", "700"],
});

export const brujulaJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--br-jakarta",
  weight: ["400", "500", "600", "700"],
});

export const tipografiaBrujula = [
  brujulaInter.variable,
  brujulaJakarta.variable,
].join(" ");
