import classes from "./ExtraOption.module.css";

function ExtraOption({ name, onChange }) {
  return (
    <label className={classes.main}>
      <input type="checkbox" onChange={onChange} />
      <span className={classes.checkmark}></span>
      <span className={classes.name}>{name}</span>
    </label>
  );
}

export default ExtraOption;
