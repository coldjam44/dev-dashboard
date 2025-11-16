import Header from "@/components/header/Header";

function CategoriesLayout({ children }) {
  return (
    <div className="page">
      <Header />
      {children}
    </div>
  );
}

export default CategoriesLayout;
