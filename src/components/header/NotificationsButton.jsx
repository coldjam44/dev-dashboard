"use client";

import { useContext } from "react";
import classes from "./NotificationsButton.module.css";

import { Link } from "@/i18n/navigation";
import Image from "next/image";

import NotificationsContext from "@/store/notifications";

function NotificationsButton() {
  const { hasUnread } = useContext(NotificationsContext);

  return (
    <Link
      href="/dashboard/notifications"
      className={`${classes.notiIconLink} ${hasUnread ? classes.unread : ""}`}
    >
      <Image
        src="/icons/notification.svg"
        alt="notifications"
        width="28"
        height="28"
      />
    </Link>
  );
}

export default NotificationsButton;
