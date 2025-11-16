import Header from "@/components/header/Header";
import HomeSection from "@/components/home/Home";

async function DashboardHome() {
  let wholeWebsiteVisitors = 0;
  try {
    const visitorsStatsResponse = await fetch(
      process.env.NEXT_PUBLIC_BASE_URL + "/track-visitor-statistics",
      {
        cache: "no-store",
      }
    );

    // If the response isn't OK or isn't JSON, log useful info and avoid throwing
    const contentType = visitorsStatsResponse.headers.get("content-type") || "";
    if (!visitorsStatsResponse.ok) {
      const bodyText = await visitorsStatsResponse.text();
      console.error(
        "/track-visitor-statistics fetch failed:",
        visitorsStatsResponse.status,
        bodyText
      );
    } else if (contentType.includes("application/json")) {
      const visitorsStatsData = await visitorsStatsResponse.json();
      wholeWebsiteVisitors = visitorsStatsData?.live_general_visitors ?? 0;
    } else {
      // Received HTML or other unexpected content (e.g. a redirect page)
      const bodyText = await visitorsStatsResponse.text();
      console.error(
        "/track-visitor-statistics returned non-JSON response (first 1k chars):\n",
        bodyText.slice(0, 1000)
      );
    }
  } catch (err) {
    console.error("Error fetching visitor stats:", err);
  }

  return (
    <div className="page">
      <Header />
      <HomeSection wholeWebsiteVisitors={wholeWebsiteVisitors} />
    </div>
  );
}

export default DashboardHome;
