"use client";

import { useState, useContext } from "react";
import { useLocale, useTranslations } from "next-intl";
import { redirect } from "next/navigation";
import classes from "./Form.module.css";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

import FormComponent from "../../general/form/Form";
import Field from "../../general/form/Field";
import CheckField from "../../general/form/CheckField";
import SubmitButton from "../../general/form/SubmitButton";
import LoadingSpinner from "../../general/LoadingSpinner";

function Form({ onSubmit, authing }) {
  const locale = useLocale();
  const t = useTranslations("SignIn");
  const [data, setData] = useState({
    email: "",
    password: "",
  });

  const handleInputChange = (e) => {
    setData((prev) => ({ ...prev, [e.target.id]: e.target.value }));
  };

  const handleSubmitForm = () => {
    let allFilled = true;

    Object.values(data).forEach((val) => {
      if (val.trim() === "") {
        allFilled = false;
      }
    });

    if (!allFilled) {
      alert(
        locale === "en"
          ? "Please fill in all fields."
          : "من فضلك قم بملء كافة الحقول"
      );
      return;
    }

    onSubmit(data);
  };

  return (
    <FormComponent onSubmit={handleSubmitForm}>
      <Field
        id="email"
        type="email"
        label={locale === "en" ? "Email" : "البريد الإلكتروني"}
        placeholder={
          locale === "en" ? "Enter your email" : "أدخل بريدك الإلكتروني"
        }
        onChange={handleInputChange}
        value={data.email}
      />
      <Field
        id="password"
        type="password"
        label={locale === "en" ? "Password" : "كلمة المرور"}
        placeholder={
          locale === "en" ? "Enter your password" : "أدخل كلمة المرور"
        }
        onChange={handleInputChange}
        value={data.password}
      />
      <div className={classes.forgotContainer}>
        <CheckField label={locale === "en" ? "Remember me" : "تذكرني"} />
      </div>
      <SubmitButton>
        {authing ? <LoadingSpinner /> : t("submitBtn")}
      </SubmitButton>
    </FormComponent>
  );
}

export default Form;
