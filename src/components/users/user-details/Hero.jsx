"use client";

import { useState, useContext } from "react";
import { useTranslations, useLocale } from "next-intl";
import classes from "./Hero.module.css";
import axios from "axios";
import { Link, useRouter } from "@/i18n/navigation";

import Image from "next/image";
import LoadingSpinner from "../../general/LoadingSpinner";

import AuthContext from "@/store/auth";

function Hero({ data }) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("SellerProfile");
  const { authData } = useContext(AuthContext);
  const [blocking, setBlocking] = useState(false);

  const handleToggleBlockingUser = async () => {
    setBlocking(true);

    try {
      const response = await axios.post(
        process.env.NEXT_PUBLIC_BASE_URL + "/blockUser",
        {
          id: data.id,
        },
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );
      const resData = response.data.user;

      if (resData.is_blocked) {
        alert(
          locale === "en"
            ? "User is blocked successfully"
            : "تم حظر هذا المستخدم"
        );
      } else {
        alert(
          locale === "en"
            ? "User is unblocked successfully"
            : "تم إلغاء حظر هذا المستخدم"
        );
      }

      window.location.reload();
    } catch (error) {
      console.log(error);
      setBlocking(false);
    }
  };

  const handleGoToAddAdForUser = () => {
    try {
      console.log("Go to add ad for user", data && data.id);
      // try Next.js navigation first
      router.push(`/dashboard/add-ad?user=${data.id}`);
    } catch (err) {
      console.error("router.push failed, falling back to location.href", err);
      // fallback to full-page navigation
      window.location.href = `/dashboard/add-ad?user=${data.id}`;
    }
  };

  return (
    <div className={classes.main}>
      <div className={classes.container}>
        <div className={classes.coverContainer}>
          <Image
            src={
              data.cover_image !== null
                ? data.cover_image
                : "/images/profile-cover.jpeg"
            }
            alt={data.first_name + " " + data.last_name}
            fill
          />
        </div>
        <div className={classes.infoContainer}>
          <div className={classes.pictureContainer}>
            <Image
              src={
                data.profile_image !== null
                  ? data.profile_image
                  : "/icons/user.png"
              }
              alt={data.first_name + " " + data.last_name}
              fill
            />
          </div>

          <div className={classes.nameContainer}>
            <h2 className={classes.name}>
              {data.first_name + " " + data.last_name}
            </h2>
            <div className={classes.follows}>
              <span className={classes.followers}>
                {data.followers_count} {t("followers")}
              </span>
              <span className={classes.following}>
                {data.following_count} {t("following")}
              </span>
            </div>
            <p className={classes.infoPieces}>
              <span className={classes.infoPiece}>
                {locale === "en" ? "Phone:" : "الموبايل:"}
                <Link href={`tel:${data.phone_number}`}>
                  {data.phone_number}
                </Link>
              </span>
              <span className={classes.infoPiece}>
                {locale === "en" ? "Email:" : "الإيميل:"}
                <Link href={`mailto:${data.email}`}>{data.email}</Link>
              </span>
            </p>
          </div>

          <div className={classes.action}>
            <button
              className={`${classes.actionBtn} ${classes.addAdBtn}`}
              onClick={handleGoToAddAdForUser}
            >
              {t("addAdBtn")} {data.first_name}
            </button>
            <button
              className={classes.actionBtn}
              onClick={handleToggleBlockingUser}
            >
              {blocking ? (
                <LoadingSpinner dark />
              ) : (
                <>
                  <Image
                    src="/icons/block.svg"
                    alt="block"
                    width="20"
                    height="20"
                  />
                  {data.is_blocked ? t("unblockBtn") : t("blockBtn")}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Hero;
