import classes from "./LoadingSpinner.module.css";
import Image from "next/image";

function LoadingSpinner({ isFullscreen, dark }) {
  return (
    <div
      className={`${classes.main} ${isFullscreen ? classes.fullScreen : ""}`}
    >
      {/* {isFullscreen ? (
        <Image
          className={classes.logo}
          src="/icons/logo-white.svg"
          alt="logo"
          width="250"
          height="250"
        />
      ) : null} */}
      <Image
        className={`${classes.spinner} ${dark ? classes.dark : ""}`}
        src={`/icons/logo-mini-${dark ? "colored.svg" : "white.png"}`}
        alt="logo"
        width={isFullscreen ? "80" : "20"}
        height={isFullscreen ? "80" : "20"}
      />
    </div>
  );
}

export default LoadingSpinner;
