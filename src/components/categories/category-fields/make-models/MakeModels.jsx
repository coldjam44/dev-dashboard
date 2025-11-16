"use client";

import { useState } from "react";
import classes from "./MakeModels.module.css";
import { useLocale, useTranslations } from "next-intl";
import axios from "axios";

import Image from "next/image";
import Table from "../../../general/table/Table";
import LoadingSpinner from "../../../general/LoadingSpinner";
import AddModelForm from "./AddModelForm";

function MakeModels({ models }) {
  const locale = useLocale();
  const t = useTranslations("MakeModels.tableHeads");
  const tH = useTranslations("AddButtons");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState(false);

  const handleToggleForm = () => {
    setIsFormOpen((prev) => !prev);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
  };

  const handleDeleteItem = async (id) => {
    const isConfirmed = confirm(
      locale === "en"
        ? "Are you sure you want to delete this model?"
        : "هل أنت متأكد من حذف هذا الموديل؟"
    );
    if (!isConfirmed) return;

    setDeletingItem(true);

    try {
      const response = await axios.delete(
        process.env.NEXT_PUBLIC_BASE_URL + `/car-models/` + id
      );

      alert(
        locale === "en"
          ? "Model is deleted successfully!"
          : "تم حذف الموديل بنجاح!"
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
        className={classes.addModelBtn}
        onClick={() => {
          handleToggleForm();
        }}
      >
        <Image src="/icons/add.svg" alt={tH("models")} width="27" height="27" />
        {tH("models")}
      </button>
      <Table
        headTitles={[t("1")]}
        data={models.map((model) => ({
          id: model.id,
          obj: model,
          rowArray: [<span>{model["value_" + locale]}</span>],
        }))}
        onDeleteItemClick={handleDeleteItem}
        deleteButton={locale === "en" ? "Delete" : "حذف"}
      />

      {isFormOpen ? <AddModelForm onClose={handleCloseForm} /> : ""}
    </section>
  );
}

export default MakeModels;
