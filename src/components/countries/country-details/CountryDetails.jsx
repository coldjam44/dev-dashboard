"use client";

import { useState } from "react";
import classes from "./CountryDetails.module.css";
import { useLocale, useTranslations } from "next-intl";
import axios from "axios";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import Table from "../../general/table/Table";
import AddCityForm from "./AddCityForm";
import LoadingSpinner from "../../general/LoadingSpinner";

function CountryDetails({ cities }) {
  const locale = useLocale();
  const t = useTranslations("CountryDetails.tableHeads");
  const tH = useTranslations("AddButtons");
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
        ? "Are you sure you want to delete this city?"
        : "هل أنت متأكد من حذف هذه المدينة؟"
    );
    if (!isConfirmed) return;

    setDeletingItem(true);

    try {
      const response = await axios.delete(
        process.env.NEXT_PUBLIC_BASE_URL + "/cities/" + id
      );

      alert(
        locale === "en"
          ? "City is deleted successfully!"
          : "تم حذف المدينة بنجاح!"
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
        className={classes.addCityBtn}
        onClick={() => {
          handleToggleForm();
        }}
      >
        <Image src="/icons/add.svg" alt={tH("city")} width="27" height="27" />
        {tH("city")}
      </button>

      <Table
        headTitles={[t("1")]}
        data={cities.map((city) => {
          return {
            id: city.id,
            obj: city,
            rowArray: [<span>{city["name_" + locale]}</span>],
          };
        })}
        onEditItemClick={handleToggleForm}
        editButton={locale === "en" ? "Edit" : "تعديل"}
        onDeleteItemClick={handleDeleteItem}
        deleteButton={locale === "en" ? "Delete" : "حذف"}
      />

      {isFormOpen ? (
        <AddCityForm onClose={handleCloseForm} editedItem={editedItem} />
      ) : (
        ""
      )}
    </section>
  );
}

export default CountryDetails;
