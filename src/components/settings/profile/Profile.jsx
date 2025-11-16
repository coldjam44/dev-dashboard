"use client";

import { useState, useContext, useEffect } from "react";
import classes from "./Profile.module.css";
import { useLocale, useTranslations } from "next-intl";

import Image from "next/image";
import Field from "../../general/form/Field";
import LoadingSpinner from "../../general/LoadingSpinner";

import AuthContext from "@/store/auth";

function Profile() {
  const locale = useLocale();
  const t = useTranslations("Settings");
  const { authing, authData, updateProfile } = useContext(AuthContext);
  const [profilePhoto, setProfilePhoto] = useState({
    file: null,
    link: "/icons/user.png",
  });
  const [personalInfoChanged, setPersonalInfoChanged] = useState(false);
  const [personalInfo, setPersonalInfo] = useState({
    first_name: "",
    last_name: "",
    email: "",
  });

  useEffect(() => {
    if (authData.token) {
      setProfilePhoto((prev) => ({
        ...prev,
        link:
          authData.profile_image !== null
            ? authData.profile_image
            : "/icons/user.png",
      }));
      setPersonalInfo({
        first_name: authData.first_name,
        last_name: authData.last_name,
        email: authData.email,
      });
    }
  }, [authData.token]);

  useEffect(() => {
    checkIfChanged();
  }, [personalInfo, authData]);

  const checkIfChanged = () => {
    const infoHasChanged = Object.keys(personalInfo).some(
      (infoKey) => personalInfo[infoKey] !== authData[infoKey]
    );
    setPersonalInfoChanged(infoHasChanged);
  };

  const handleInfoPieceChange = (e) => {
    const newPersonalInfo = {
      ...personalInfo,
      [e.target.id]: e.target.value,
    };
    setPersonalInfo(newPersonalInfo);
  };

  const handleProfilePhotoChange = async (e) => {
    const file = e.target.files[0];

    const fileSizeInMB = file.size / 1024 / 1024;
    if (fileSizeInMB > 2) {
      alert(
        locale === "en"
          ? "The photo size must be lower than or equal 2MB"
          : "يجب ألا تزيد صورة الملف الشخصي عن 2 ميجابايت"
      );
      return;
    }

    const fileUrl = URL.createObjectURL(file);
    setProfilePhoto({
      file,
      link: fileUrl,
    });
    const isUpdated = await updateProfile({ profile_image: file });
    if (isUpdated) {
      alert(
        locale === "en"
          ? "Profile photo updated successfully!"
          : "تم تغيير صورة الملف الشخصي بنجاح!"
      );
    }
  };

  const handleSubmitPersonalInfo = async (e) => {
    e.preventDefault();

    if (!personalInfoChanged) return;

    const isUpdated = await updateProfile(personalInfo);
    if (isUpdated) {
      alert(
        locale === "en"
          ? "Personal Information updated successfully!"
          : "تم تحديث البيانات الشخصية بنجاح!"
      );
    }
  };

  if (authing) return <LoadingSpinner isFullscreen />;

  return (
    <div>
      <div className={classes.sectionGrid}>
        <div className={classes.subtitleContainer}>
          <h3 className={classes.subtitle}>{t("Titles.1")}</h3>
          <label className={classes.fileInputLabel}>
            <input
              type="file"
              accept="image/*"
              className={classes.fileInput}
              onChange={handleProfilePhotoChange}
            />
            <Image
              src="/icons/image-add.svg"
              alt="add profile photo"
              width="20"
              height="20"
            />
            {t("Buttons.1")}
          </label>
        </div>
        <div className={classes.profilePhotoPreview}>
          <div className={classes.profilePhotoContainer}>
            <Image
              src={profilePhoto.link}
              alt={
                authData.first_name
                  ? authData.first_name + " " + authData.last_name
                  : "profile photo"
              }
              fill
            />
          </div>
          <Image
            className={classes.verifiedBadge}
            src="/icons/verified.svg"
            alt="verified"
            width="37"
            height="37"
          />
        </div>
      </div>
      <form className={classes.sectionGrid} onSubmit={handleSubmitPersonalInfo}>
        <div className={classes.subtitleContainer}>
          <h3 className={classes.subtitle}>{t("Titles.2")}</h3>
          <button
            className={`${classes.saveChangesBtn} ${
              personalInfoChanged ? "" : classes.disabled
            }`}
          >
            {t("Buttons.2")}
          </button>
        </div>
        <div className={classes.personalInfoFields}>
          <div className={classes.fieldsRow}>
            <Field
              id="first_name"
              type="text"
              label={locale === "en" ? "First name" : "الاسم الأول"}
              placeholder={locale === "en" ? "First name" : "أدخل اسمك الأول"}
              onChange={handleInfoPieceChange}
              value={personalInfo.first_name}
            />
            <Field
              id="last_name"
              type="text"
              label={locale === "en" ? "Last name" : "الاسم الأخير"}
              placeholder={locale === "en" ? "Last name" : "أدخل اسمك الأخير"}
              onChange={handleInfoPieceChange}
              value={personalInfo.last_name}
            />
          </div>

          <Field
            id="email"
            type="email"
            label={locale === "en" ? "Email" : "البريد الإلكتروني"}
            placeholder={
              locale === "en" ? "Enter your email" : "أدخل بريدك الإلكتروني"
            }
            onChange={handleInfoPieceChange}
            value={personalInfo.email}
          />
        </div>
      </form>
    </div>
  );
}

export default Profile;
