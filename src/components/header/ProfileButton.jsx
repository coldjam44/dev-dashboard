import classes from "./ProfileButton.module.css";

import { Link } from "@/i18n/navigation";
import Image from "next/image";

function ProfileButton({ authData }) {
  return (
    <Link href="/dashboard/settings/profile" className={classes.main}>
      <div className={classes.photoContainer}>
        <Image
          src={
            authData.profile_image !== null
              ? authData.profile_image
              : "/icons/user.png"
          }
          alt={authData.first_name + " " + authData.last_name}
          fill
        />
      </div>
      <span className={classes.name}>
        {authData.first_name + " " + authData.last_name}
      </span>
    </Link>
  );
}

export default ProfileButton;
