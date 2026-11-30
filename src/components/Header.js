import HeaderClient from "./HeaderClient";

import { getServerSession } from "next-auth";
import { authOptions } from "@/libs/auth";
import { getMarketTrends } from "@/libs/marketTrends";

export default async function Header() {
  const session = await getServerSession(authOptions);
  const marketTrends = await getMarketTrends().catch((error) => {
    console.error("Market trends unavailable:", error.message);
    return [];
  });

  return (
    <header>
      <nav
        style={{
          backgroundColor: "#28a745",
          overflow: "hidden",
        }}
        className="navbar navbar-default validnavs dark py-1"
      >
        <div className="ticker-wrapper">
          <div className="ticker">

            {marketTrends.map((product) => {
              let trendIcon = "▲";
              let trendClass = "text-warning";

              if (product.trend === "RISING") {
                trendIcon = "▲";
                trendClass = "text-success";
              } else if (product.trend === "FALLING") {
                trendIcon = "▼";
                trendClass = "text-danger";
              }

              return (
                <span
                  className="ticker-item"
                  key={product.id}
                >
                  {product.name}: ₦
                  {product.price.toLocaleString("en-NG")}

                  {" "}

                  <span className={trendClass}>
                    {trendIcon} {product.trend}
                  </span>
                </span>
              );
            })}

          </div>
        </div>
      </nav>

      <nav className="navbar mobile-sidenav inc-shape navbar-default validnavs dark py-0">
        <HeaderClient session={session} />
      </nav>
    </header>
  );
}
