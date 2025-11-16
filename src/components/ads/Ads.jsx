"use client";

import { useEffect, useState } from "react";
import classes from "./Ads.module.css";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";

import Search from "../general/Search";
import Categories from "./Categories";
import Filters from "./Filters";

function Ads({ children, categories, countries }) {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const [isThereSearchResults, setIsThereSearchResults] = useState(false);

  useEffect(() => {
    if (searchParams.get("search") !== null) setIsThereSearchResults(true);
    else setIsThereSearchResults(false);
  }, [searchParams]);

  return (
    <section className="page-section">
      <header className={classes.adsHeader}>
        <Search
          placeholder={
            locale === "en" ? "Search Ads..." : "ابحث في الإعلانات..."
          }
        />
        <Filters countries={countries} />
      </header>
      {isThereSearchResults ? (
        <h2 className={classes.searchResultsTitle}>
          {locale === "en"
            ? 'Search results for "' + searchParams.get("search") + '"'
            : 'نتائج البحث لـ "' + searchParams.get("search") + '"'}
        </h2>
      ) : (
        <Categories categories={categories} />
      )}
      {/* Here will be the ads (got by category id) */}
      {children}
      {/* ----------------------------------------- */}
    </section>
  );
}

export default Ads;
