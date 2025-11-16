"use client";

import { useContext, useState, useEffect } from "react";
import { useLocale } from "next-intl";
import classes from "./CountriesButton.module.css";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

import Image from "next/image";
import ClickOutsideWrapper from "../general/ClickOutsideWrapper";

function CountriesButton({ countries }) {
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isDropVisible, setIsDropVisible] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState({});

  useEffect(() => {
    handleCountryChange(countries[0]);
  }, []);

  const handleToggleDropdown = () => {
    setIsDropVisible((prev) => !prev);
  };

  const handleCloseDropdown = () => {
    setIsDropVisible(false);
  };

  const handleCountryChange = (country) => {
    setSelectedCountry(country);

    const params = new URLSearchParams(searchParams);
    params.set("country", country.id);
    router.replace("?" + params.toString());
  };

  return (
    <div className={classes.main}>
      <ClickOutsideWrapper onClickOutside={handleCloseDropdown}>
        <div
          className={classes.value}
          onClick={handleToggleDropdown}
          title={selectedCountry["name_" + locale]}
        >
          {selectedCountry.image ? (
            <Image
              className={classes.countryFlag}
              src={selectedCountry.image}
              alt={selectedCountry["name_" + locale]}
              width="41"
              height="41"
              unoptimized
            />
          ) : null}
          {/* {selectedCountry["name_" + locale]} */}
        </div>

        <div
          className={`${classes.dropdown} ${
            isDropVisible ? classes.active : ""
          }`}
        >
          {countries.map((country) => {
            return (
              <span
                key={country.id}
                className={`${classes.option} ${
                  selectedCountry.id == country.id ? classes.active : ""
                }`}
                value={country.id}
                onClick={() => {
                  handleCountryChange(country);
                  handleCloseDropdown();
                }}
              >
                {country["name_" + locale]}
              </span>
            );
          })}
        </div>
      </ClickOutsideWrapper>
    </div>
  );
}

export default CountriesButton;
