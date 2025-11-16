"use client";

import { useState, useEffect, useRef } from "react";
import classes from "./UserAds.module.css";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRouter, usePathname } from "@/i18n/navigation";

import AdCard from "../../general/AdCard/CarCard";
import Search from "../../general/Search";

function UserAds({ ads, profileImage, name }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("UserAds");
  const searchParams = useSearchParams();
  const [adsSearchResults, setAdsSearchResults] = useState([]);
  const adsGridRef = useRef();

  useEffect(() => {
    const sQuery = searchParams.get("search");

    if (sQuery === null) {
      setAdsSearchResults([]);
      return;
    }

    const searchResults = ads.filter(
      (ad) => ad.title.includes(sQuery) || ad.description.includes(sQuery)
    );

    setAdsSearchResults(searchResults);
    adsGridRef.current.scrollIntoView();
  }, [searchParams]);

  return (
    <div className={classes.main}>
      <header className={classes.adsHeader}>
        <h2 className={classes.title}>
          {locale === "en" ? "Ads" : "الإعلانات"}
        </h2>
        <Search
          placeholder={
            locale === "en"
              ? `Search ${name} ads...`
              : "ابحث في إعلانات ..." + name
          }
        />
      </header>
      <div className={classes.adsGrid} ref={adsGridRef}>
        {!adsSearchResults.length
          ? ads.map((ad) => {
              return (
                <AdCard
                  key={ad.id}
                  adID={ad.id}
                  image={ad.main_image}
                  name={ad.title}
                  price={ad.price}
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
                    profileImage !== null ? profileImage : "/icons/user.png"
                  }
                  ownerName={ad.user_name}
                />
              );
            })
          : adsSearchResults.map((ad) => {
              return (
                <AdCard
                  key={ad.id}
                  adID={ad.id}
                  image={ad.main_image}
                  name={ad.title}
                  price={ad.price}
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
                    profileImage !== null ? profileImage : "/icons/user.png"
                  }
                  ownerName={ad.user_name}
                />
              );
            })}

        {ads.length === 0 ? (
          <p className="no-items-feedback">{t("noAdsFallback")}</p>
        ) : null}
      </div>
    </div>
  );
}

export default UserAds;
