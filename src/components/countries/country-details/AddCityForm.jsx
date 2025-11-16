"use client";

import { useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./AddCityForm.module.css";
import { useParams } from "next/navigation";
import axios from "axios";
import objectToFormData from "@/utils/objToFormData";

import Modal from "../../general/Modal";
import Form from "../../general/form/Form";
import Field from "../../general/form/Field";
import FileInput from "../../general/form/FileInput";
import SubmitButton from "../../general/form/SubmitButton";
import LoadingSpinner from "../../general/LoadingSpinner";

function AddCityForm({ onClose, editedItem }) {
  const locale = useLocale();
  const params = useParams();
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState({
    name_en: "",
    name_ar: "",
    country_id: 0,
  });

  useEffect(() => {
    if (editedItem) {
      setData({
        name_en: editedItem.name_en,
        name_ar: editedItem.name_ar,
        country_id: editedItem.country_id,
      });
    }
  }, [editedItem]);

  useEffect(() => {
    setData((prev) => ({
      ...prev,
      country_id: params.countryId,
    }));
  }, []);

  const handleInputChange = (e) => {
    setData((prev) => ({ ...prev, [e.target.id]: e.target.value }));
  };

  const handleSubmitForm = async () => {
    setSubmitting(true);

    const reqBody = objectToFormData(data);

    try {
      if (editedItem) {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/cities/" + editedItem.id,
          reqBody
        );

        alert(
          locale === "en"
            ? "City is updated successfully!"
            : "تم تحديث المدينة بنجاح!"
        );
      } else {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/cities",
          reqBody
        );

        alert(
          locale === "en"
            ? "City is added successfully!"
            : "تم إضافة المدينة بنجاح!"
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
            ? "Edit City"
            : "تعديل المدينة"
          : locale === "en"
          ? "Add New City"
          : "أضف مدينة جديدة"}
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

export default AddCityForm;
