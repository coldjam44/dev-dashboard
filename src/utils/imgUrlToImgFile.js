import logger from "./logger";
const imgUrlToImgFile = async (imageUrl, filename) => {
  const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(imageUrl)}`;
  const res = await fetch(proxyUrl);
  const blob = await res.blob();
  // const mimeType = blob.type || "application/octet-stream"; // fallback just in case
  const mimeType = blob.type; // fallback just in case
  return new File([blob], filename, { type: mimeType });
};

export default imgUrlToImgFile;
