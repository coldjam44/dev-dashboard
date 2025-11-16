import { redirect } from "next/navigation";

import Header from "@/components/header/Header";
import AdsSection from "@/components/ads/Ads";

async function AdsLayout({ children }) {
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

  return (
    <div className="page">
      <Header />
      <AdsSection categories={categories} countries={countries}>
        {children}
      </AdsSection>
    </div>
  );
}

export default AdsLayout;
