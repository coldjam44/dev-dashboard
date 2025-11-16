import CategoriesSection from "@/components/categories/Categories";

async function Categories() {
  const categoriesResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/categories",
    {
      cache: "no-store",
    }
  );
  const categoriesData = await categoriesResponse.json();
  const categories = categoriesData.categories;

  return <CategoriesSection categories={categories} />;
}

export default Categories;
