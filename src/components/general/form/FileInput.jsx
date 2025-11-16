"use client";

import { useState } from "react";
import classes from "./FileInput.module.css";
import Image from "next/image";

function FileInput({ id, type, label, value, onChange, imageLink }) {
  return (
    <div className={classes.main}>
      <h4 htmlFor={id} className={classes.label}>
        {label}
      </h4>
      <label className={classes.fileInputAlter}>
        <input
          id={id}
          type="file"
          accept="image/*"
          value={value}
          onChange={onChange}
        />
        <Image src={imageLink} alt={label} fill />
      </label>
    </div>
  );
}

export default FileInput;
