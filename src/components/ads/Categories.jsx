"use client";

import { useEffect, useState } from "react";
import classes from "./Categories.module.css";
import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

import { Link } from "@/i18n/navigation";

function Categories({ categories }) {
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [currentCategory, setCurrentCategory] = useState();

  useEffect(() => {
    const pathArray = pathname.split("/");
    setCurrentCategory(pathArray[pathArray.length - 1]);
  }, [pathname]);

  return (
    <div className={classes.main}>
      {categories.map((category) => {
        return (
          <Link
            key={category.id}
            href={`/dashboard/ads/${category.id}?country=${searchParams.get(
              "country"
            )}&${
              searchParams.get("ad_status") !== null &&
              searchParams.get("ad_status") !== "all"
                ? `ad_status=${searchParams.get("ad_status")}`
                : ""
            }`}
            className={`${classes.category} ${
              category.id == currentCategory ? classes.active : ""
            }`}
          >
            {category["name_" + locale]}
          </Link>
        );
      })}
    </div>
  );
}

export default Categories;
