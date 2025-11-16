import Header from "@/components/header/Header";
import AddAdSection from "@/components/add-ad/AddAd/AddAd";

import { AddOrEditAdContextProvider } from "@/store/add-or-edit-ad";

async function AddAd({ searchParams }) {
  const currentCategoryId = searchParams.category || "";
  const currentUserId = searchParams.user || "";
  const currentMakeId = searchParams.make || "";
  const currentCountryId = searchParams.country || "";

  // *** Categories
  const categoriesResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/categories",
    {
      cache: "no-store",
    }
  );
  const categoriesData = await categoriesResponse.json();
  const categories = categoriesData.categories;

  // *** Current Category Fields (OR) First Category Fields
  const fieldsResponse = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL}/categories/${
      currentCategoryId || categories[0].id
    }/fields`,
    {
      cache: "no-store",
    }
  );
  const fieldsData = await fieldsResponse.json();
  const categoryFields = fieldsData.data;

  // *** Current Make Models (OR) First Make Models
  let models = [];
  if (currentMakeId || categoryFields[1].values.length) {
    const modelsResponse = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/car-models/by-make/${
        currentMakeId || categoryFields[1].values[0].id
      }`,
      {
        cache: "no-store",
      }
    );
    models = await modelsResponse.json();
  }

  // *** Current Countries
  const countriesResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/countries",
    {
      cache: "no-store",
    }
  );
  const countriesData = await countriesResponse.json();
  const countries = countriesData.categories;

  // *** Current Country Object (OR) First Country Object
  const currentCountryObject = currentCountryId
    ? countries.find((c) => c.id == currentCountryId)
    : countries[0];

  // *** Current Country Cities (OR) First Country Cities
  const citiesResponse = await fetch(
    `${process.env.NEXT_PUBLIC_BASE_URL}/cities?country_id=${
      currentCountryId || countries[0].id
    }`,
    {
      cache: "no-store",
    }
  );
  const citiesData = await citiesResponse.json();
  const cities = citiesData.cities;

  return (
    <div className="page">
      <Header />

      <AddOrEditAdContextProvider>
        <AddAdSection
          categories={categories}
          categoryFields={categoryFields}
          adUser={currentUserId}
          models={models}
          countries={countries}
          currentCountry={currentCountryId || countries[0].id}
          currentCountryObject={currentCountryObject}
          currentCities={cities}
        />
      </AddOrEditAdContextProvider>
    </div>
  );
}

export default AddAd;
