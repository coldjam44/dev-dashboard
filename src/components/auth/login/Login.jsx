"use client";

import { useContext } from "react";
import classes from "./Login.module.css";
import { redirect } from "next/navigation";
import { useTranslations } from "next-intl";

import Image from "next/image";
import Form from "./Form";

import AuthContext from "@/store/auth";

function Login() {
  const t = useTranslations("SignIn");
  const { authing, authData, signIn } = useContext(AuthContext);

  if (!authing && authData.token) redirect("/dashboard/home");

  return (
    <>
      <div className={`auth-grid-side ${classes.leftSide}`}>
        <Image
          className={classes.logo}
          src="/icons/logo-colored.svg"
          alt="logo"
          width="251"
          height="100"
        />
        <div className={classes.formHeader}>
          <h2 className={classes.title}>{t("title")}</h2>
          <p className={classes.description}>{t("description")}</p>
        </div>

        <Form onSubmit={signIn} authing={authing} />
      </div>
      <div className={`auth-grid-side ${classes.rightSide}`}>
        <div className={classes.rightSideImageContainer}>
          <Image src="/icons/logo-white.svg" alt="logo" fill />
        </div>
      </div>
    </>
  );
}

export default Login;
