"use client";

import { useContext, useState } from "react";
import classes from "./Sidebar.module.css";
import { redirect } from "next/navigation";
import { useTranslations } from "next-intl";

import Image from "next/image";
import NavItem from "./NavItem";

// * --- Icons ---
import NavHome from "../general/icons/NavHome";
import NavAds from "../general/icons/NavAds";
import NavUsers from "../general/icons/NavUsers";
import NavCategories from "../general/icons/NavCategories";
import NavCountries from "../general/icons/NavCountries";
import NavBlogs from "../general/icons/NavBlogs";
import NavSupport from "../general/icons/NavSupport";
import NavSettings from "../general/icons/NavSettings";
import NavLogout from "../general/icons/NavLogout";
import NavDeleted from "../general/icons/NavSupport";

import AuthContext from "@/store/auth";

function Sidebar() {
  const t = useTranslations("Sidebar");
  const { authing, authData, logout } = useContext(AuthContext);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleCloseSidebar = () => {
    setIsSidebarOpen(false);
  };

  if (!authing && !authData.token) redirect("/auth/login");

  return (
    <aside className={`${classes.main} ${isSidebarOpen ? classes.active : ""}`}>
      {/* * Responsive Sidebar Opener * */}
      <div
        className={classes.hamburger}
        onClick={() => setIsSidebarOpen((prev) => !prev)}
      >
        <Image
          src="/icons/chat-hamburger.png"
          alt="hamburger icon"
          width="40"
          height="40"
        />
      </div>

      {/* * ************************* * */}

      <Image
        className={classes.logo}
        src="/icons/logo-colored.svg"
        alt="logo"
        width="185"
        height="73"
      />

      <nav className={classes.navigation}>
        <NavItem
          icon={<NavHome />}
          link="/dashboard/home"
          onClick={handleCloseSidebar}
        >
          {t("1")}
        </NavItem>
        <NavItem
          icon={<NavAds />}
          link="/dashboard/ads"
          onClick={handleCloseSidebar}
        >
          {t("2")}
        </NavItem>
        <NavItem
          icon={<NavUsers />}
          link="/dashboard/users"
          onClick={handleCloseSidebar}
        >
          {t("3")}
        </NavItem>
        <NavItem
          icon={<NavCategories />}
          link="/dashboard/categories"
          onClick={handleCloseSidebar}
        >
          {t("4")}
        </NavItem>
        <NavItem
          icon={<NavCountries />}
          link="/dashboard/countries"
          onClick={handleCloseSidebar}
        >
          {t("5")}
        </NavItem>
        <NavItem
          icon={<NavBlogs />}
          link="/dashboard/blogs"
          onClick={handleCloseSidebar}
        >
          {t("8")}
        </NavItem>
        <NavItem
          icon={<NavAds />}
          link="/dashboard/auction"
          onClick={handleCloseSidebar}
        >
          {t("9")}
        </NavItem>
        <NavItem
          icon={<NavDeleted />}
          link="/dashboard/notifications/deleted"
          onClick={handleCloseSidebar}
        >
          {t("deleted")}
        </NavItem>
        {/* <NavItem icon={<NavSupport />} link="/">
          Support
        </NavItem> */}

        <hr className={classes.horiLine} />
        <div className={classes.layoutFix} />

        <NavItem
          icon={<NavSettings />}
          link="/dashboard/settings"
          onClick={handleCloseSidebar}
        >
          {t("6")}
        </NavItem>
        <NavItem
          icon={<NavLogout />}
          link="/auth/logout"
          onClick={handleCloseSidebar}
        >
          {t("7")}
        </NavItem>

        <hr className={classes.horiLine} />
      </nav>
    </aside>
  );
}

export default Sidebar;
