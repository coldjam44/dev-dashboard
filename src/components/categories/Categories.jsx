"use client";

import { useState, useContext } from "react";
import classes from "./Categories.module.css";
import { useLocale, useTranslations } from "next-intl";
import axios from "axios";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import Table from "../general/table/Table";
import ToggleBox from "../general/table/ToggleBox";
import AddCategoryForm from "./AddCategoryForm";
import LoadingSpinner from "../general/LoadingSpinner";

import AuthContext from "@/store/auth";

function Categories({ categories }) {
  const locale = useLocale();
  const t = useTranslations("Categories.tableHeads");
  const tH = useTranslations("AddButtons");
  const { authData } = useContext(AuthContext);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editedItem, setEditedItem] = useState("");
  const [deletingItem, setDeletingItem] = useState(false);
  const [togglingKilometers, setTogglingKilometers] = useState(false);

  const handleToggleForm = (editItem = "") => {
    setIsFormOpen((prev) => !prev);
    setEditedItem(editItem);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditedItem("");
  };

  const handleToggleKilometesField = async (categoryId) => {
    try {
      await axios.post(
        process.env.NEXT_PUBLIC_BASE_URL +
          `/categories/${categoryId}/toggle-kilometers`,
        {},
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );
    } catch (error) {
      console.log(error);
    }
  };

  const handleDeleteItem = async (id) => {
    const isConfirmed = confirm(
      locale === "en"
        ? "Are you sure you want to delete this category?"
        : "هل أنت متأكد من حذف هذه الفئة؟"
    );
    if (!isConfirmed) return;

    setDeletingItem(true);

    try {
      const response = await axios.delete(
        process.env.NEXT_PUBLIC_BASE_URL + "/categories/" + id
      );

      alert(
        locale === "en"
          ? "Category is deleted successfully!"
          : "تم حذف الفئة بنجاح!"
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
        <Image
          src="/icons/add.svg"
          alt={tH("category")}
          width="27"
          height="27"
        />
        {tH("category")}
      </button>

      <Table
        headTitles={[t("1"), t("2"), t("3"), t("4")]}
        data={categories.map((category) => {
          return {
            id: category.id,
            obj: category,
            rowArray: [
              <Link
                href={"/dashboard/categories/" + category.id}
                className={classes.link}
              >
                {category["name_" + locale]}
              </Link>,
              <Image
                className={classes.catImage}
                src={category.image}
                alt={category["name_" + locale]}
                width="10"
                height="10"
                unoptimized
              />,
              <ToggleBox
                isChecked={category.has_kilometers}
                onToggle={handleToggleKilometesField.bind(this, category.id)}
              />,
              <span className={classes.visitorsNumber}>
                {category.statistics.live_visitors}
              </span>,
            ],
          };
        })}
        onEditItemClick={handleToggleForm}
        editButton={locale === "en" ? "Edit" : "تعديل"}
        onDeleteItemClick={handleDeleteItem}
        deleteButton={locale === "en" ? "Delete" : "حذف"}
      />

      {isFormOpen ? (
        <AddCategoryForm onClose={handleCloseForm} editedItem={editedItem} />
      ) : (
        ""
      )}
    </section>
  );
}

export default Categories;
