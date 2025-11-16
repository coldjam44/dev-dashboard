"use client";

import { useState } from "react";
import Image from "next/image";
import classes from "./AuctionImages.module.css";

export default function AuctionImages({ mainImage, images }) {
  // Filter out empty strings, null, undefined, and whitespace-only strings
  const validImages = [mainImage, ...(images || [])].filter(img =>
    img && typeof img === 'string' && img.trim() !== ''
  );

  const [selectedImage, setSelectedImage] = useState(validImages[0] || null);

  // Only render if we have valid images
  if (!validImages.length || !selectedImage) {
    return (
      <div className={classes.imagesContainer}>
        <div className={classes.mainImage}>
          <div className={classes.noImage}>
            No images available
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={classes.imagesContainer}>
      {/* Main Image Display */}
      <div className={classes.mainImage}>
        <Image
          src={selectedImage}
          alt="Auction item"
          width={600}
          height={400}
          style={{ objectFit: 'cover' }}
          priority
        />
      </div>

      {/* Thumbnail Gallery */}
      {validImages.length > 1 && (
        <div className={classes.thumbnailGallery}>
          {validImages.map((image, index) => (
            <div
              key={index}
              className={`${classes.thumbnail} ${selectedImage === image ? classes.active : ''}`}
              onClick={() => setSelectedImage(image)}
            >
              <Image
                src={image}
                alt={`Thumbnail ${index + 1}`}
                width={80}
                height={60}
                style={{ objectFit: 'cover' }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}