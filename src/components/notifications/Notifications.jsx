"use client";

import { useContext, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./Notifications.module.css";

import NotCard from "./NotCard";
import LoadingSpinner from "../general/LoadingSpinner";

import NotificationsContext from "@/store/notifications";
import AuthContext from "@/store/auth";

function Notifications() {
  const locale = useLocale();
  const { authData } = useContext(AuthContext);
  const { notifications, getNotifications, setHasUnread } =
    useContext(NotificationsContext);

  useEffect(() => {
    if (authData.token) setHasUnread(false);

    return () => {
      // Refetch notifications after making read
      if (authData.token) getNotifications();
    };
  }, [authData.token]);

  return (
    <section className={`page-section ${classes.main}`}>
      <h1 className={classes.title}>
        {locale === "en" ? "Notifications" : "الإشعارات"}
      </h1>
      <div className={classes.grid}>
        {notifications
          .filter(
            (n) =>
              (n.ad_id !== null && n.ad_id !== undefined) ||
              n.type === "new_user_registered"
          )
          .map((notification, i) => {
            return (
              <NotCard
                key={notification.id}
                notificationId={notification.id}
                directionId={
                  notification.type === "new_user_registered"
                    ? notification.from_user_id
                    : notification.ad_id
                }
                type={notification.type}
                image={notification.image}
                message={notification["message_" + locale]}
                agoTime={notification.created_at}
                isNew={!notification.is_read}
              />
            );
          })}
      </div>
    </section>
  );
}

export default Notifications;
