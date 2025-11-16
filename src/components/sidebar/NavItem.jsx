"use client";

import { useState, useEffect } from "react";
import classes from "./NavItem.module.css";
import { usePathname } from "@/i18n/navigation";

import { Link } from "@/i18n/navigation";

function NavItem({ children, icon, link, onClick }) {
  const pathname = usePathname();

  useEffect(() => {}, [pathname]);

  return (
    <Link
      className={`${classes.main} ${
        link !== "/" && pathname.includes(link) ? classes.active : ""
      }`}
      href={link}
      onClick={onClick}
    >
      {icon}
      {children}
    </Link>
  );
}

export default NavItem;
