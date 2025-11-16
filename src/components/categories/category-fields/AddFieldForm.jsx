"use client";

import { useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./AddFieldForm.module.css";
import { useParams } from "next/navigation";
import axios from "axios";
import objectToFormData from "@/utils/objToFormData";
import imgUrlToImgFile from "@/utils/imgUrlToImgFile";

import Modal from "../../general/Modal";
import Form from "../../general/form/Form";
import Field from "../../general/form/Field";
import FileInput from "../../general/form/FileInput";
import SubmitButton from "../../general/form/SubmitButton";
import LoadingSpinner from "../../general/LoadingSpinner";
import FieldValuesList from "./FieldValuesList";

function AddFieldForm({ onClose, editedItem }) {
  const locale = useLocale();
  const params = useParams();
  const [submitting, setSubmitting] = useState(false);
  const [fieldId, setFieldId] = useState("");
  const [data, setData] = useState({
    field_en: "",
    field_ar: "",
  });
  const [fieldValues, setFieldValues] = useState([]);

  useEffect(() => {
    if (editedItem) {
      setFieldId(editedItem.id);
      setData({
        field_en: editedItem.field_en,
        field_ar: editedItem.field_ar,
      });
      setFieldValues(
        editedItem.values.map((v) => ({
          id: v.id,
          value_ar: v.value_ar,
          value_en: v.value_en,
        }))
      );
    }
  }, [editedItem]);

  const handleInputChange = (e) => {
    setData((prev) => ({ ...prev, [e.target.id]: e.target.value }));
  };

  const handleAddValue = async (valueEn, valueAr) => {
    try {
      const response = await axios.post(
        process.env.NEXT_PUBLIC_BASE_URL +
          `/categories/${params.categoryId}/addNewMake`,
        {
          field_id: fieldId,
          name_ar: valueAr,
          name_en: valueEn,
        }
      );
      const { id, name_en, name_ar } = response.data.data;
      setFieldValues((prev) => [
        ...prev,
        { id, value_en: name_en, value_ar: name_ar },
      ]);
    } catch (error) {
      console.error("Error adding value:", error);
    }
  };

  const handleRemoveValue = async (valueId) => {
    try {
      const response = await axios.delete(
        process.env.NEXT_PUBLIC_BASE_URL +
          `/deleteMakeById/catid/${params.categoryId}/fldid/${fieldId}/valid/${valueId}`
      );

      // Deleting the value from the state
      const newValuesAfterRemoving = fieldValues.filter(
        (v) => v.id !== valueId
      );
      setFieldValues(newValuesAfterRemoving);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSubmitForm = async () => {
    setSubmitting(true);

    try {
      if (editedItem) {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL +
            `/update-category-field/${fieldId}`,
          data
        );

        alert(
          locale === "en"
            ? "Field is updated successfully!"
            : "تم تحديث الحقل بنجاح!"
        );
      } else {
        data.category_id = params.categoryId;

        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/add-field",
          data
        );

        alert(
          locale === "en"
            ? "Field is added successfully!"
            : "تم إضافة الحقل بنجاح!"
        );
      }

      window.location.reload();
    } catch (error) {
      console.log(error);
    }

    setSubmitting(false);
  };

  return (
    <Modal
      onClose={() => {
        window.location.reload();
      }}
    >
      <h2 className={classes.title}>
        {editedItem
          ? locale === "en"
            ? "Edit Field"
            : "تعديل الحقل"
          : locale === "en"
          ? "Add New Field"
          : "أضف حقل جديد"}
      </h2>

      <Form onSubmit={handleSubmitForm}>
        <Field
          id="field_en"
          type="text"
          label={
            locale === "en" ? "Field Name (English)" : "اسم الحقل (إنجليزي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.field_en}
        />
        <Field
          id="field_ar"
          type="text"
          label={locale === "en" ? "Field Name (Arabic)" : "اسم الحقل (عربي)"}
          placeholder={""}
          onChange={handleInputChange}
          value={data.field_ar}
        />
        <hr className={classes.horiLine} />
        <FieldValuesList
          values={fieldValues}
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

export default AddFieldForm;
