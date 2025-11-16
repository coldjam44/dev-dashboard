"use client";

import { useContext, useState, useEffect } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import classes from "./Search.module.css";
import Image from "next/image";
import { useSearchParams } from "next/navigation";

function Search({ placeholder, searchedItems }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (searchParams.get("search") !== null)
      setQuery(searchParams.get("search"));
  }, [searchParams]);

  const handleInputChange = (e) => {
    setQuery(e.target.value);
  };

  const handleShowSearchResults = (e) => {
    if (e) e.preventDefault();

    const params = new URLSearchParams(searchParams);

    if (query) {
      params.set("search", query);
    } else {
      params.delete("search");
    }

    router.push("?" + params.toString());
  };

  return (
    <form className={classes.main} onSubmit={handleShowSearchResults}>
      <input
        type="text"
        placeholder={placeholder}
        className={classes.input}
        value={query}
        onChange={handleInputChange}
      />
      <button className={classes.submitBtn}>
        <Image src="/icons/search.svg" alt="Search" width="24" height="24" />
      </button>
    </form>
  );
}

export default Search;
