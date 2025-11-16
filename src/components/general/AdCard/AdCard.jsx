"use client";

import { useEffect, useContext } from "react";
import { useRouter } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import classes from "./AdCard.module.css";
import Image from "next/image";

import GalleryCarousel from "./GalleryCarousel";

import FavouritesContext from "@/store/favourites";
import GeneralContext from "@/store/general";

function AdCard({
  adID,
  images,
  numOfImages,
  name,
  price,
  model,
  maxDistance,
  region,
  ownerPhoto,
  ownerName,
  hasDeleteButton,
  deleteAd,
}) {
  const locale = useLocale();
  const router = useRouter();
  const { loading, favourites, toggleToFavourites } =
    useContext(FavouritesContext);
  const { currentCountryObject } = useContext(GeneralContext);

  useEffect(() => {}, [loading]);

  const handleToggleToFavourites = (e) => {
    e.stopPropagation();
    toggleToFavourites(adID);
  };

  const handleDeleteAd = (e) => {
    e.stopPropagation();
    deleteAd(adID);
  };

  const handleStartEditingAd = (e) => {
    e.stopPropagation();
    router.push(`/edit-ad/${adID}`);
  };

  const handleGoToAdDetails = () => {
    router.push(`/ad-details/${adID}`);
  };

  const shareAd = (e) => {
    e.stopPropagation();
    const adLink = `${window.location.origin}/${locale}/ad-details/${adID}`;
    const url = `https://wa.me?text=${encodeURIComponent(adLink)}`;
    window.open(url, "_blank");
  };

  return (
    <div className={classes.main} onClick={handleGoToAdDetails}>
      <div className={classes.galleryContainer}>
        <GalleryCarousel images={images} adName={name} />
        <span className={classes.numOfImages}>
          <Image
            src="/icons/gallery.svg"
            alt="gallery"
            width="18"
            height="18"
          />
          {numOfImages}
        </span>
        <span className={classes.shareBtn} onClick={shareAd}>
          <Image src="/icons/share.svg" alt="share" width="18" height="18" />
        </span>
      </div>
      <div className={classes.content}>
        <span className={classes.userImage}>
          <Image
            src={ownerPhoto !== null ? ownerPhoto : "/icons/user.png"}
            alt={ownerName}
            fill
          />
        </span>
        <div className={classes.price}>
          {price}&nbsp;{currentCountryObject["currency_" + locale]}
        </div>
        <div className={classes.actionBtns}>
          <span
            className={classes.favIconContainer}
            onClick={handleToggleToFavourites}
          >
            <Image
              className={classes.favouriteBtn}
              src={`/icons/heart-${
                favourites.some((favAd) => favAd.id === adID)
                  ? "filled"
                  : "outlined"
              }.png`}
              alt="favourite Button"
              width="20"
              height="20"
            />
          </span>
          {hasDeleteButton ? (
            <span
              className={classes.editIconContainer}
              onClick={handleStartEditingAd}
            >
              <Image
                className={classes.favouriteBtn}
                src={`/icons/edit.png`}
                alt="edit Button"
                width="20"
                height="20"
              />
            </span>
          ) : null}
          {hasDeleteButton ? (
            <span
              className={classes.deleteIconContainer}
              onClick={handleDeleteAd}
            >
              <Image
                className={classes.favouriteBtn}
                src={`/icons/delete.png`}
                alt="delete Button"
                width="20"
                height="20"
              />
            </span>
          ) : null}
        </div>

        <h4 className={classes.name}>{name}</h4>
        <div className={classes.specsRow}>
          <span className={classes.spec}>
            <Image
              src="/icons/calendar.svg"
              alt="calendar"
              width="18"
              height="18"
            />
            <span>{model}</span>
          </span>
          <span className={classes.spec}>
            <Image src="/icons/speed.svg" alt="speed" width="18" height="14" />
            <span>{maxDistance}</span>
          </span>
          <span className={classes.spec}>
            <Image
              src="/icons/location.svg"
              alt="location"
              width="18"
              height="18"
            />
            <span>{region}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export default AdCard;
