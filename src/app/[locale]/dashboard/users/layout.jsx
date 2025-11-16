import Header from "@/components/header/Header";

function UsersLayout({ children }) {
  return (
    <div className="page">
      <Header />
      {children}
    </div>
  );
}

export default UsersLayout;
