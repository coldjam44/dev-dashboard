"use client";

import { createContext, useContext, useState } from "react";
import classes from "./AuctionSpecifications.module.css";

// Create toast context
const ToastContext = createContext();

// Custom hook to use toast
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

// Toast provider component
export default function ToastNotification({ children }) {
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000); // Auto hide after 4 seconds
  };

  const hideToast = () => setToast(null);

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}

      {/* Toast notification */}
      {toast && (
        <div className={classes.toastContainer}>
          <div className={`${classes.toast} ${classes[toast.type]}`}>
            <div className={classes.toastContent}>
              <span className={classes.toastMessage}>{toast.message}</span>
              <button
                className={classes.toastClose}
                onClick={hideToast}
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}