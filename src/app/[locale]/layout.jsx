import {
  Plus_Jakarta_Sans,
  Playfair_Display,
  Montserrat,
  Poppins,
  Inter,
  Noto_Kufi_Arabic,
} from "next/font/google";
import "@/styles/globals.css";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";

import { AuthContextProvider } from "@/store/auth";
import { NotificationsContextProvider } from "@/store/notifications";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus",
  subsets: ["latin"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

const noto = Noto_Kufi_Arabic({
  variable: "--font-noto",
  subsets: ["latin"],
});

export const metadata = {
  title: "Motors Sooq | Dashboard",
  description: "Search thousands of classifieds all in one place",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }) {
  // Ensure that the incoming `locale` is valid
  // `params` can be async in some Next.js runtimes; await it before use to satisfy
  // the App Router's dynamic API requirements.
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // The root layout provides the <html> and <body> tags. Apply font CSS and
  // direction on a wrapper div so locale-specific settings still take effect.
  const wrapperClass = `${plusJakartaSans.variable} ${playfairDisplay.variable} ${montserrat.variable} ${poppins.variable} ${inter.variable} ${noto.variable}`;

  return (
    <NextIntlClientProvider>
      <AuthContextProvider>
        <NotificationsContextProvider>
          <div className={wrapperClass} dir={locale === "en" ? "ltr" : "rtl"}>
            {children}
          </div>
        </NotificationsContextProvider>
      </AuthContextProvider>
    </NextIntlClientProvider>
  );
}
