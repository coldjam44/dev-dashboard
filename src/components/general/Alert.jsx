import classes from "./Alert.module.css";
import Image from "next/image";

function Alert({ title, children, continueBtnText, onClose, onContinue }) {
  return (
    <div className={classes.main}>
      <h2 className={classes.title}>
        <Image src="/icons/alert.svg" alt="alert" width="17" height="17" />
        <span>{title}</span>
      </h2>
      <p className={classes.content}>
        <span>{children}</span>
      </p>

      <div className={classes.action}>
        <button
          type="button"
          className={classes.continueBtn}
          onClick={onContinue}
        >
          {continueBtnText}
        </button>
        <button className={classes.closeBtn} onClick={onClose}>
          <Image src="/icons/close.svg" alt="close" width="24" height="24" />
        </button>
      </div>
    </div>
  );
}

export default Alert;
