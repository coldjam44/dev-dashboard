"use client";

import React, { useState, useContext } from "react";
import { useRouter } from "@/i18n/navigation";
import axios from "axios";

import AuthContext from "./auth";
import objectToFormData from "@/utils/objToFormData";

const AddOrEditAdContext = React.createContext({});

export function AddOrEditAdContextProvider({ children }) {
  const router = useRouter();
  const { authData } = useContext(AuthContext);
  const [addingAd, setAddingAd] = useState(false);
  const [addUploadProgress, setAddUploadProgress] = useState(0);

  const handleAddAd = async (data) => {
    setAddingAd(true);

    const reqBody = objectToFormData(data);

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BASE_URL}/ads`,
        reqBody,
        {
          headers: {
            Authorization: `Bearer ${authData.token}`,
          },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setAddUploadProgress(percentCompleted);
          },
        }
      );
      // router.replace("/my-profile/my-ads");
    } catch (error) {
      console.error(error);
    }

    setAddingAd(false);
  };

  const context = {
    addingAd,
    addUploadProgress,
    addAd: handleAddAd,
  };

  return (
    <AddOrEditAdContext.Provider value={context}>
      {children}
    </AddOrEditAdContext.Provider>
  );
}

export default AddOrEditAdContext;
