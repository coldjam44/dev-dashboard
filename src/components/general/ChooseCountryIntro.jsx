"use client";

import { useContext, useState } from "react";
import classes from "./ChooseCountryIntro.module.css";
import { useLocale } from "next-intl";
import Image from "next/image";

import CheckField from "../auth/common/form/CheckField";
import LoadingSpinner from "../general/LoadingSpinner";

import GeneralContext from "@/store/general";

function ChooseCountryIntro({ onClose }) {
  const locale = useLocale();
  const [chosenCountry, setChosenCountry] = useState(0);
  const {
    loading: loadingCountries,
    countries,
    getCountryCities,
  } = useContext(GeneralContext);

  const handleCountryChange = (e) => {
    if (e.target.checked) {
      setChosenCountry(e.target.id);
    }
  };

  const handleSubmitCountry = (e) => {
    e.preventDefault();
    if (!chosenCountry) return;
    getCountryCities(chosenCountry);
    onClose();
  };

  return (
    <>
      <div className={classes.main}>
        {loadingCountries ? (
          <p className={classes.loadingText}>
            {locale === "en" ? "Loading Countries..." : "جاري تحميل الدول..."}{" "}
            <LoadingSpinner />
          </p>
        ) : (
          <>
            <p className={classes.chooseCountryText}>
              {locale === "en"
                ? "Choose a country to continue:"
                : "اختر دولة للاستمرار:"}
            </p>
            <form
              className={classes.countriesForm}
              onSubmit={handleSubmitCountry}
            >
              <div className={classes.countriesInputsContainer}>
                {countries.map((country) => {
                  return (
                    <div
                      key={country.id}
                      className={classes.countryInputContainer}
                    >
                      <input
                        type="radio"
                        id={country.id}
                        onChange={handleCountryChange}
                        name="country"
                      />
                      <label htmlFor={country.id}>
                        {country["name_" + locale]}
                      </label>
                    </div>
                  );
                })}
              </div>
              <button
                className={`${classes.submitBtn} ${
                  chosenCountry ? "" : classes.disabled
                }`}
              >
                {locale === "en" ? "Continue" : "استمرار"}
              </button>
            </form>
          </>
        )}
      </div>

      <div className={classes.backdrop} />
    </>
  );
}

export default ChooseCountryIntro;
