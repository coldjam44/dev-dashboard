"use client";

import { useContext, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import classes from "./CarCard.module.css";
import axios from "axios";

import Image from "next/image";
import LoadingSpinner from "../LoadingSpinner";

import AuthContext from "@/store/auth";

function CarCard({
  adID,
  image,
  name,
  price,
  status,
  model,
  maxDistance,
  region,
  ownerPhoto,
  ownerName,
}) {
  const { authData } = useContext(AuthContext);
  const locale = useLocale();
  const router = useRouter();
  const [updatingAdStatus, setUpdatingAdStatus] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showFeedbackTextarea, setShowFeedbackTextarea] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");

  const handleGoToAdDetails = () => {
    window.open(
      `https://motorssooq.com/${locale}/ad-details/${adID}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleRejectNoFeedback = async () => {
    setShowRejectModal(false);
    setShowFeedbackTextarea(false);
    setFeedbackMessage("");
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
        `${process.env.NEXT_PUBLIC_BASE_URL}/ads/${adID}/status`,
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
        router.refresh();
        setUpdatingAdStatus(false);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleDeleteAd = async () => {
    try {
      const response = await axios.delete(
        `${process.env.NEXT_PUBLIC_BASE_URL}/ads/destory/${adID}`,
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
        router.refresh();
        setUpdatingAdStatus(false);
      }
    } catch (error) {
      console.log(error);
    }
  };

  if (updatingAdStatus) return <LoadingSpinner isFullscreen />;

  return (
    <>
      <div className={classes.main} onClick={handleGoToAdDetails}>
        <div className={classes.imageContainer}>
          <Image src={image} alt={name} fill />
        </div>
        <div className={classes.content}>
          <div className={classes.row}>
            <span className={classes.price}>{price}</span>
            <span className={`${classes.status} ${classes[status]}`}>
              {locale === "en"
                ? status
                : status === "approved"
                ? "مقبول"
                : status === "rejected"
                ? "مرفوض"
                : "تحت المراجعة"}
            </span>
          </div>
          <div className={classes.row}>
            <span className={classes.name}>{name}</span>
            <span className={classes.userImage}>
              <Image src={ownerPhoto} alt={ownerName} fill />
            </span>
          </div>
          {maxDistance !== null && (
            <div className={classes.row}>
              <span className={classes.spec}>
                <Image
                  src="/icons/calendar.svg"
                  alt="calendar"
                  width="18"
                  height="18"
                />
                <span>{model}</span>
              </span>
              <span className={classes.spec}>
                <Image
                  src="/icons/speed.svg"
                  alt="speed"
                  width="18"
                  height="14"
                />
                <span>{maxDistance + (locale === "en" ? " Km" : " كم")}</span>
              </span>
            </div>
          )}
          <div className={classes.row}>
            <span className={classes.spec}>
              <Image
                src="/icons/location.svg"
                alt="location"
                width="18"
                height="18"
              />
              <span>{region}</span>
            </span>
          </div>
        </div>
        <div className={classes.action}>
          <button
            className={classes.actionBtn}
            data-actiontype="approved"
            onClick={handleDoAction}
          >
            {locale === "en" ? "Approve" : "قبول"}
          </button>
          <button
            className={classes.actionBtn}
            onClick={(e) => {
              e.stopPropagation();
              setShowRejectModal(true);
            }}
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
        </div>
      </div>

      {/* Modal */}
      {showRejectModal && !showFeedbackTextarea && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <button
              onClick={() => {
                setShowRejectModal(false);
                setShowFeedbackTextarea(false);
                setFeedbackMessage("");
              }}
              style={closeButtonStyle}
              aria-label="Close"
            >
              ×
            </button>
            <h2 style={modalTitleStyle}>
              {locale === "en" ? "Reject Ad" : "رفض الإعلان"}
            </h2>
            <p style={modalTextStyle}>
              {locale === "en"
                ? "Would you like to send a rejection reason to the user?"
                : "هل تريد إرسال سبب الرفض للمستخدم؟"}
            </p>
            <div style={modalButtonRowStyle}>
              <button onClick={handleRejectWithFeedback} style={yesButtonStyle}>
                {locale === "en" ? "Yes" : "نعم"}
              </button>
              <button onClick={handleRejectNoFeedback} style={noButtonStyle}>
                {locale === "en" ? "No" : "لا"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectModal && showFeedbackTextarea && (
        <div style={overlayStyle}>
          <div style={textareaModalStyle}>
            <button
              onClick={() => {
                setShowRejectModal(false);
                setShowFeedbackTextarea(false);
                setFeedbackMessage("");
              }}
              style={closeButtonStyle}
              aria-label="Close"
            >
              ×
            </button>
            <h2 style={modalTitleStyle}>
              {locale === "en" ? "Reject Reason" : "سبب الرفض"}
            </h2>
            <p style={modalTextStyle}>
              {locale === "en"
                ? "Enter your rejection reason (optional):"
                : "أدخل سبب الرفض (اختياري):"}
            </p>
            <textarea
              value={feedbackMessage}
              onChange={(e) => setFeedbackMessage(e.target.value)}
              rows={8}
              cols={80}
              style={textareaStyle}
            />
            <div style={modalButtonRowStyle}>
              <button onClick={handleSendFeedback} style={confirmButtonStyle}>
                {locale === "en" ? "Send & Reject" : "إرسال ورفض"}
              </button>
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setShowFeedbackTextarea(false);
                  setFeedbackMessage("");
                }}
                style={noButtonStyle}
              >
                {locale === "en" ? "Cancel" : "إلغاء"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CarCard;

// ✅ Modal Styles
const overlayStyle = {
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
};

const modalStyle = {
  background: "#fff",
  padding: 32,
  borderRadius: 16,
  minWidth: 340,
  maxWidth: 400,
  boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
  fontFamily: "var(--font-plus)",
  position: "relative",
};

const textareaModalStyle = {
  ...modalStyle,
  minWidth: 500,
  maxWidth: 600,
  position: "relative",
};

const modalTitleStyle = {
  fontSize: 22,
  fontWeight: 700,
  marginBottom: 10,
  color: "#0077b6",
  letterSpacing: 0.5,
};

const modalTextStyle = {
  marginBottom: 14,
  color: "#555",
  fontSize: 15,
};

const textareaStyle = {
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
};

const modalButtonRowStyle = {
  display: "flex",
  gap: 12,
  justifyContent: "flex-end",
};

const yesButtonStyle = {
  padding: "8px 22px",
  borderRadius: 8,
  background: "#0077b6",
  color: "#fff",
  fontWeight: 600,
  border: "none",
  fontSize: 15,
  cursor: "pointer",
};

const noButtonStyle = {
  ...yesButtonStyle,
  background: "#f1f3f6",
  color: "#333",
};

const confirmButtonStyle = {
  ...yesButtonStyle,
  background: "#009e60",
};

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
