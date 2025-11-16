"use client";

import { useState } from "react";
import classes from "./SelectInput.module.css";

function SelectInput({ label, options, onChange }) {
  return (
    <div className={classes.main}>
      <label htmlFor="options" className={classes.label}>
        {label}
      </label>
      <select id="options" className={classes.input} onChange={onChange}>
        {options.map((opt) => {
          return (
            <option key={opt.id} value={opt.id}>
              {opt.value}
            </option>
          );
        })}
      </select>
    </div>
  );
}

export default SelectInput;
