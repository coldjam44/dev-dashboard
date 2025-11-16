import { redirect } from "next/navigation";

async function Ads({ searchParams }) {
  const countryId = searchParams.country || "";
  const adStatus = searchParams?.ad_status || "";

  const categoriesResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/categories",
    {
      cache: "no-store",
    }
  );
  const categoriesData = await categoriesResponse.json();
  const categories = categoriesData.categories;

  const countriesResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/countries",
    {
      cache: "no-store",
    }
  );
  const countriesData = await countriesResponse.json();
  const countries = countriesData.countries;

  const redirectingLink = `/dashboard/ads/${categories[0].id}?country=${
    countryId || countries[0].id
  }&ad_status=${adStatus || "all"}`;

  console.log(redirectingLink);

  redirect(redirectingLink);
}

export default Ads;
