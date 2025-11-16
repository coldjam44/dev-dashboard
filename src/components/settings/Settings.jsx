import classes from "./Settings.module.css";

function Settings({ children }) {
  return <div className={classes.main}>{children}</div>;
}

export default Settings;
