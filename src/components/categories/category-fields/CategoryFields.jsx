"use client";

import { useState } from "react";
import classes from "./CategoryFields.module.css";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import axios from "axios";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import Table from "../../general/table/Table";
import FieldValuesList from "./FieldValuesList";
import LoadingSpinner from "../../general/LoadingSpinner";
import AddFieldForm from "./AddFieldForm";

function CategoryFields({ fields }) {
  const locale = useLocale();
  const t = useTranslations("CategoryFields.tableHeads");
  const tH = useTranslations("AddButtons");
  const params = useParams();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editedItem, setEditedItem] = useState("");
  const [deletingItem, setDeletingItem] = useState(false);

  const handleToggleForm = (editItem = "") => {
    setIsFormOpen((prev) => !prev);
    setEditedItem(editItem);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditedItem("");
  };

  const handleDeleteItem = async (id) => {
    const isConfirmed = confirm(
      locale === "en"
        ? "Are you sure you want to delete this field?"
        : "هل أنت متأكد من حذف هذا الحقل؟"
    );
    if (!isConfirmed) return;

    setDeletingItem(true);

    try {
      const response = await axios.delete(
        process.env.NEXT_PUBLIC_BASE_URL +
          `/categories/${params.categoryId}/fields/` +
          id
      );

      alert(
        locale === "en"
          ? "Field is deleted successfully!"
          : "تم حذف الحقل بنجاح!"
      );

      window.location.reload();
    } catch (error) {
      console.log(error);
    }

    setDeletingItem(false);
  };

  if (deletingItem) return <LoadingSpinner isFullscreen />;

  return (
    <section className="page-section">
      <button
        type="button"
        className={classes.addCategoryBtn}
        onClick={() => {
          handleToggleForm();
        }}
      >
        <Image src="/icons/add.svg" alt={tH("field")} width="27" height="27" />
        {tH("field")}
      </button>
      <Table
        headTitles={[t("1"), t("2")]}
        data={fields.map((field) => ({
          id: field.id,
          obj: field,
          rowArray: [
            <span>{field["field_" + locale]}</span>,
            <FieldValuesList
              values={field.values}
              hasModels={field.field_en.toLowerCase() === "make"}
            />,
          ],
        }))}
        onEditItemClick={handleToggleForm}
        editButton={locale === "en" ? "Edit" : "تعديل"}
        onDeleteItemClick={handleDeleteItem}
        deleteButton={locale === "en" ? "Delete" : "حذف"}
      />

      {isFormOpen ? (
        <AddFieldForm onClose={handleCloseForm} editedItem={editedItem} />
      ) : (
        ""
      )}
    </section>
  );
}

export default CategoryFields;
