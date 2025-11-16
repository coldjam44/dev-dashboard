"use client";

import { useState, useEffect, useContext } from "react";
import classes from "./Security.module.css";
import { useLocale, useTranslations } from "next-intl";

import Image from "next/image";
import Field from "../../general/form/Field";
import LoadingSpinner from "../../general/LoadingSpinner";

import AuthContext from "@/store/auth";

function Security() {
  const locale = useLocale();
  const t = useTranslations("Settings");
  const { authing, updateProfile } = useContext(AuthContext);
  const [inputsChanged, setInputsChanged] = useState(false);
  const [passwords, setPasswords] = useState({
    old_password: "",
    new_password: "",
    new_password_confirmation: "",
  });

  useEffect(() => {
    checkIfChanged();
  }, [passwords]);

  const checkIfChanged = () => {
    const inputsHasNOTChanged = Object.values(passwords).some((v) => v === "");
    setInputsChanged(!inputsHasNOTChanged);
  };

  const handleInputChange = (e) => {
    setPasswords((prev) => ({
      ...prev,
      [e.target.id]: e.target.value.trim(),
    }));
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();

    // Check if new password values matching
    if (passwords.new_password !== passwords.new_password_confirmation) {
      alert(
        locale === "en"
          ? "The new password confirmation does not match!"
          : "تأكيد كلمة المرور الجديدة لا يتطابق!"
      );
      return;
    }

    const isUpdated = await updateProfile(passwords);
    if (isUpdated) {
      alert(
        locale === "en"
          ? "Password updated successfully!"
          : "تم تحديث كلمة المرور بنجاح!"
      );
      setPasswords({
        old_password: "",
        new_password: "",
        new_password_confirmation: "",
      });
    }
  };

  if (authing) return <LoadingSpinner isFullscreen />;

  return (
    <form className={classes.sectionGrid} onSubmit={handleSubmitForm}>
      <div className={classes.subtitleContainer}>
        <h3 className={classes.subtitle}>{t("Titles.3")}</h3>
        <button
          className={`${classes.saveChangesBtn} ${
            inputsChanged ? "" : classes.disabled
          }`}
        >
          {t("Titles.3")}
        </button>
      </div>
      <div className={classes.personalInfoFields}>
        <Field
          id="old_password"
          type="password"
          label={locale === "en" ? "Current Password" : "كلمة المرور الحالية"}
          placeholder={
            locale === "en"
              ? "Enter current password"
              : "أدخل كلمة المرور الحالية"
          }
          onChange={handleInputChange}
          value={passwords.old_password}
        />
        <Field
          id="new_password"
          type="password"
          label={locale === "en" ? "New Password" : "كلمة المرور الجديدة"}
          placeholder={
            locale === "en" ? "Enter new password" : "أدخل كلمة المرور الجديدة"
          }
          onChange={handleInputChange}
          value={passwords.new_password}
        />
        <Field
          id="new_password_confirmation"
          type="password"
          label={
            locale === "en"
              ? "Confirm new Password"
              : "تأكيد كلمة المرور الجديدة"
          }
          placeholder={
            locale === "en"
              ? "Re-enter new password"
              : "أعد إدخال كلمة المرور الجديدة"
          }
          onChange={handleInputChange}
          value={passwords.new_password_confirmation}
        />
      </div>
    </form>
  );
}

export default Security;
