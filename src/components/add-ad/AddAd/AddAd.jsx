"use client";

import { useContext, useState, useEffect } from "react";
import { redirect, useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import classes from "./AddAd.module.css";
import Image from "next/image";
import { useSearchParams } from "next/navigation";

import Categories from "./sections/Categories";
import Images from "./sections/Images";
import Details from "./sections/Details";
import Extras from "./sections/Extras";
import InfoForm from "./sections/InfoForm";
import LoadingSpinner from "../../general/LoadingSpinner";
import CountriesButton from "../../ads/CountriesButton";

import AddOrEditAdContext from "@/store/add-or-edit-ad";
import AuthContext from "@/store/auth";

function AddAd({
  categories,
  categoryFields,
  adUser,
  models,
  countries,
  currentCountry,
  currentCountryObject,
  currentCities,
}) {
  const t = useTranslations("AddAd.titles");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addAd, addingAd } = useContext(AddOrEditAdContext);
  const { authing, authData } = useContext(AuthContext);
  const [carOptionsArray, setCarOptionsArray] = useState([]);
  const [allData, setAllData] = useState({
    user_id: adUser,
    category_id: 0,
    country_id: currentCountry,
    city_id: 0,
    main_image: null,
    sub_images: [],
    fields: [],
    // car_model: 0,
    car_options: "[]",

    title: "",
    description: "",
    price: "",
    phone_number: "",
  });

  const getCategoryFields = (categoryId) => {
    const params = new URLSearchParams(searchParams);
    params.set("category", categoryId);
    params.delete("make");
    router.replace("?" + params.toString());
  };

  const handleChangeCategory = (catID) => {
    setAllData((prev) => ({ ...prev, category_id: catID }));
    getCategoryFields(catID);
  };

  const handleAddImages = (main, subs) => {
    setAllData((prev) => ({
      ...prev,
      main_image: main,
      sub_images: subs,
    }));
  };

  const handleAdDetailsChange = (detailsData, cityID) => {
    setAllData((prev) => ({
      ...prev,
      fields: detailsData,
      city_id: cityID,
    }));
  };

  const handleModelChange = (selectedModelId) => {
    setAllData((prev) => ({
      ...prev,
      car_model: selectedModelId,
    }));
  };

  const handleToggleCarOption = (optionId) => {
    const selectedCarOptions = [...carOptionsArray];
    const indexOfSelectedOption = selectedCarOptions.indexOf(optionId);

    if (indexOfSelectedOption === -1) {
      selectedCarOptions.push(optionId);
    } else {
      selectedCarOptions.splice(indexOfSelectedOption, 1);
    }

    setCarOptionsArray(selectedCarOptions);
    setAllData((prev) => ({
      ...prev,
      car_options: "[" + selectedCarOptions.join(",") + "]",
    }));
  };

  const handleSubmitAdData = (formData) => {
    const requestData = { ...allData, ...formData };

    if (allData.main_image === null) {
      alert(
        locale === "en"
          ? "Please add a main image for the ad!"
          : "من فضلك أضف صورة رئيسية للإعلان!"
      );
      return;
    }

    if (allData.sub_images.length === 0) {
      alert(
        locale === "en"
          ? "Please add at least one sub image for the ad!"
          : "من فضلك أضف صورة فرعية واحدة على الأقل للإعلان!"
      );
      return;
    }

    if (
      allData.fields
        .slice(2)
        .some((field) => !field.category_field_value_id.toString().trim())
    ) {
      alert(
        locale === "en"
          ? "Please fill in all ad details!"
          : "من فضلك قم بملء جميع تفاصيل الإعلان!"
      );
      return;
    }

    addAd(requestData);
  };

  if (!authing && !authData.token) redirect("/dashboard/home");
  if (addingAd) return <LoadingSpinner isFullScreen />;

  return (
    <section className="page-section">
      <div className={classes.grid}>
        <header className={classes.addAdHeader}>
          <h1 className={classes.titleWithIcon}>
            <Image
              src="/icons/works-1.svg"
              alt="add ad"
              width="24"
              height="24"
            />
            {t("1")}
          </h1>
          <CountriesButton countries={countries} />
        </header>

        <Categories
          categories={categories.map((category) => {
            return {
              id: category.id,
              title: category["name_" + locale],
              image: category.image,
            };
          })}
          onSelectCategory={handleChangeCategory}
        />
        <Images onAddImages={handleAddImages} />
        <Details
          fieldsData={categoryFields}
          onDetailsChange={handleAdDetailsChange}
          onModelChange={handleModelChange}
          currentCategoryId={allData.category_id}
          models={models}
          currentCountryCities={currentCities}
        />
        {categoryFields.find(
          (field) => allData.category_id == 1 && field.id == 56
        ) ? (
          <Extras
            carOptions={
              !categoryFields.length
                ? []
                : categoryFields.find(
                    (field) => allData.category_id == 1 && field.id == 56
                  ).values
            }
            onToggleCarOption={handleToggleCarOption}
          />
        ) : null}

        <InfoForm
          onAddClick={handleSubmitAdData}
          isAddingAd={addingAd}
          currency={
            currentCountryObject
              ? currentCountryObject["currency_" + locale]
              : ""
          }
          isKilometerEnabled={
            allData.category_id
              ? categories.find((c) => c.id == allData.category_id)
                  .has_kilometers
              : true
          }
        />
      </div>
    </section>
  );
}

export default AddAd;
