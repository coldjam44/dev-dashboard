import classes from "./Title.module.css";

function Title({ children }) {
  return <h2 className={classes.main}>{children}</h2>;
}

export default Title;
