import classes from "./Filters.module.css";

import CountriesButton from "./CountriesButton";
import AdStatusOptions from "./AdStatusOptions";

function Filters({ countries }) {
  return (
    <div className={classes.main}>
      <AdStatusOptions />
      <CountriesButton countries={countries} />
    </div>
  );
}

export default Filters;
