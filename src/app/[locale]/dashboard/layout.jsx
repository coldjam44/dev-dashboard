import Sidebar from "@/components/sidebar/Sidebar";

function Dashboard({ children }) {
  return (
    <main>
      <Sidebar />
      {children}
    </main>
  );
}

export default Dashboard;
