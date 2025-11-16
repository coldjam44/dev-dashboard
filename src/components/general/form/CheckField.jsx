import classes from "./CheckField.module.css";

function CheckField({ label, onChange }) {
  return (
    <div className={classes.main}>
      <input type="checkbox" id="rememberMe" onChange={onChange} />
      <label htmlFor="rememberMe">{label}</label>
    </div>
  );
}

export default CheckField;
