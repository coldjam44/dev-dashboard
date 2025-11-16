import CategoryFieldsSection from "@/components/categories/category-fields/CategoryFields";

async function CategoryFields({ params }) {
  const { categoryId } = await params;
  const fieldsResponse = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL}/categories/${categoryId}/fields`,
    {
      cache: "no-store",
    }
  );
  const fieldsData = await fieldsResponse.json();
  const fields = fieldsData.data;

  return <CategoryFieldsSection fields={fields} />;
}

export default CategoryFields;
