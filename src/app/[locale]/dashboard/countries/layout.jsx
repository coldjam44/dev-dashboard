import Header from "@/components/header/Header";

function CountriesLayout({ children }) {
  return (
    <div className="page">
      <Header />
      {children}
    </div>
  );
}

export default CountriesLayout;
