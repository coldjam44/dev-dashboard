import classes from "./Extras.module.css";
import { useLocale } from "next-intl";

import Title from "../general/Title";
import ExtraOption from "../general/ExtraOption";

function Extras({ carOptions, onToggleCarOption }) {
  const locale = useLocale();

  return (
    <div className={classes.main}>
      <Title>{locale === "en" ? "Car Options" : "خيارات السيارة"}</Title>
      <div className={classes.grid}>
        {carOptions.map((option) => {
          return (
            <ExtraOption
              key={option.id}
              name={option["value_" + locale]}
              onChange={onToggleCarOption.bind(this, option.id)}
            />
          );
        })}
      </div>
    </div>
  );
}

export default Extras;
