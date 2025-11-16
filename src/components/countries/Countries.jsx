"use client";

import { useState } from "react";
import classes from "./Countries.module.css";
import { useLocale, useTranslations } from "next-intl";
import axios from "axios";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import Table from "../general/table/Table";
import AddCountryForm from "./AddCountryForm";
import LoadingSpinner from "../general/LoadingSpinner";

function Countries({ countries }) {
  const locale = useLocale();
  const t = useTranslations("Countries.tableHeads");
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
        ? "Are you sure you want to delete this country?"
        : "هل أنت متأكد من حذف هذه الدولة؟"
    );
    if (!isConfirmed) return;

    setDeletingItem(true);

    try {
      const response = await axios.delete(
        process.env.NEXT_PUBLIC_BASE_URL + "/countries/" + id
      );

      alert(
        locale === "en"
          ? "Country is deleted successfully!"
          : "تم حذف الدولة بنجاح!"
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
        className={classes.addCountryBtn}
        onClick={() => {
          handleToggleForm();
        }}
      >
        <Image
          src="/icons/add.svg"
          alt={tH("country")}
          width="27"
          height="27"
        />
        {tH("country")}
      </button>

      <Table
        headTitles={[t("1"), t("2"), t("3")]}
        data={countries.map((country) => {
          return {
            id: country.id,
            obj: country,
            rowArray: [
              <div>
                <div className={classes.clubImageContainer}>
                  <Image
                    className={classes.clubImage}
                    src={country.image}
                    alt={country["name_" + locale]}
                    fill
                  />
                </div>
                <Link
                  href={`/dashboard/countries/${country.id}`}
                  className={classes.link}
                >
                  {country["name_" + locale]}
                </Link>
              </div>,
              country["currency_" + locale],
              <span className={classes.visitorsNumber}>
                {country.visitor_statistics.live_visitors}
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
        <AddCountryForm onClose={handleCloseForm} editedItem={editedItem} />
      ) : (
        ""
      )}
    </section>
  );
}

export default Countries;
