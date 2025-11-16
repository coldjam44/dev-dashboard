"use client";

import { useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./AddBlogForm.module.css";
import axios from "axios";
import objectToFormData from "@/utils/objToFormData";
import imgUrlToImgFile from "@/utils/imgUrlToImgFile";

import Modal from "../general/Modal";
import Form from "../general/form/Form";
import Field from "../general/form/Field";
import FileInput from "../general/form/FileInput";
import SubmitButton from "../general/form/SubmitButton";
import LoadingSpinner from "../general/LoadingSpinner";

function AddBlogForm({ onClose, editedItem }) {
  const locale = useLocale();
  const [submitting, setSubmitting] = useState(false);
  const [image, setImage] = useState({ link: "/icons/user.png", value: "" });
  const [data, setData] = useState({
    title_en: "",
    title_ar: "",
    description_en: "",
    description_ar: "",
    image: null,
  });

  useEffect(() => {
    if (editedItem) {
      setData({
        title_en: editedItem.title_en,
        title_ar: editedItem.title_ar,
        description_en: editedItem.description_en,
        description_ar: editedItem.description_ar,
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
        locale === "en" ? "Blog image is required!" : "يجب رفع صورة المدونة!"
      );
      return;
    }

    setSubmitting(true);

    const reqBody = objectToFormData(data);

    try {
      if (editedItem) {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/blogs/" + editedItem.id,
          reqBody
        );

        alert(
          locale === "en"
            ? "Blog is updated successfully!"
            : "تم تحديث المدونة بنجاح!"
        );
      } else {
        const response = await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/blogs",
          reqBody
        );

        alert(
          locale === "en"
            ? "Blog is added successfully!"
            : "تم إضافة المدونة بنجاح!"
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
            ? "ُEdit Blog"
            : "تعديل المدونة"
          : locale === "en"
          ? "Add New Blog"
          : "أضف مدونة جديدة"}
      </h2>

      <Form onSubmit={handleSubmitForm}>
        <Field
          id="title_en"
          type="text"
          label={
            locale === "en" ? "Blog Title (English)" : "عنوان المدونة (إنجليزي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.title_en}
        />
        <Field
          id="title_ar"
          type="text"
          label={
            locale === "en" ? "Blog Title (Arabic)" : "عنوان المدونة (عربي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.title_ar}
        />
        <Field
          id="description_en"
          type="textarea"
          label={
            locale === "en"
              ? "Blog Description (English)"
              : "وصف المدونة (إنجليزي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.description_en}
        />
        <Field
          id="description_ar"
          type="textarea"
          label={
            locale === "en" ? "Blog Description (Arabic)" : "وصف المدونة (عربي)"
          }
          placeholder={""}
          onChange={handleInputChange}
          value={data.description_ar}
        />
        <FileInput
          label={locale === "en" ? "Blog Image:" : "صورة المدونة:"}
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

export default AddBlogForm;
