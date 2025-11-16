"use client";

import { useState } from "react";
import Image from "next/image";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import classes from "./ImagePreviewer.module.css";

export default function ImagePreviewer({ images, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  return (
    <div className={classes["slider-wrapper"]}>
      <div className={classes.header}>
        <span className={classes.closeBtn} onClick={onClose}>
          ×
        </span>
      </div>

      <Swiper
        modules={[Navigation]}
        navigation
        onSlideChange={(swiper) => setCurrentIndex(swiper.realIndex)}
        className={classes["slider"]}
      >
        {images.map((src, idx) => (
          <SwiperSlide key={idx}>
            <Image
              src={src}
              alt={`Image ${idx + 1}`}
              className={classes["slider-image"]}
              unoptimized
              fill
            />
          </SwiperSlide>
        ))}
      </Swiper>

      <div className={classes["slide-counter"]}>
        Showing {currentIndex + 1} of {images.length}
      </div>
    </div>
  );
}
