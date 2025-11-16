"use client";

import { useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./SwitchLang.module.css";
import { usePathname } from "@/i18n/navigation";

import Link from "next/link";
import Image from "next/image";

function SwitchLang({ className, onClick }) {
  const locale = useLocale();
  const pathname = usePathname();
  // Normalize pathname: remove leading/trailing slashes and leading locale if present
  const parts = pathname ? pathname.split("/").filter(Boolean) : [];
  if (parts[0] === "en" || parts[0] === "ar") parts.shift();
  const restPath = parts.join("/");
  const targetLocale = locale === "ar" ? "en" : "ar";
  const href = restPath ? `/${targetLocale}/${restPath}` : `/${targetLocale}`;

  return (
    <Link
      href={href}
      className={`${classes.main} ${className}`}
      title={locale === "en" ? "Switch to Arabic" : "التغيير إلى الإنجليزية"}
    >
      <span className={classes.langShort}>{locale === "ar" ? "En" : "Ar"}</span>
    </Link>
  );
}

export default SwitchLang;
