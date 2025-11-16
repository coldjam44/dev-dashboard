"use client";

import { useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./AddCategoryForm.module.css";
import axios from "axios";
import objectToFormData from "@/utils/objToFormData";
import imgUrlToImgFile from "@/utils/imgUrlToImgFile";

import Modal from "../general/Modal";
import Form from "../general/form/Form";
import Field from "../general/form/Field";
import FileInput from "../general/form/FileInput";
import SubmitButton from "../general/form/SubmitButton";
import LoadingSpinner from "../general/LoadingSpinner";

function AddCategoryForm({ onClose, editedItem }) {
  const locale = useLocale();
  const [submitting, setSubmitting] = useState(false);
  const [image, setImage] = useState({ link: "/icons/user.png", value: "" });
  const [data, setData] = useState({
    name_en: "",
    name_ar: "",
    image: null,
  });

  useEffect(() => {
    if (editedItem) {
      setData({
        name_en: editedItem.name_en,
        name_ar: editedItem.name_ar,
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
        locale === "en" ? "Category image is required!" : "يجب رفع صورة الفئة!"
      );
      return;
    }

    setSubmitting(true);

    const reqBody = objectToFormData(data);

    try {
      if (editedItem) {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/categories/" + editedItem.id,
          reqBody
        );

        alert(
          locale === "en"
            ? "Category is updated successfully!"
            : "تم تحديث الفئة بنجاح!"
        );
      } else {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/categories",
          reqBody
        );

        alert(
          locale === "en"
            ? "Category is added successfully!"
            : "تم إضافة الفئة بنجاح!"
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
            ? "ُEdit Category"
            : "تعديل الفئة"
          : locale === "en"
          ? "Add New Category"
          : "أضف فئة جديدة"}
      </h2>

      <Form onSubmit={handleSubmitForm}>
        <Field
          id="name_en"
          type="text"
          label={
            locale === "en" ? "Category Name (English)" : "اسم الفئة (إنجليزي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.name_en}
        />
        <Field
          id="name_ar"
          type="text"
          label={
            locale === "en" ? "Category Name (Arabic)" : "اسم الفئة (عربي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.name_ar}
        />
        <FileInput
          label={locale === "en" ? "Category Image:" : "صورة الفئة:"}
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

export default AddCategoryForm;
