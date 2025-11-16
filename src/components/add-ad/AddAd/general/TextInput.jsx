"use client";

import { useState, useEffect } from "react";
import classes from "./TextInput.module.css";

function TextInput({ label, placeholder, onChange }) {
  return (
    <div className={classes.main}>
      <label htmlFor="textInput" className={classes.label}>
        {label}
      </label>
      <input
        className={classes.input}
        id="textInput"
        type="text"
        placeholder={placeholder}
        onChange={onChange}
        required
      />
    </div>
  );
}

export default TextInput;
