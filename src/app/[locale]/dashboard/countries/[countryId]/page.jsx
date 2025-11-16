import CountryDetailsSection from "@/components/countries/country-details/CountryDetails";

async function CountryDetails({ params }) {
  const { countryId } = params;
  const citiesResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/cities?country_id=" + countryId,
    {
      cache: "no-store",
    }
  );
  const citiesData = await citiesResponse.json();
  const cities = citiesData.cities;

  return <CountryDetailsSection cities={cities} />;
}

export default CountryDetails;
