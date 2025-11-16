"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import objectToFormData from "@/utils/objToFormData";
import { useLocale } from "next-intl";

const AuthContext = React.createContext({});

export function AuthContextProvider({ children }) {
  const locale = useLocale();
  const [authData, setAuthData] = useState({});
  const [authing, setAuthing] = useState(true);

  useEffect(() => {
    if (localStorage.getItem("authData")) {
      setAuthData(JSON.parse(localStorage.getItem("authData")));
    } else {
      setAuthing(false);
    }
  }, []);

  useEffect(() => {
    if (authData.token) setAuthing(false);
  }, [authData.token]);

  const handleSignIn = async (data) => {
    setAuthing(true);

    try {
      const response = await axios.post(
        process.env.NEXT_PUBLIC_BASE_URL + "/login",
        data
      );
      const resData = response.data;
      const newAuthData = {
        token: resData.token,
        ...resData.user,
      };

      setAuthData(newAuthData);
      localStorage.setItem("authData", JSON.stringify(newAuthData));
    } catch ({ response }) {
      alert(response.data.message);
      if (response && response.status === 401) {
        handleLogout();
      }
    }

    setAuthing(false);
  };

  const handleLogout = async () => {
    try {
      // If there's no token, skip the network call and just clear local state.
      if (authData && authData.token) {
        await axios.post(
          process.env.NEXT_PUBLIC_BASE_URL + "/logout",
          {},
          {
            headers: {
              Authorization: `Bearer ${authData.token}`,
            },
          }
        );
      }
    } catch (err) {
      // Backend may return 401 when token expired/invalid. Don't block client-side logout.
      // Log for debugging but do not rethrow so UI can clear local auth state.
      // eslint-disable-next-line no-console
      console.warn("Logout request failed:", err?.response?.status || err.message);
    } finally {
      localStorage.removeItem("authData");
      setAuthData({});
    }
  };

  const handleUpdateProfile = async (data) => {
    setAuthing(true);

    const reqBody = objectToFormData(data);

    try {
      const response = await axios.post(
        process.env.NEXT_PUBLIC_BASE_URL + "/update-profile",
        reqBody,
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
        }
      );
      const newUserInfo = response.data.user;
      const newAuthData = {
        token: authData.token,
        ...newUserInfo,
      };

      setAuthData(newAuthData);
      localStorage.setItem("authData", JSON.stringify(newAuthData));

      setAuthing(false);
      return true;
    } catch ({ response }) {
      alert(response.data.message);
      if (response && response.status === 401) {
        handleLogout();
      }

      setAuthing(false);
      return false;
    }
  };

  const context = {
    authing,
    authData,
    signIn: handleSignIn,
    logout: handleLogout,
    updateProfile: handleUpdateProfile,
  };

  return (
    <AuthContext.Provider value={context}>{children}</AuthContext.Provider>
  );
}

export default AuthContext;
