"use client";

import { useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./AddCountryForm.module.css";
import axios from "axios";
import objectToFormData from "@/utils/objToFormData";
import imgUrlToImgFile from "@/utils/imgUrlToImgFile";

import Modal from "../general/Modal";
import Form from "../general/form/Form";
import Field from "../general/form/Field";
import FileInput from "../general/form/FileInput";
import SubmitButton from "../general/form/SubmitButton";
import LoadingSpinner from "../general/LoadingSpinner";

function AddCountryForm({ onClose, editedItem }) {
  const locale = useLocale();
  const [submitting, setSubmitting] = useState(false);
  const [image, setImage] = useState({ link: "/icons/user.png", value: "" });
  const [data, setData] = useState({
    name_en: "",
    name_ar: "",
    currency_en: "",
    currency_ar: "",
    image: null,
  });

  useEffect(() => {
    if (editedItem) {
      setData({
        name_en: editedItem.name_en,
        name_ar: editedItem.name_ar,
        currency_en: editedItem.currency_en,
        currency_ar: editedItem.currency_ar,
        image: imgUrlToImgFile(editedItem.image),
      });
      setImage({ link: editedItem.image, value: "" });
    }
  }, [editedItem]);

  const handleInputChange = (e) => {
    setData((prev) => ({ ...prev, [e.target.id]: e.target.value }));
  };

  const handleImageChange = (e) => {
    setImage({
      link: URL.createObjectURL(e.target.files[0]),
      value: e.target.value,
    });
    setData((prev) => ({
      ...prev,
      image: e.target.files[0],
    }));
  };

  const handleSubmitForm = async () => {
    if (data.image === null) {
      alert(
        locale === "en" ? "Country flag is required!" : "يجب رفع علم الدولة!"
      );
      return;
    }

    setSubmitting(true);

    const reqBody = objectToFormData(data);

    try {
      if (editedItem) {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/countries/" + editedItem.id,
          reqBody
        );

        alert(
          locale === "en"
            ? "Country is updated successfully!"
            : "تم تحديث الدولة بنجاح!"
        );
      } else {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/countries",
          reqBody
        );

        alert(
          locale === "en"
            ? "Country is added successfully!"
            : "تم إضافة الدولة بنجاح!"
        );
      }

      window.location.reload();
    } catch (error) {
      console.log(error);
    }

    setSubmitting(false);
  };

  return (
    <Modal onClose={onClose}>
      <h2 className={classes.title}>
        {editedItem
          ? locale === "en"
            ? "Edit Country"
            : "تعديل الدولة"
          : locale === "en"
          ? "Add New Country"
          : "أضف دولة جديدة"}
      </h2>

      <Form onSubmit={handleSubmitForm}>
        <Field
          id="name_en"
          type="text"
          label={
            locale === "en" ? "Country Name (English)" : "اسم الدولة (إنجليزي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.name_en}
        />
        <Field
          id="name_ar"
          type="text"
          label={
            locale === "en" ? "Country Name (Arabic)" : "اسم الدولة (عربي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.name_ar}
        />
        <Field
          id="currency_en"
          type="text"
          label={
            locale === "en"
              ? "Country Currency (English)"
              : "عملة الدولة (إنجليزي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.currency_en}
        />
        <Field
          id="currency_ar"
          type="text"
          label={
            locale === "en" ? "Country Currency (Arabic)" : "عملة الدولة (عربي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.currency_ar}
        />
        <FileInput
          label={locale === "en" ? "Country Flag:" : "علم الدولة:"}
          onChange={handleImageChange}
          value={image.value}
          imageLink={image.link}
        />
        <SubmitButton>
          {submitting ? (
            <LoadingSpinner />
          ) : locale === "en" ? (
            "Confirm"
          ) : (
            "تأكيد"
          )}
        </SubmitButton>
      </Form>
    </Modal>
  );
}

export default AddCountryForm;
