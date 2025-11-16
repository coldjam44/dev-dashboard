import classes from "./SubmitButton.module.css";

function SubmitButton({ children, mode = "dark", isDisabled }) {
  return (
    <button
      className={`${classes.main} ${
        mode === "light" ? classes.lightMode : ""
      } ${isDisabled ? classes.disabled : ""}`}
    >
      {children}
    </button>
  );
}

export default SubmitButton;
