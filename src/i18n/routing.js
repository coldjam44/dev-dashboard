import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  // A list of all locales that are supported
  locales: ["en", "ar"],

  // Used when no locale matches
  defaultLocale: "en",
  
  // Always require locale prefix for proper routing with [locale] folder structure
  localePrefix: "always"
});
