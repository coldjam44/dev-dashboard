"use client";

import React, { useState, useContext, useEffect, cache } from "react";
import { useRouter } from "@/i18n/navigation";
import axios from "axios";

import AuthContext from "./auth";

const NotificationsContext = React.createContext({});

export function NotificationsContextProvider({ children }) {
  const { authData } = useContext(AuthContext);
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [hasUnread, setHasUnread] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState([]);

  useEffect(() => {
    let intervalId;

    if (authData.token) {
      handleGetNotifications();

      intervalId = setInterval(() => {
        handleGetNotifications();
      }, 20000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [authData.token]);

  const handleGetNotifications = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BASE_URL}/notifications`,
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );
      const resData = response.data;
      setNotifications(resData?.data);

      // Extracting unread notification
      const unreadNotis = resData?.data?.filter(
        (notification) => notification.is_read === 0
      );
      setUnreadNotifications(unreadNotis);
      setHasUnread(unreadNotis.length > unreadNotifications.length);
    } catch (error) {
      console.error(error);
    }
  };

  const handleMakeNotificationsRead = async (readIds) => {
    if (!unreadNotifications.length) return;

    const idsSet = new Set(readIds);
    setNotifications((prevState) => {
      const newState = prevState.map((notification) => {
        if (idsSet.has(notification.id)) {
          notification.is_read = 1;
        }
        return notification;
      });

      return newState;
    });

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BASE_URL}/notifications/read`,
        {
          notification_ids: readIds,
        },
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );
      const resData = response.data;
      setUnreadNotifications((prev) => [
        ...prev.filter((notification) => !idsSet.has(notification.id)),
      ]);
    } catch (error) {
      console.error(error);
    }
  };

  const context = {
    notifications,
    hasUnread,
    setHasUnread,
    unreadNotifications,
    makeNotificationsRead: handleMakeNotificationsRead,
    getNotifications: handleGetNotifications,
  };

  return (
    <NotificationsContext.Provider value={context}>
      {children}
    </NotificationsContext.Provider>
  );
}

export default NotificationsContext;
