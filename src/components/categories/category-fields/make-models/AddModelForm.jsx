"use client";

import { useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./AddModelForm.module.css";
import { useParams } from "next/navigation";
import axios from "axios";
import objectToFormData from "@/utils/objToFormData";
import imgUrlToImgFile from "@/utils/imgUrlToImgFile";

import Modal from "../../../general/Modal";
import Form from "../../../general/form/Form";
import FieldValuesList from "../FieldValuesList";
import SubmitButton from "../../../general/form/SubmitButton";
import LoadingSpinner from "../../../general/LoadingSpinner";

function AddModelForm({ onClose }) {
  const locale = useLocale();
  const params = useParams();
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState({
    make_en: [],
    make_ar: [],
  });

  const handleAddValue = (valueEn, valueAr) => {
    setData((prev) => ({
      make_en: [...prev.make_en, valueEn],
      make_ar: [...prev.make_ar, valueAr],
    }));
  };

  const handleRemoveValue = (removedValueIndex) => {
    console.log(removedValueIndex);

    const newEnValues = data.make_en.filter((v, i) => i !== removedValueIndex);
    const newArValues = data.make_ar.filter((v, i) => i !== removedValueIndex);
    setData({
      make_en: newEnValues,
      make_ar: newArValues,
    });
  };

  const handleSubmitForm = async () => {
    setSubmitting(true);

    try {
      const response = await axios.post(
        process.env.NEXT_PUBLIC_BASE_URL +
          `/categories/${params.categoryId}/makes/${params.makeId}/models-v2`,
        data
      );

      alert(
        locale === "en"
          ? "Models are added successfully!"
          : "تم إضافة الموديلات بنجاح!"
      );

      window.location.reload();
    } catch (error) {
      console.log(error);
    }

    setSubmitting(false);
  };

  return (
    <Modal onClose={onClose}>
      <h2 className={classes.title}>
        {locale === "en" ? "Add New Models" : "أضف موديلات جديدة"}
      </h2>

      <Form onSubmit={handleSubmitForm}>
        <FieldValuesList
          values={data.make_en.map((m, i) => ({
            id: i,
            value_en: m,
            value_ar: data.make_ar[i],
          }))}
          withTranslation
          hasAddValueForm
          onAddValue={handleAddValue}
          onRemoveValue={handleRemoveValue}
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

export default AddModelForm;
