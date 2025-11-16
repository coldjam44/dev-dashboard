import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import classes from "./Categories.module.css";
import Image from "next/image";
import Title from "../general/Title";

function Categories({ categories, onSelectCategory }) {
  const t = useTranslations("AddAd.titles");
  const [selectedCategory, setSelectedCategory] = useState(0);

  useEffect(() => {
    if (categories && categories.length && !selectedCategory) {
      setSelectedCategory(categories[0].id);
      onSelectCategory(categories[0].id);
    }
  }, [categories]);

  const handleSelectCategory = (id) => {
    setSelectedCategory(id);
    onSelectCategory(id);
  };

  return (
    <div className={classes.main}>
      <Title>{t("2")}</Title>
      <ul className={classes.catsList}>
        {categories.map((category, i) => {
          return (
            <li
              key={i}
              className={`${classes.cat} ${
                selectedCategory === category.id ? classes.active : ""
              }`}
              onClick={() => {
                handleSelectCategory(category.id);
              }}
            >
              <Image
                className={classes.catImage}
                src={category.image}
                alt={category.title}
                width="10"
                height="10"
                unoptimized
              />
              <h3 className={classes.catTitle}>{category.title}</h3>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default Categories;
