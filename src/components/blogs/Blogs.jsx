"use client";

import { useEffect, useState, useContext } from "react";
import classes from "./Blogs.module.css";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import axios from "axios";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import Search from "../general/Search";
import Table from "../general/table/Table";
import LoadingSpinner from "../general/LoadingSpinner";
import AddBlogForm from "./AddBlogForm";
// import TextEditor from "../general/TextEditor/TextEditor";

import AuthContext from "@/store/auth";


function Blogs({ blogs }) {
  const locale = useLocale();
  const t = useTranslations("Blogs.tableHeads");
  const tH = useTranslations("AddButtons");
  const { authData } = useContext(AuthContext);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editedItem, setEditedItem] = useState("");
  const [deletingItem, setDeletingItem] = useState(false);
  const [expanded, setExpanded] = useState({});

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
        ? "Are you sure you want to delete this blog?"
        : "هل أنت متأكد من حذف هذه المدونة؟"
    );
    if (!isConfirmed) return;

    setDeletingItem(true);

    try {
      await axios.delete(
        process.env.NEXT_PUBLIC_BASE_URL + "/blogs/" + id
      );

      alert(
        locale === "en"
          ? "Blog is deleted successfully!"
          : "تم حذف المدونة بنجاح!"
      );

      window.location.reload();
    } catch (error) {
      console.log(error);
    }

    setDeletingItem(false);
  };

  const DESCRIPTION_LIMIT = 200;

  const handleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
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
        <Image src="/icons/add.svg" alt={tH("blog")} width="27" height="27" />
        {tH("blog")}
      </button>

      <Table
        headTitles={[t("1"), t("2"), t("3")]}
        data={blogs
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .map((blog) => {
            const desc = blog["description_" + locale] || "";
            const isLong = desc.length > DESCRIPTION_LIMIT;
            const isExpanded = expanded[blog.id];
            return {
              id: blog.id,
              obj: blog,
              rowArray: [
                <div key={blog.id + "-img-title"}>
                  <div className={classes.clubImageContainer}>
                    <Image
                      className={classes.clubImage}
                      src={blog.image}
                      alt={blog["title_" + locale]}
                      fill
                    />
                  </div>
                  <span className={classes.blogTitle}>
                    {blog["title_" + locale]}
                  </span>
                </div>,
                <span key={blog.id + "-desc"}>
                  {isLong && !isExpanded
                    ? desc.slice(0, DESCRIPTION_LIMIT) + "..."
                    : desc}
                  {isLong && (
                    <button
                      style={{
                        background: "none",
                        border: "none",
                        color: "#0070f3",
                        cursor: "pointer",
                        padding: 0,
                        marginLeft: 4,
                        fontSize: "inherit",
                      }}
                      onClick={() => handleExpand(blog.id)}
                    >
                      {isExpanded
                        ? locale === "en"
                          ? "See Less"
                          : "عرض أقل"
                        : locale === "en"
                        ? "See More"
                        : "عرض المزيد"}
                    </button>
                  )}
                </span>,
                <span key={blog.id + "-date"}>
                  {new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ar-eg", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  }).format(new Date(blog.created_at))}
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
        <AddBlogForm onClose={handleCloseForm} editedItem={editedItem} />
      ) : (
        ""
      )}

      {/* <TextEditor /> */}
    </section>
  );
}

export default Blogs;
