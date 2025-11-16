"use client";

import { useState, useEffect, useRef } from "react";
import classes from "./AdsGrid.module.css";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname } from "@/i18n/navigation";
import axios from "axios";

import AdCard from "../general/AdCard/CarCard";
import LoadingSpinner from "../general/LoadingSpinner";
import InfiniteScroller from "../general/InfiniteScroller";

function AdsGrid({ ads, currentCountry, adStatus, adsPagination }) {
  const locale = useLocale();
  const t = useTranslations("Ads");
  const searchParams = useSearchParams();
  const loaderRef = useRef(null);
  const [allAds, setAllAds] = useState([]);
  const [pagination, setPagination] = useState(adsPagination);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loadingNextPageAds, setLoadingNextPageAds] = useState(false);

  useEffect(() => {
    handleSearchAds();
  }, [searchParams, currentCountry?.id, adStatus]);

  useEffect(() => {
    setAllAds(ads);
  }, [ads]);

  const handleSearchAds = async () => {
    if (searchParams.get("search") === null) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);

    const response = await axios.get(
      process.env.NEXT_PUBLIC_BASE_URL +
        "/search?query=" +
        searchParams.get("search") +
        `&country_id=${currentCountry.id}` +
        (adStatus ? `&status=${adStatus}` : "")
    );
    const resAds = response.data.ads;

    setSearchResults(resAds);
    setIsSearching(false);
  };

  const handleGetNextPageAdsByFilters = async (filtersData = {}) => {
    setLoadingNextPageAds(true);

    if (adStatus) filtersData.status = adStatus;
    filtersData.country_id = currentCountry.id;

    const apiParamsQuery = Object.keys(filtersData)
      .map((key) => {
        return `${key}=${filtersData[key]}`;
      })
      .join("&");

    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BASE_URL}/adss?${apiParamsQuery}`
      );
      const resData = response.data;

      setAllAds((prevAds) => [...prevAds, ...resData.ads]);

      setPagination(resData.pagination);
    } catch (error) {
      console.error(error);
    }

    setLoadingNextPageAds(false);
  };

  return (
    <div className={classes.main}>
      {isSearching ? (
        <LoadingSpinner dark />
      ) : !searchResults.length ? (
        <InfiniteScroller
          loaderRef={loaderRef}
          pagination={pagination}
          onGetNextPage={(nextPage) => {
            handleGetNextPageAdsByFilters({ page: nextPage });
          }}
          ads={allAds}
        >
          {allAds.map((ad) => {
            return (
              <AdCard
                key={ad.id}
                adID={ad.id}
                image={ad.main_image}
                name={ad.title}
                price={`${ad.price} ${currentCountry["currency_" + locale]}`}
                status={ad.status}
                model={
                  ad.details.some(
                    (detail) => detail.field_name.en === "Model Year"
                  )
                    ? ad.details.find(
                        (detail) => detail.field_name.en === "Model Year"
                      ).field_value[locale]
                    : locale === "en"
                    ? "All"
                    : "الكل"
                }
                maxDistance={ad.kilometer}
                region={ad.address}
                ownerPhoto={
                  ad.user_image !== null ? ad.user_image : "/icons/user.png"
                }
                ownerName={ad.user_name}
              />
            );
          })}

          <div className={classes.loadingSpinnerContainer} ref={loaderRef}>
            {loadingNextPageAds ? <LoadingSpinner dark /> : null}
          </div>
        </InfiniteScroller>
      ) : (
        searchResults.map((ad) => {
          return (
            <AdCard
              key={ad.id}
              adID={ad.id}
              image={ad.main_image}
              name={ad.title}
              price={`${ad.price} ${currentCountry["currency_" + locale]}`}
              status={ad.status}
              model={
                ad.details.some(
                  (detail) => detail.field_name.en === "Model Year"
                )
                  ? ad.details.find(
                      (detail) => detail.field_name.en === "Model Year"
                    ).field_value[locale]
                  : locale === "en"
                  ? "All"
                  : "الكل"
              }
              maxDistance={ad.kilometer}
              region={ad.address}
              ownerPhoto={
                ad.user_image !== null ? ad.user_image : "/icons/user.png"
              }
              ownerName={ad.user_name}
            />
          );
        })
      )}

      {ads.length === 0 && searchResults.length === 0 ? (
        <p className="no-items-feedback">{t("noAdsFallback")}</p>
      ) : null}
    </div>
  );
}

export default AdsGrid;
