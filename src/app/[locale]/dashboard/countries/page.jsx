import CountriesSection from "@/components/countries/Countries";

async function Countries() {
  const countriesResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/countries",
    {
      cache: "no-store",
    }
  );
  const countriesData = await countriesResponse.json();
  const countries = countriesData.countries;

  return <CountriesSection countries={countries} />;
}

export default Countries;
