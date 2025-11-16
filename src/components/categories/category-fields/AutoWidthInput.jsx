import React, { useRef, useEffect, useState } from "react";
import classes from "./AutoWidthInput.module.css";

export default function AutoWidthInput({
  placeholder = "",
  value,
  onChange,
  ref,
}) {
  const inputRef = useRef(null);
  const mirrorRef = useRef(null);
  const [inputWidth, setInputWidth] = useState(50);

  useEffect(() => {
    if (mirrorRef.current) {
      mirrorRef.current.textContent = value || placeholder;
      setInputWidth(mirrorRef.current.offsetWidth + 10);
    }
  }, [value, placeholder]);

  return (
    <>
      <input
        className={classes.addValueInput}
        type="text"
        ref={inputRef}
        value={value}
        placeholder={placeholder}
        onChange={onChange}
        style={{
          width: `${inputWidth}px`,
        }}
        ref={ref}
      />
      <span
        ref={mirrorRef}
        style={{
          position: "absolute",
          visibility: "hidden",
          whiteSpace: "pre",
          font: "inherit",
        }}
      ></span>
    </>
  );
}
