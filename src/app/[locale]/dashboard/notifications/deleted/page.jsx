"use client";
import { useContext } from "react";
import { useLocale } from "next-intl";
import classes from "@/components/notifications/Notifications.module.css";
import NotificationsContext from "@/store/notifications";
import NotCard from "@/components/notifications/NotCard";

export default function DeletedNotificationsPage() {
  const { notifications } = useContext(NotificationsContext);
  const locale = useLocale();

  // Filter for deleted notifications (ad_id === null)
  const deletedNotifications = notifications.filter(
    (n) => n.ad_id === null && n.type !== "new_user_registered"
  );

  return (
    <section className={`page-section ${classes.main}`}>
      <h1 className={classes.title}>
        {locale === "en" ? "Deleted Notifications" : "الإشعارات المحذوفة"}
      </h1>
      <div className={classes.grid}>
        {deletedNotifications.length === 0 ? (
          <p>
            {locale === "en"
              ? "No deleted notifications."
              : "لا توجد إشعارات محذوفة."}
          </p>
        ) : (
          deletedNotifications.map((n) => (
            <NotCard
              key={n.id}
              {...n}
              message={
                n["message_en"] ||
                n["message_ar"] ||
                (locale === "en"
                  ? "This ad was deleted"
                  : "هذا الإعلان تم حذفه")
              }
              isDeleted={true}
            />
          ))
        )}
      </div>
    </section>
  );
}
