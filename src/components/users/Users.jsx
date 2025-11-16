"use client";

import { useEffect, useState, useContext } from "react";
import classes from "./Users.module.css";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import axios from "axios";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import Search from "../general/Search";
import Table from "../general/table/Table";
import LoadingSpinner from "../general/LoadingSpinner";
import EmailPopup from "../general/EmailPopup";

import AuthContext from "@/store/auth";

function Users() {
  const locale = useLocale();
  const t = useTranslations("Users.tableHeads");
  const { authData } = useContext(AuthContext);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [users, setUsers] = useState([]);
  const searchParams = useSearchParams();
  const [usersSearchResults, setUsersSearchResults] = useState([]);
  const [blocking, setBlocking] = useState(false);
  const [emailPopupOpen, setEmailPopupOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    (async () => {
      if (!authData.token) return;

      const response = await axios.get(
        process.env.NEXT_PUBLIC_BASE_URL + "/listUsers",
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );

      setUsers(response.data.users);
      setLoadingUsers(false);
    })();
  }, [authData.token]);

  useEffect(() => {
    const sQuery = searchParams.get("search");

    if (sQuery === null) {
      setUsersSearchResults([]);
      return;
    }

    const searchResults = users.filter(
      (u) =>
        (u.first_name + " " + u.last_name).includes(sQuery) ||
        u.email.includes(sQuery) ||
        u.phone_number.includes(sQuery)
    );

    setUsersSearchResults(searchResults);
  }, [searchParams]);

  const handleToggleBlockingUser = async (id) => {
    setBlocking(true);

    try {
      const response = await axios.post(
        process.env.NEXT_PUBLIC_BASE_URL + "/blockUser",
        {
          id,
        },
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );
      const resData = response.data.user;

      if (resData.is_blocked) {
        alert(
          locale === "en"
            ? "User is blocked successfully"
            : "تم حظر هذا المستخدم"
        );
      } else {
        alert(
          locale === "en"
            ? "User is unblocked successfully"
            : "تم إلغاء حظر هذا المستخدم"
        );
      }

      window.location.reload();
    } catch (error) {
      console.log(error);
      setBlocking(false);
    }
  };

  const handleOpenEmailPopup = (user) => {
    setSelectedUser(user);
    setEmailPopupOpen(true);
  };

  const handleCloseEmailPopup = () => {
    setEmailPopupOpen(false);
    setSelectedUser(null);
  };

  if (loadingUsers || blocking) return <LoadingSpinner isFullscreen />;

  return (
    <section className="page-section">
      <Search
        placeholder={
          locale === "en" ? "Search Users..." : "ابحث في المستخدمين..."
        }
      />

      <Table
        headTitles={[
          t("1"),
          t("2"),
          t("3"),
          t("4"),
          t("5"),
          locale === "en" ? "Actions" : "الإجراءات",
        ]}
        data={
          !usersSearchResults.length
            ? users
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .map((user) => {
                  return {
                    id: user.id,
                    obj: user,
                    rowArray: [
                      <div>
                        <div className={classes.clubImageContainer}>
                          <Image
                            className={classes.clubImage}
                            src={
                              user.profile_image !== null
                                ? user.profile_image
                                : "/icons/user.png"
                            }
                            alt={user.first_name + " " + user.last_name}
                            fill
                          />
                        </div>
                        <Link
                          href={`/dashboard/users/${user.id}`}
                          className={classes.link}
                        >
                          {user.first_name + " " + user.last_name}
                        </Link>
                      </div>,
                      <Link
                        href={`mailto:${user.email}`}
                        className={classes.link}
                      >
                        {user.email}
                      </Link>,
                      <Link
                        href={`tel:${user.phone_number}`}
                        className={classes.link}
                      >
                        {user.phone_number}
                      </Link>,
                      user.created_at.split("T")[0].split("-").join("/"),
                      user.ads_count,
                      <div style={{ display: "flex", gap: "10px" }}>
                        <button
                          className={classes.emailBtn}
                          type="button"
                          onClick={() => handleOpenEmailPopup(user)}
                          title={
                            locale === "en"
                              ? "Send Email"
                              : "إرسال بريد إلكتروني"
                          }
                        >
                          <Image
                            src="/icons/email.svg"
                            alt="email"
                            width="16"
                            height="16"
                          />
                        </button>
                        <button
                          className={classes.blockBtn}
                          type="button"
                          onClick={handleToggleBlockingUser.bind(this, user.id)}
                        >
                          <Image
                            src="/icons/block.svg"
                            alt="block"
                            width="16"
                            height="16"
                          />
                          {user.is_blocked
                            ? locale === "en"
                              ? "Unblock"
                              : "إلغاء حظر"
                            : locale === "en"
                            ? "Block"
                            : "حظر"}
                        </button>
                      </div>,
                    ],
                  };
                })
            : usersSearchResults.map((user) => {
                return {
                  id: user.id,
                  obj: user,
                  rowArray: [
                    <div>
                      <div className={classes.clubImageContainer}>
                        <Image
                          className={classes.clubImage}
                          src={
                            user.profile_image !== null
                              ? user.profile_image
                              : "/icons/user.png"
                          }
                          alt={user.first_name + " " + user.last_name}
                          fill
                        />
                      </div>
                      <Link
                        href={`/dashboard/users/${user.id}`}
                        className={classes.link}
                      >
                        {user.first_name + " " + user.last_name}
                      </Link>
                    </div>,
                    <Link
                      href={`mailto:${user.email}`}
                      className={classes.link}
                    >
                      {user.email}
                    </Link>,
                    <Link
                      href={`tel:${user.phone_number}`}
                      className={classes.link}
                    >
                      {user.phone_number}
                    </Link>,
                    user.created_at.split("T")[0].split("-").join("/"),
                    user.ads_count,
                    <div style={{ display: "flex", gap: "10px" }}>
                      <button
                        className={classes.emailBtn}
                        type="button"
                        onClick={() => handleOpenEmailPopup(user)}
                        title={locale === "en" ? "Send Email" : "إرسال بريد إلكتروني"}
                      >
                        <Image
                          src="/icons/email.svg"
                          alt="email"
                          width="16"
                          height="16"
                        />
                      </button>
                      <button
                        className={classes.blockBtn}
                        type="button"
                        onClick={handleToggleBlockingUser.bind(this, user.id)}
                      >
                        <Image
                          src="/icons/block.svg"
                          alt="block"
                          width="16"
                          height="16"
                        />
                        {user.is_blocked
                          ? locale === "en"
                            ? "Unblock"
                            : "إلغاء حظر"
                          : locale === "en"
                          ? "Block"
                          : "حظر"}
                      </button>
                    </div>,
                  ],
                };
              })
        }
        // onDeleteItemClick={handleToggleBlockingUser}
        // deleteButton={

        // }
      />

      <EmailPopup
        isOpen={emailPopupOpen}
        onClose={handleCloseEmailPopup}
        recipientEmail={selectedUser?.email}
        recipientName={selectedUser ? `${selectedUser.first_name} ${selectedUser.last_name}` : ""}
      />
    </section>
  );
}

export default Users;
