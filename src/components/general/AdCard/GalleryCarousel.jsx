"use client";

import { useState } from "react";
import classes from "./GalleryCarousel.module.css";
import Image from "next/image";

function GalleryCarousel({ images, adName }) {
  const [currentSlide, setCurrentSlide] = useState(0);

  // *****************************************************************
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  const minSwipeDistance = 50; // Minimum distance for a swipe to be detected

  const handleTouchStart = (e) => {
    setTouchStart(e.touches[0].clientX);
    setTouchEnd(null); // Reset previous touch
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.touches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;

    if (distance > minSwipeDistance) {
      handleChangeSlide(e, "next");
    } else if (distance < -minSwipeDistance) {
      handleChangeSlide(e, "prev");
    }
  };

  // *****************************************************************

  const handleChangeSlide = (e, action) => {
    e.stopPropagation();

    const maxSlidesNumber = images.length - 1;

    if (action === "prev") {
      setCurrentSlide((old) => (old === 0 ? 0 : old - 1));
    } else if (action === "next") {
      setCurrentSlide((old) =>
        old === maxSlidesNumber ? maxSlidesNumber : old + 1
      );
    }
  };

  const handleDotClick = (e, index) => {
    e.stopPropagation();
    setCurrentSlide(index);
  };

  return (
    <div
      className={classes.main}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <span
        className={`${classes.arrow} ${classes.prev}`}
        onClick={(e) => {
          handleChangeSlide(e, "prev");
        }}
      >
        <Image
          src="/icons/carousel-arrow-left.svg"
          alt="arrow left"
          width="12"
          height="12"
        />
      </span>
      {images.map((img, i) => {
        return (
          <div
            key={i}
            className={`${classes.imageContainer} ${
              i === currentSlide ? classes.active : ""
            }`}
          >
            <Image src={img} alt={adName} fill />
          </div>
        );
      })}
      <span
        className={`${classes.arrow} ${classes.next}`}
        onClick={(e) => {
          handleChangeSlide(e, "next");
        }}
      >
        <Image
          src="/icons/carousel-arrow-right.svg"
          alt="arrow right"
          width="12"
          height="12"
        />
      </span>

      {/* ***** DOTS ***** */}
      <div className={classes.dots}>
        {images.map((img, i) => {
          return (
            <span
              key={i}
              className={`${classes.dot} ${
                i === currentSlide ? classes.active : ""
              }`}
              onClick={(e) => {
                handleDotClick(e, i);
              }}
            ></span>
          );
        })}
      </div>
    </div>
  );
}

export default GalleryCarousel;
