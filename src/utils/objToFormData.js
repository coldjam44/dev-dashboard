import logger from "./logger";
export default function objectToFormData(
  obj,
  formData = new FormData(),
  parentKey = ""
) {
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const value = obj[key];
      const fullKey = parentKey ? `${parentKey}[${key}]` : key;

      if (value instanceof File) {
        // If the value is a File, append it directly
        formData.append(fullKey, value);
      } else if (typeof value === "object" && value !== null) {
        // If the value is an object (excluding File), recurse
        objectToFormData(value, formData, fullKey);
      } else {
        // For other types, append normally
        formData.append(fullKey, value);
      }
    }
  }
  return formData;
}
