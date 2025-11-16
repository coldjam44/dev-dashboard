"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import classes from "./Images.module.css";
import Image from "next/image";

import Title from "../general/Title";

function Images({ onAddImages }) {
  const locale = useLocale();
  const t = useTranslations("AddAd.titles");
  const [mainImage, setMainImage] = useState({
    file: null,
    url: "",
  });
  const [subImages, setSubImages] = useState([]);

  useEffect(() => {
    onAddImages(
      mainImage.file,
      subImages.map((img) => img.file)
    );
  }, [mainImage, subImages]);

  const handleChangeMainImage = (e) => {
    const file = e.target.files[0];

    setMainImage({
      file,
      url: URL.createObjectURL(file),
    });
  };

  const handleRemoveMainImage = () => {
    setMainImage({ file: null, url: "" });
  };

  const handleAddSubImages = (e) => {
    const newFilesArray = [...subImages];

    const files = Array.from(e.target.files);
    newFilesArray.push(
      ...files.map((f) => {
        return {
          file: f,
          url: URL.createObjectURL(f),
        };
      })
    );

    setSubImages(newFilesArray);
  };

  const handleRemoveSubImage = (e, index) => {
    const newFilesArray = [...subImages];
    newFilesArray.splice(index, 1);
    setSubImages(newFilesArray);
  };

  return (
    <div className={classes.main}>
      <div className={classes.mainImageContainer}>
        <Title>{t("3")}</Title>
        {mainImage.url ? (
          <div className={classes.addArea}>
            <div className={classes.selectedImageContainer}>
              <Image
                className={classes.removeImageBtn}
                src="/icons/image-remove.svg"
                alt="remove image"
                width="22"
                height="22"
                onClick={handleRemoveMainImage}
              />
              <Image
                className={classes.selectedImage}
                src={mainImage.url}
                alt={mainImage.file.name.split(".")[0]}
                width="10"
                height="10"
              />
            </div>
            <label className={classes.editBtn}>
              <input
                type="file"
                accept="image/*"
                onChange={handleChangeMainImage}
              />
              {locale === "en" ? "Edit" : "تعديل"}
            </label>
          </div>
        ) : (
          <label className={classes.addArea}>
            <div className={classes.uploadBtn}>
              <input
                type="file"
                accept="image/*"
                onChange={handleChangeMainImage}
              />
              <Image
                src="/icons/add-circle.svg"
                alt="Upload"
                width="58"
                height="58"
              />
              <span>{locale === "en" ? "Upload Image" : "رفع صورة"}</span>
            </div>
          </label>
        )}
      </div>
      <div className={classes.subImagesContainer}>
        <Title>{t("4")}</Title>

        {subImages.length ? (
          <div className={classes.addArea}>
            <label className={classes.uploadOtherSubImageBtn}>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleAddSubImages}
              />
              <Image
                src="/icons/upload-ad-image.svg"
                alt="Upload"
                width="26"
                height="26"
              />
            </label>
            {subImages.map((subImg, i) => {
              return (
                <div key={i} className={classes.selectedImageContainer}>
                  <Image
                    className={classes.removeImageBtn}
                    src="/icons/image-remove.svg"
                    alt="remove image"
                    width="22"
                    height="22"
                    onClick={(e) => {
                      handleRemoveSubImage(e, i);
                    }}
                  />
                  <Image
                    className={classes.selectedImage}
                    src={subImg.url}
                    alt={subImg.file.name.split(".")[0]}
                    width="10"
                    height="10"
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <label className={classes.addArea}>
            <div className={classes.uploadBtn}>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleAddSubImages}
              />
              <Image
                src="/icons/add-circle.svg"
                alt="Upload"
                width="58"
                height="58"
              />
              <span>{locale === "en" ? "Upload Images" : "رفع صور"}</span>
            </div>
          </label>
        )}
      </div>
    </div>
  );
}

export default Images;
