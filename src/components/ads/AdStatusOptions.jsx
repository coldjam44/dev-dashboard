"use client";

import { useContext, useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./AdStatusOptions.module.css";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

import Image from "next/image";
import ClickOutsideWrapper from "../general/ClickOutsideWrapper";

function AdStatusOptions({ countries }) {
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isDropVisible, setIsDropVisible] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState({
    value: "all",
    text: locale === "en" ? "all" : "الكل",
  });

  const handleToggleDropdown = () => {
    setIsDropVisible((prev) => !prev);
  };

  const handleCloseDropdown = () => {
    setIsDropVisible(false);
  };

  const handleStatusChange = (status) => {
    setSelectedStatus({
      value: status,
      text:
        locale === "en"
          ? status
          : status === "all"
          ? "الكل"
          : status === "approved"
          ? "مقبول"
          : status === "rejected"
          ? "مرفوض"
          : status === "auction"
          ? "مزاد"
          : "تحت المراجعة",
    });

    const params = new URLSearchParams(searchParams);
    params.set("ad_status", status);
    router.replace("?" + params.toString());
  };

  return (
    <div className={classes.main}>
      <ClickOutsideWrapper onClickOutside={handleCloseDropdown}>
        <div
          className={classes.value}
          onClick={handleToggleDropdown}
          title={selectedStatus.text}
        >
          {selectedStatus.text}
        </div>

        <div
          className={`${classes.dropdown} ${
            isDropVisible ? classes.active : ""
          }`}
        >
          <span
            className={`${classes.option} ${
              selectedStatus.value === "all" ? classes.active : ""
            }`}
            onClick={() => {
              handleStatusChange("all");
              handleCloseDropdown();
            }}
          >
            {locale === "en" ? "all" : "الكل"}
          </span>
          <span
            className={`${classes.option} ${
              selectedStatus.value === "approved" ? classes.active : ""
            }`}
            onClick={() => {
              handleStatusChange("approved");
              handleCloseDropdown();
            }}
          >
            {locale === "en" ? "approved" : "مقبول"}
          </span>
          <span
            className={`${classes.option} ${
              selectedStatus.value === "pending" ? classes.active : ""
            }`}
            onClick={() => {
              handleStatusChange("pending");
              handleCloseDropdown();
            }}
          >
            {locale === "en" ? "pending" : "تحت المراجعة"}
          </span>
          <span
            className={`${classes.option} ${
              selectedStatus.value === "auction" ? classes.active : ""
            }`}
            onClick={() => {
              handleStatusChange("auction");
              handleCloseDropdown();
            }}
          >
            {locale === "en" ? "auction" : "مزاد"}
          </span>
        </div>
      </ClickOutsideWrapper>
    </div>
  );
}

export default AdStatusOptions;
