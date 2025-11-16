"use client";

import { useContext, useEffect, useState } from "react";
import classes from "./Home.module.css";
import axios from "axios";
import { useLocale } from "next-intl";

import Image from "next/image";
import StatsCard from "./StatsCard";
import LoadingSpinner from "../general/LoadingSpinner";

import AuthContext from "@/store/auth";

function Home({ wholeWebsiteVisitors }) {
  const locale = useLocale();
  const { authData, logout } = useContext(AuthContext);
  const [usersCount, setUsersCount] = useState(0);
  const [adsCount, setAdsCount] = useState(0);
  const [loadingCounts, setLoadingCounts] = useState(true);

  useEffect(() => {
    (async () => {
      if (!authData.token) return;

      try {
        const usersCountResponse = await axios.get(
          process.env.NEXT_PUBLIC_BASE_URL + "/userauths/count",
          {
            headers: {
              Authorization: `Bearer ${authData.token}`,
            },
          }
        );
        const adsCountResponse = await axios.get(
          process.env.NEXT_PUBLIC_BASE_URL + "/ads/stats",
          {
            headers: {
              Authorization: `Bearer ${authData.token}`,
            },
          }
        );

        setUsersCount(usersCountResponse.data.count);
        setAdsCount(adsCountResponse.data.total_ads);
      } catch ({ response }) {
        // Handle both JSON and HTML error responses
        if (response?.data?.message) {
          // JSON error response
          const message = typeof response.data.message === 'object'
            ? response.data.message[locale] || response.data.message
            : response.data.message;
          alert(message);
        } else if (response?.status === 401) {
          // Authentication error
          alert(locale === "en" ? "Session expired. Please login again." : "انتهت الجلسة. يرجى تسجيل الدخول مرة أخرى.");
        } else {
          // Other errors (HTML responses, network errors, etc.)
          alert(locale === "en" ? "An error occurred while loading dashboard data." : "حدث خطأ أثناء تحميل بيانات لوحة التحكم.");
        }
        logout();
      }

      setLoadingCounts(false);
    })();
  }, [authData.token]);

  if (loadingCounts) return <LoadingSpinner isFullscreen />;

  return (
    <div className={`page-section ${classes.main}`}>
      <h1 className={classes.title}>
        {locale === "en" ? "Motors Sooq" : "موتورز سوق"}
      </h1>

      <div className={classes.statsGrid}>
        <StatsCard
          icon="/icons/users.svg"
          title={locale === "en" ? "Total Users" : "عدد المستخدمين الكلي"}
          stats={usersCount}
        />
        <StatsCard
          icon="/icons/ads.svg"
          title={locale === "en" ? "Total Ads" : "عدد الإعلانات الكلي"}
          stats={adsCount}
        />
        <StatsCard
          icon="/icons/eye-filled.svg"
          title={
            locale === "en" ? "Website Live Visitors" : "زائرو الموقع الآن"
          }
          stats={wholeWebsiteVisitors}
        />
      </div>
    </div>
  );
}

export default Home;
