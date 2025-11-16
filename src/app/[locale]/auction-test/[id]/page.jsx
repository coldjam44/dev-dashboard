import AuctionDetailsClient from "../../../auction-test/AuctionDetailsClient";

export default async function LocalizedAuctionDetailsPage({ params }) {
  // await params to satisfy Next.js App Router dynamic API requirements
  const { id } = await params;
  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <AuctionDetailsClient id={id} />
    </div>
  );
}
