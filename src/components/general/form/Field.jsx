"use client";

import { useState } from "react";
import classes from "./Field.module.css";
import Image from "next/image";

function Field({
  id,
  type,
  label,
  placeholder,
  value,
  onChange,
  isNotRequired,
}) {
  let additionalComponent;
  const [isPassVisible, setIsPassVisible] = useState(false);

  const handleTogglePassVisibility = () => {
    setIsPassVisible((prev) => !prev);
  };

  if (type === "password") {
    additionalComponent = (
      <Image
        className={`${classes.passwordEye} ${classes.additionalComponent}`}
        src={`/icons/eye-${isPassVisible ? "off" : "on"}.svg`}
        alt="eye off"
        width="24"
        height="24"
        onClick={handleTogglePassVisibility}
      />
    );
  } else if (id === "cardNumber") {
    additionalComponent = (
      <Image
        className={classes.additionalComponent}
        src="/icons/visa.svg"
        alt="visa"
        width="24"
        height="24"
      />
    );
  } else if (type === "textarea") {
  }

  return (
    <div className={classes.main}>
      <label htmlFor={id}>{label}</label>
      {type !== "textarea" ? (
        <input
          type={isPassVisible && type === "password" ? "text" : type}
          id={id}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required={!isNotRequired}
          min="0"
        />
      ) : (
        <textarea
          id={id}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required={!isNotRequired}
          rows="5"
        ></textarea>
      )}

      {additionalComponent}
    </div>
  );
}

export default Field;
