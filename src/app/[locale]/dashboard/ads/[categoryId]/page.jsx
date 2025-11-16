import AdsGrid from "@/components/ads/AdsGrid";

async function AdsByCategoryId({ params, searchParams }) {
  const { categoryId } = await params;
  const countryId = searchParams.country || "";
  const adStatus = searchParams?.ad_status || "auction";

  const adsResponse = await fetch(
    `${
      process.env.NEXT_PUBLIC_BASE_URL
    }/adss?category_id=${categoryId}&country_id=${countryId}${
      adStatus && adStatus !== "all" ? `&status=${adStatus}` : ""
    }`,
    {
      cache: "no-store",
    }
  );
  const adsData = await adsResponse.json();
  const ads = adsData.ads;
  const adsPagination = adsData.pagination;

  const countriesResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/countries",
    {
      cache: "no-store",
    }
  );
  const countriesData = await countriesResponse.json();
  const countries = countriesData.countries;
  const currentCountry = countries.find((c) => c.id == countryId);

  return (
    <AdsGrid
      ads={ads}
      currentCountry={currentCountry}
      adStatus={adStatus}
      adsPagination={adsPagination}
    />
  );
}

export default AdsByCategoryId;
