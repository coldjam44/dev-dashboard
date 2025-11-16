import Header from "@/components/header/Header";
import AuctionDetailsPage from "@/components/auctions/AuctionDetailsPage";

export default async function AuctionDetailRoute({ params }) {
  const resolvedParams = await params;
  const auctionId = resolvedParams?.auctionId || resolvedParams?.auction_id;

  return (
    <div className="page">
      <Header />
      <div className="page-section">
        <AuctionDetailsPage auctionId={auctionId} />
      </div>
    </div>
  );
}
