import { getLocale } from "next-intl/server";

import MakeModelsSection from "@/components/categories/category-fields/make-models/MakeModels";

async function MakeModels({ params }) {
  const locale = await getLocale();
  const { makeId } = await params;

  const modelsResponse = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL}/car-models/by-make/${makeId}?sort=${locale}`,
    {
      cache: "no-store",
    }
  );
  const models = await modelsResponse.json();

  return <MakeModelsSection models={models} />;
}

export default MakeModels;
