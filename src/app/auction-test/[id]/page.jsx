import AuctionDetailsClient from "../AuctionDetailsClient";

export default async function AuctionDetailsPage({ params }) {
  const { id } = await params;
  return (
    <div style={{ padding: 24, maxWidth: 1100, margin: '0 auto' }}>
      <AuctionDetailsClient id={id} />
    </div>
  );
}
