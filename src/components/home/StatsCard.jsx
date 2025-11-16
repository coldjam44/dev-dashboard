import classes from "./StatsCard.module.css";

import Image from "next/image";

function StatsCard({ icon, title, stats }) {
  return (
    <div className={classes.main}>
      <div className={classes.titleContainer}>
        <div className={classes.iconContainer}>
          <Image src={icon} alt={title} width="20" height="20" />
        </div>
        <h4 className={classes.title}>{title}</h4>
      </div>
      <span className={classes.stats}>{stats}</span>
    </div>
  );
}

export default StatsCard;
