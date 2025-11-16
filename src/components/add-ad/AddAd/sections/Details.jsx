"use client";

import { useState, useEffect, useContext } from "react";
import { useTranslations, useLocale } from "next-intl";
import classes from "./Details.module.css";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";

import Title from "../general/Title";
import SelectInput from "../general/SelectInput";
import TextInput from "../general/TextInput";
import LoadingSpinner from "../../../general/LoadingSpinner";

function Details({
  fieldsData,
  onDetailsChange,
  onModelChange,
  currentCategoryId,
  models,
  currentCountryCities,
}) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("AddAd.titles");
  const searchParams = useSearchParams();
  const [selectedData, setSelectedData] = useState([]);
  const [selectedCity, setSelectedCity] = useState(0);

  useEffect(() => {
    if (fieldsData.length && currentCountryCities[0]) {
      let initialFieldsData;

      if (
        fieldsData[0].values.length === 0 ||
        fieldsData[1].values.length === 0
      ) {
        initialFieldsData = fieldsData
          .slice(2)
          .filter((field) => !(currentCategoryId === 1 && field.id === 56))
          .map((field) => {
            return {
              category_field_id: field.id,
              category_field_value_id: field.values.length
                ? field.values[0].field_type !== "text"
                  ? field.values[0].id
                  : ""
                : "",
            };
          });
      } else {
        initialFieldsData = fieldsData
          .filter((field) => !(currentCategoryId === 1 && field.id === 56))
          .map((field) => {
            return {
              category_field_id: field.id,
              category_field_value_id: field.values.length
                ? field.values[0].field_type !== "text"
                  ? field.values[0].id
                  : ""
                : "",
            };
          });
      }

      setSelectedData(initialFieldsData);
      setSelectedCity(currentCountryCities[0].id);

      onDetailsChange(initialFieldsData, currentCountryCities[0].id);
    }

    if (fieldsData[1].values.length && models.length) {
      onModelChange(models[0].id);
    } else {
      onModelChange("");
    }
  }, [fieldsData.length, currentCountryCities[0], models.length]);

  const handleFieldValueChange = (e, fieldId) => {
    const newSelectedData = [...selectedData];

    // Change the selected field value
    const selectedField = newSelectedData.find(
      (item) => item.category_field_id === fieldId
    );
    selectedField.category_field_value_id = e.target.value;
    newSelectedData[newSelectedData.indexOf(selectedField)] = selectedField;

    onDetailsChange(newSelectedData, selectedCity);
    setSelectedData(newSelectedData);
  };

  const handleCityChange = (e) => {
    const newCityID = e.target.value;
    onDetailsChange(selectedData, newCityID);
    setSelectedCity(newCityID);
  };

  const getMakeModels = (makeId) => {
    const params = new URLSearchParams(searchParams);
    params.set("make", makeId);
    router.replace("?" + params.toString());
  };

  return (
    <div className={classes.main}>
      <Title>{t("5")}</Title>
      <div className={classes.grid}>
        <SelectInput
          label={locale === "en" ? "City" : "المدينة"}
          options={currentCountryCities.map((city) => {
            return { id: city.id, value: city["name_" + locale] };
          })}
          onChange={handleCityChange}
        />

        {fieldsData.map((field, i) => {
          // & 1. Hiding car options field from normal options fields
          // & .. (( it is gonna be in the multichoices section to choose more than one car option ))
          if (currentCategoryId == 1 && field.id == 56) return;

          if ((i === 0 || i === 1) && field.values.length === 0) return;

          // & 2. Adding model field (some models for each make option) beside the make field
          if (i === 1) {
            return [
              <SelectInput
                key={field.id}
                label={field["field_" + locale]}
                options={field.values.map((value) => {
                  return { id: value.id, value: value["value_" + locale] };
                })}
                onChange={(e) => {
                  handleFieldValueChange(e, field.id);

                  // Fetching the models of this selected make id
                  getMakeModels(parseInt(e.target.value));
                }}
              />,
              // loadingMakeModels ? (
              //   <div
              //     key={field.id + "_models_loader"}
              //     className={classes.modelsLoader}
              //   />
              // ) :
              models.length ? (
                <SelectInput
                  key={field.id + "_models"}
                  label={locale === "en" ? "Model" : "موديل"}
                  options={models.map((model) => {
                    return { id: model.id, value: model["value_" + locale] };
                  })}
                  onChange={(e) => {
                    onModelChange(parseInt(e.target.value));
                  }}
                />
              ) : null,
            ];
          }

          // & 3. Checking if there are text fields (NOT just some options to choose from) in this category
          // & .. to render them here as well
          if (field.values.length === 0) {
            return (
              <TextInput
                key={field.id}
                label={field["field_" + locale]}
                placeholder={
                  (locale === "en" ? "Enter " : "أدخل ") +
                  field["field_" + locale]
                }
                onChange={(e) => {
                  handleFieldValueChange(e, field.id);
                }}
              />
            );
          } else if (field.values[0].field_type === "text") {
            return (
              <TextInput
                key={field.id}
                label={field["field_" + locale]}
                placeholder={
                  (locale === "en" ? "Enter " : "أدخل ") +
                  field["field_" + locale]
                }
                onChange={(e) => {
                  handleFieldValueChange(e, field.id);
                }}
              />
            );
          }

          // & 4. Rendering the remaining fields of the current category
          return (
            <SelectInput
              key={field.id}
              label={field["field_" + locale]}
              options={field.values.map((value) => {
                return { id: value.id, value: value["value_" + locale] };
              })}
              onChange={(e) => {
                handleFieldValueChange(e, field.id);
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export default Details;
