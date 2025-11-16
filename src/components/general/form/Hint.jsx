import classes from "./Hint.module.css";
import { Link } from "@/i18n/navigation";

function hint({ children, linkUrl, linkText }) {
  return (
    <p className={classes.main}>
      {children}
      &nbsp;
      {linkUrl ? <Link href={linkUrl}>{linkText}</Link> : null}
    </p>
  );
}

export default hint;
