"use client";

import { useState, useContext } from "react";
import { useRouter } from "next/navigation";
import Modal from "../general/Modal";
import Form from "../general/form/Form";
import Field from "../general/form/Field";
import SubmitButton from "../general/form/SubmitButton";
import AuthContext from "../../store/auth";
import { sendEmail } from "../../services/emailApi";

function EmailPopup({ isOpen, onClose, recipientEmail, recipientName }) {
  const { authData } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    subject: "",
    message: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const handleSubmit = async () => {
    // Require authentication token before sending
    if (!authData || !authData.token) {
      setError("You must be logged in to send emails. Please login first.");
      return;
    }
    if (!formData.subject || !formData.message) {
      setError("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      await sendEmail(
        {
          to: recipientEmail,
          subject: formData.subject,
          message: formData.message,
        },
        authData.token
      );

      // Reset form and close modal on success
      setFormData({
        subject: "",
        message: "",
      });
      onClose();
      alert("Email sent successfully!");
    } catch (err) {
      console.error("Error sending email:", err);
      setError(err.response?.data?.message || "Failed to send email");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const router = useRouter();

  return (
    <Modal onClose={onClose}>
      <div style={{ padding: "20px" }}>
        <h2 style={{ marginBottom: "20px", textAlign: "center" }}>
          Send Email {recipientName ? `to ${recipientName}` : ""}
        </h2>

        {error && (
          <div
            style={{
              color: "red",
              marginBottom: "15px",
              padding: "10px",
              backgroundColor: "#ffebee",
              borderRadius: "5px",
            }}
          >
            {error}
          </div>
        )}

        <Form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "15px" }}>
            <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>
              Recipient Email:
            </label>
            <div style={{ 
              padding: "10px", 
              backgroundColor: "#f5f5f5", 
              borderRadius: "5px",
              border: "1px solid #ddd",
              fontFamily: "monospace"
            }}>
              {recipientEmail || "No recipient specified"}
            </div>
          </div>

          <Field
            id="subject"
            type="text"
            label="Subject"
            placeholder="Enter email subject"
            value={formData.subject}
            onChange={handleInputChange}
          />

          <Field
            id="message"
            type="textarea"
            label="Message"
            placeholder="Enter your message"
            value={formData.message}
            onChange={handleInputChange}
          />

          <div
            style={{
              display: "flex",
              gap: "10px",
              justifyContent: "flex-end",
              marginTop: "20px",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "10px 20px",
                border: "1px solid #ccc",
                borderRadius: "5px",
                backgroundColor: "white",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>

            {!authData || !authData.token ? (
              <>
                <button
                  type="button"
                  onClick={() => router.push('/auth/login')}
                  style={{
                    padding: "10px 20px",
                    border: "none",
                    borderRadius: "5px",
                    backgroundColor: "#1e88e5",
                    color: "white",
                    cursor: "pointer",
                  }}
                >
                  Login to Send
                </button>
                <SubmitButton isDisabled={true}>{"Send Email"}</SubmitButton>
              </>
            ) : (
              <SubmitButton isDisabled={isLoading}>
                {isLoading ? "Sending..." : "Send Email"}
              </SubmitButton>
            )}
          </div>
        </Form>
      </div>
    </Modal>
  );
}

export default EmailPopup;