"use client";

import { useState, useEffect } from "react";
import classes from "./SettingsHeader.module.css";
import { usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

function SettingsHeader() {
  const pathname = usePathname();
  const t = useTranslations("Settings");
  const [currentPage, setCurrentPage] = useState("profile");

  useEffect(() => {
    const pathArray = pathname.split("/");
    setCurrentPage(pathArray[pathArray.length - 1]);
  }, [pathname]);

  return (
    <div className={classes.main}>
      <h1 className={classes.title}>{t("Header.title")}</h1>
      <p className={classes.description}>{t("Header.description")}</p>
      <nav className={classes.pagesNav}>
        <Link
          href="/dashboard/settings/profile"
          className={`${classes.pagesNavItem} ${
            currentPage === "profile" ? classes.active : ""
          }`}
        >
          {t("Header.navBtn1")}
        </Link>
        <Link
          href="/dashboard/settings/security"
          className={`${classes.pagesNavItem} ${
            currentPage === "security" ? classes.active : ""
          }`}
        >
          {t("Header.navBtn2")}
        </Link>
      </nav>
    </div>
  );
}

export default SettingsHeader;
