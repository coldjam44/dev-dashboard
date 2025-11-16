import Header from "@/components/header/Header";
import SettingsSection from "@/components/settings/Settings";
import SettingsHeader from "@/components/settings/SettingsHeader";

function SettingsLayout({ children }) {
  return (
    <div className="page">
      <Header />

      <SettingsSection>
        <SettingsHeader />
        {children}
      </SettingsSection>
    </div>
  );
}

export default SettingsLayout;
