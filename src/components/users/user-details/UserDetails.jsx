"use client";

import { useState, useEffect, useContext } from "react";
import classes from "./UserDetails.module.css";
import { useLocale } from "next-intl";
import axios from "axios";

import LoadingSpinner from "../../general/LoadingSpinner";
import Hero from "./Hero";
import UserAds from "./UserAds";

import AuthContext from "@/store/auth";

function UserDetails({ userId }) {
  const locale = useLocale();
  const { authData } = useContext(AuthContext);
  const [data, setData] = useState({});
  const [loadingUserDetails, setLoadingUserDetails] = useState(true);
  const [userDetails, setUserDetails] = useState({});

  useEffect(() => {
    (async () => {
      if (!authData.token) return;

      const response = await axios.get(
        process.env.NEXT_PUBLIC_BASE_URL + "/userdetials/" + userId,
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );

      setUserDetails(response.data);
      setLoadingUserDetails(false);
    })();
  }, [authData.token]);

  if (loadingUserDetails) return <LoadingSpinner isFullscreen />;

  return (
    <section className="page-section">
      <Hero data={userDetails} />
      <UserAds
        ads={userDetails.ads}
        profileImage={userDetails.profile_image}
        name={userDetails.first_name + " " + userDetails.last_name}
      />
    </section>
  );
}

export default UserDetails;
