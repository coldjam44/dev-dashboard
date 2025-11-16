import { useEffect } from "react";
import classes from "./ToggleBox.module.css";

function ToggleBox({ onToggle, isChecked }) {
  return (
    <div className={classes.checkboxContainer}>
      <label className={classes.checkboxAlter}>
        <input
          className={classes.checkboxInput}
          type="checkbox"
          defaultChecked={isChecked}
          onChange={onToggle}
        />
        <span className={classes.checkboxAlterCircle}></span>
      </label>
    </div>
  );
}

export default ToggleBox;
