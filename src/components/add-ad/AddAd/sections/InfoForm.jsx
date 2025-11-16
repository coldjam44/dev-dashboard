"use client";

import { useState, useContext, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import classes from "./InfoForm.module.css";

import Title from "../general/Title";
import Form from "../../../general/form/Form";
import Field from "../../../general/form/Field";
import SubmitButton from "../../../general/form/SubmitButton";
import LoadingSpinner from "../../../general/LoadingSpinner";

import AddOrEditContext from "@/store/add-or-edit-ad";

function InfoForm({ onAddClick, isAddingAd, currency, isKilometerEnabled }) {
  const locale = useLocale();
  const t = useTranslations("AddAd");
  const { addUploadProgress } = useContext(AddOrEditContext);

  useEffect(() => {}, [addUploadProgress]);

  const [data, setData] = useState({
    title: "",
    price: "",
    phone_number: "",
    address: "",
    description: "",
  });

  const handleInputChange = (e) => {
    setData((prevData) => ({ ...prevData, [e.target.id]: e.target.value }));
  };

  const handleSubmitForm = () => {
    onAddClick(data);
  };

  return (
    <div className={classes.main}>
      <Title>{t("titles.6")}</Title>
      <Form onSubmit={handleSubmitForm}>
        <Field
          id="title"
          type="text"
          label={locale === "en" ? "Title" : "العنوان"}
          placeholder={
            locale === "en" ? "Enter ad title" : "أدخل عنوانًا للإعلان"
          }
          value={data.title}
          onChange={handleInputChange}
        />
        <Field
          id="price"
          type="number"
          label={(locale === "en" ? "Price" : "السعر") + ` (${currency})`}
          placeholder={locale === "en" ? "Enter ad price" : "أدخل سعر الإعلان"}
          value={data.price}
          onChange={handleInputChange}
        />
        {isKilometerEnabled ? (
          <Field
            id="kilometer"
            type="number"
            label={locale === "en" ? "Kilometers" : "عدد الكيلومترات"}
            placeholder={
              locale === "en" ? "Enter kilometers" : "أدخل عدد الكيلومترات"
            }
            value={data.kilometer}
            onChange={handleInputChange}
          />
        ) : null}
        <Field
          id="phone_number"
          type="tel"
          label={
            locale === "en"
              ? "Whatsapp Number (optional)"
              : "رقم الواتساب (اختياري)"
          }
          placeholder={
            locale === "en" ? "Enter your whatsapp number" : "أدخل رقم الواتساب"
          }
          value={data.phone_number}
          onChange={handleInputChange}
          isNotRequired
        />
        <Field
          id="address"
          type="address"
          label={locale === "en" ? "Address" : "المكان"}
          placeholder={locale === "en" ? "Enter ad address" : "أدخل المكان"}
          value={data.address}
          onChange={handleInputChange}
        />
        <div className={classes.descField}>
          <label htmlFor="description">
            {locale === "en" ? "Description" : "الوصف"}
          </label>
          <textarea
            id="description"
            placeholder={
              locale === "en"
                ? "Enter a description for your ad"
                : "أدخل وصف لإعلانك"
            }
            value={data.description}
            onChange={handleInputChange}
            required
          ></textarea>
          ...
        </div>

        <SubmitButton isLoading={isAddingAd}>
          {isAddingAd ? (
            <>
              <LoadingSpinner /> <span>... {addUploadProgress}%</span>
            </>
          ) : (
            t("addBtn")
          )}
        </SubmitButton>
      </Form>
    </div>
  );
}

export default InfoForm;
