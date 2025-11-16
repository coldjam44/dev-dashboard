"use client";

import { useContext, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import classes from "./NotCard.module.css";
import axios from "axios";
import { formatDistanceToNow } from "date-fns";
import { ar, enUS } from "date-fns/locale";

import Image from "next/image";
import LoadingSpinner from "../general/LoadingSpinner";

import AuthContext from "@/store/auth";
import NotificationsContext from "@/store/notifications";

function NotCard({
  notificationId,
  type,
  directionId,
  image,
  message,
  agoTime,
  isNew,
  isDeleted,
}) {
  const router = useRouter();
  const locale = useLocale();
  const { authData } = useContext(AuthContext);
  const { makeNotificationsRead } = useContext(NotificationsContext);
  const [updatingAdStatus, setUpdatingAdStatus] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showFeedbackTextarea, setShowFeedbackTextarea] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");

  // const handleGoToNotificationDestination = () => {
  //   makeNotificationsRead([notificationId]);
  //   window.open(
  //     type === "new_user_registered"
  //       ? `https://dashboard.motorssooq.com/${locale}/dashboard/users/${directionId}`
  //       : `https://www.motorssooq.com/${locale}/ad-details/${directionId}`,
  //     "_blank"
  //   );
  // };
  const handleGoToNotificationDestination = () => {
    makeNotificationsRead([notificationId]);

    const url =
      type === "new_user_registered"
        ? `https://dashboard.motorssooq.com/${locale}/dashboard/users/${directionId}`
        : `https://www.motorssooq.com/${locale}/ad-details/${directionId}`;

    const newTab = window.open(url, "_blank");

    if (!newTab) {
      alert(
        locale === "en"
          ? "Popup blocked! Please allow popups for this site."
          : "تم حظر النافذة المنبثقة! يرجى السماح للنوافذ المنبثقة لهذا الموقع."
      );
    }
  };

  const handleRejectClick = (e) => {
    e.stopPropagation();
    setShowRejectModal(true);
  };

  const handleRejectNoFeedback = async () => {
    setShowRejectModal(false);
    setShowFeedbackTextarea(false);
    setFeedbackMessage("");
    // Reject ad without reason
    await handleDoAction({
      stopPropagation: () => {},
      target: { dataset: { actiontype: "rejected" } },
      feedback: null,
    });
  };

  const handleRejectWithFeedback = () => {
    setShowFeedbackTextarea(true);
  };

  const handleSendFeedback = async () => {
    setShowRejectModal(false);
    setShowFeedbackTextarea(false);
    // Reject ad with feedback message
    await handleDoAction({
      stopPropagation: () => {},
      target: { dataset: { actiontype: "rejected" } },
      feedback: feedbackMessage,
    });
    setFeedbackMessage("");
  };

  const handleDoAction = async (e) => {
    e.stopPropagation();
    setUpdatingAdStatus(true);

    if (e.target.dataset.actiontype === "deleted") {
      const confirmation = confirm(
        locale === "en"
          ? "Are you sure you want to delete this ad?!"
          : "هل أنت متأكد من حذف هذا الإعلان؟!"
      );
      if (confirmation) {
        handleDeleteAd();
      } else {
        setUpdatingAdStatus(false);
      }

      return;
    }

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BASE_URL}/ads/${directionId}/status`,
        {
          status: e.target.dataset.actiontype,
          ...(e.feedback !== undefined &&
          e.feedback !== null &&
          e.feedback !== ""
            ? { rejection_reason: e.feedback }
            : {}),
        },
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );

      if (response.status === 200) {
        alert(
          locale === "en"
            ? "Ad status updated successfully!"
            : "تم تحديث حالة الإعلان بنجاح!"
        );
        router.replace(window.location.href);
        setUpdatingAdStatus(false);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleDeleteAd = async () => {
    try {
      const response = await axios.delete(
        `${process.env.NEXT_PUBLIC_BASE_URL}/ads/destory/${directionId}`,
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );

      if (response.status === 200) {
        alert(
          locale === "en" ? "Ad deleted successfully!" : "تم حذف الإعلان بنجاح!"
        );
        router.replace(window.location.href);
      }
    } catch (error) {
      console.log(error);
    }
  };

  // زر إغلاق المودال (X) نفس CarCard.jsx
  const closeButtonStyle = {
    position: "absolute",
    top: 10,
    right: 14,
    background: "transparent",
    border: "none",
    fontSize: 26,
    color: "#888",
    cursor: "pointer",
    fontWeight: 700,
    lineHeight: 1,
    zIndex: 10,
  };

  return (
    <div
      className={`${classes.main} ${isNew ? classes.new : ""} ${
        directionId === null ? classes.disabled : ""
      }`}
      onClick={!isDeleted ? handleGoToNotificationDestination : undefined}
      style={isDeleted ? { cursor: "default" } : { cursor: "pointer" }}
    >
      <div
        className={`${classes.image} ${image !== null ? classes.circle : ""}`}
      >
        {image !== null ? (
          <Image src={image} alt={message || "Notification image"} fill />
        ) : (
          <Image
            src="/icons/notification-fallback-icon.svg"
            alt={message || "Notification icon"}
            width="33"
            height="33"
          />
        )}
      </div>
      <div className={classes.content}>
        <h3 className={classes.message}>{message}</h3>
        <p className={classes.agoTime}>
          {agoTime && !isNaN(new Date(agoTime))
            ? formatDistanceToNow(new Date(agoTime), {
                addSuffix: true,
                locale: locale === "en" ? enUS : ar,
              })
            : locale === "en"
            ? "Unknown time"
            : "وقت غير معروف"}
        </p>
        {isDeleted ? (
          <div className={classes.deletedStatusWrapper}>
            <span className={classes.adDeletedText}>
              {locale === "en" ? "This ad was deleted" : "هذا الإعلان تم حذفه"}
            </span>
          </div>
        ) : type === "new_user_registered" ? null : (
          <div className={classes.action}>
            {directionId !== null && directionId !== undefined ? (
              <>
                <button
                  className={classes.actionBtn}
                  data-actiontype="approved"
                  onClick={handleDoAction}
                >
                  {locale === "en" ? "Approve" : "قبول"}
                </button>
                <button
                  className={classes.actionBtn}
                  data-actiontype="rejected"
                  onClick={handleRejectClick}
                >
                  {locale === "en" ? "Reject" : "رفض"}
                </button>
                <button
                  className={classes.actionBtn}
                  data-actiontype="deleted"
                  onClick={handleDoAction}
                >
                  {locale === "en" ? "Delete" : "حذف"}
                </button>
              </>
            ) : (
              <span className={classes.adDeletedText}>
                {locale === "en"
                  ? "(this ad was deleted)"
                  : "(هذا الإعلان تم حذفه)"}
              </span>
            )}
          </div>
        )}
      </div>
      {/* Simple Modal for Reject Feedback */}
      {showRejectModal && !showFeedbackTextarea && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            background: "rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              padding: 32,
              borderRadius: 16,
              minWidth: 340,
              boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
              fontFamily: "var(--font-plus)",
              maxWidth: 400,
              position: "relative",
            }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowRejectModal(false);
                setShowFeedbackTextarea(false);
                setFeedbackMessage("");
              }}
              style={closeButtonStyle}
              aria-label="Close"
            >
              ×
            </button>
            <h2
              style={{
                fontSize: 22,
                fontWeight: 700,
                marginBottom: 10,
                color: "#0077b6",
                letterSpacing: 0.5,
                fontFamily: "var(--font-plus)",
              }}
            >
              {locale === "en" ? "Reject Ad" : "رفض الإعلان"}
            </h2>
            <p style={{ marginBottom: 22, color: "#555", fontSize: 15 }}>
              {locale === "en"
                ? "Would you like to send a rejection reason to the user?"
                : "هل تريد إرسال سبب الرفض للمستخدم؟"}
            </p>
            <div
              style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRejectWithFeedback();
                }}
                style={{
                  padding: "8px 22px",
                  borderRadius: 8,
                  background: "#0077b6",
                  color: "#fff",
                  fontWeight: 600,
                  border: "none",
                  fontFamily: "var(--font-plus)",
                  fontSize: 15,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(0,119,182,0.08)",
                  transition: "background 0.2s",
                }}
              >
                {locale === "en" ? "Yes" : "نعم"}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRejectNoFeedback();
                }}
                style={{
                  padding: "8px 22px",
                  borderRadius: 8,
                  background: "#f1f3f6",
                  color: "#333",
                  fontWeight: 600,
                  border: "none",
                  fontFamily: "var(--font-plus)",
                  fontSize: 15,
                  cursor: "pointer",
                  transition: "background 0.2s",
                }}
              >
                {locale === "en" ? "No" : "لا"}
              </button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && showFeedbackTextarea && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            background: "rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 32,
              borderRadius: 16,
              minWidth: 500,
              boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
              fontFamily: "var(--font-plus)",
              maxWidth: 600,
              position: "relative",
            }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowRejectModal(false);
                setShowFeedbackTextarea(false);
                setFeedbackMessage("");
              }}
              style={closeButtonStyle}
              aria-label="Close"
            >
              ×
            </button>
            <h2
              style={{
                fontSize: 22,
                fontWeight: 700,
                marginBottom: 10,
                color: "#0077b6",
                letterSpacing: 0.5,
                fontFamily: "var(--font-plus)",
              }}
            >
              {locale === "en" ? "Reject Reason" : "سبب الرفض"}
            </h2>
            <p style={{ marginBottom: 14, color: "#555", fontSize: 15 }}>
              {locale === "en"
                ? "Enter your rejection reason (optional):"
                : "أدخل سبب الرفض (اختياري):"}
            </p>
            <textarea
              value={feedbackMessage}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              rows={8}
              cols={80}
              style={{
                width: "100%",
                marginBottom: 18,
                padding: 10,
                border: "1px solid #e0e3e8",
                borderRadius: 8,
                fontSize: 15,
                fontFamily: "var(--font-plus)",
                resize: "none",
                outline: "none",
                boxSizing: "border-box",
                background: "#f9fafd",
              }}
            />
            <div
              style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSendFeedback();
                }}
                style={{
                  padding: "8px 22px",
                  borderRadius: 8,
                  background: "#009e60",
                  color: "#fff",
                  fontWeight: 600,
                  border: "none",
                  fontFamily: "var(--font-plus)",
                  fontSize: 15,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(0,158,96,0.08)",
                  transition: "background 0.2s",
                }}
              >
                {locale === "en" ? "Send & Reject" : "إرسال ورفض"}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRejectModal(false);
                  setShowFeedbackTextarea(false);
                  setFeedbackMessage("");
                }}
                style={{
                  padding: "8px 22px",
                  borderRadius: 8,
                  background: "#f1f3f6",
                  color: "#333",
                  fontWeight: 600,
                  border: "none",
                  fontFamily: "var(--font-plus)",
                  fontSize: 15,
                  cursor: "pointer",
                  transition: "background 0.2s",
                }}
              >
                {locale === "en" ? "Cancel" : "إلغاء"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotCard;
