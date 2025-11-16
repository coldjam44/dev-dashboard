export const dynamic = 'force-dynamic';

import Header from "@/components/header/Header";
import Auctions from "@/components/auctions/Auctions";

export default function Auction() {
  return (
    <div className="page">
      <Header />
      <div className="page-section">
        <Auctions />
      </div>
    </div>
  );
}