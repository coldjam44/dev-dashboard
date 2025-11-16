"use client";

import { useContext } from "react";
import { redirect } from "next/navigation";

import AuthContext from "@/store/auth";

function Logout() {
  const { authing, authData, logout } = useContext(AuthContext);

  if (!authing && authData.token) {
    logout();
  }

  redirect("/auth/login");
}

export default Logout;
