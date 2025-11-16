"use client";

import { useContext } from "react";
import classes from "./Header.module.css";

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import SwitchLang from "./SwitchLang";
import ProfileButton from "./ProfileButton";
import NotificationsButton from "./NotificationsButton";

import AuthContext from "@/store/auth";

function Header() {
  const { authing, authData } = useContext(AuthContext);

  if (authing) return null;

  return (
    <header className={classes.main}>
      <SwitchLang />
      <NotificationsButton />
      <ProfileButton authData={authData} />
    </header>
  );
}

export default Header;
