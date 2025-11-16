"use client";

import { useState, useRef } from "react";
import classes from "./FieldValuesList.module.css";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useParams } from "next/navigation";

import Image from "next/image";
import AutoWidthInput from "./AutoWidthInput";
import LoadingSpinner from "@/components/general/LoadingSpinner";

function FieldValuesList({
  values,
  hasModels,
  withTranslation,
  hasAddValueForm,
  onAddValue,
  onRemoveValue,
  loading,
}) {
  const locale = useLocale();
  const router = useRouter();
  const params = useParams();
  const [enValue, setEnValue] = useState("");
  const [arValue, setArValue] = useState("");
  const enValueInputRef = useRef(null);

  const handleChangeEnValue = (e) => {
    setEnValue(e.target.value);
  };

  const handleChangeArValue = (e) => {
    setArValue(e.target.value);
  };

  const handleValueClick = (valueId) => {
    router.push(`/dashboard/categories/${params.categoryId}/${valueId}`);
  };

  return (
    <div className={classes.main}>
      {values.map((value, i) => {
        return (
          <span
            key={i}
            className={`${classes.value} ${hasModels ? classes.clickable : ""}`}
            onClick={() => {
              if (hasModels) handleValueClick(value.id);
            }}
          >
            {withTranslation
              ? `${value.value_en} - ${value.value_ar}`
              : value["value_" + locale]}

            {hasAddValueForm ? (
              <span
                className={classes.deleteValueBtn}
                title="Delete"
                onClick={(e) => {
                  onRemoveValue(value.id);
                }}
              >
                <Image
                  src="/icons/delete.png"
                  alt="delete value"
                  width="7"
                  height="7"
                  unoptimized
                />
              </span>
            ) : null}
          </span>
        );
      })}

      {loading ? <LoadingSpinner dark /> : null}

      {values.length === 0 ? (
        <p className={classes.noValuesFeedback}>
          {locale === "en" ? "(There are no values)" : "(لا توجد قيم)"}
        </p>
      ) : null}

      {hasAddValueForm ? (
        <div
          className={classes.addValueForm}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();

              if (!enValue.trim() || !arValue.trim()) return;

              onAddValue(enValue, arValue);
              setArValue("");
              setEnValue("");
              enValueInputRef.current.focus();
            }
          }}
        >
          <AutoWidthInput
            value={enValue}
            placeholder={
              locale === "en" ? "English Value" : "القيمة بالإنجليزية"
            }
            onChange={handleChangeEnValue}
            ref={enValueInputRef}
          />
          <AutoWidthInput
            value={arValue}
            placeholder={locale === "en" ? "Arabic Value" : "القيمة بالعربية"}
            onChange={handleChangeArValue}
          />
        </div>
      ) : null}
    </div>
  );
}

export default FieldValuesList;
