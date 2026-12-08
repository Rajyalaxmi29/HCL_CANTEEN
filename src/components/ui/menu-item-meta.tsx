import * as React from "react";
import { IndianRupee, UsersRound } from "lucide-react";

interface MenuItemMetaProps {
  price: string;
  serves?: string;
  priceColor?: string;
}

const MenuItemMeta: React.FC<MenuItemMetaProps> = ({ price, serves, priceColor = "#18212b" }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "6px",
      color: priceColor,
      fontSize: "11px",
      fontWeight: 800,
      lineHeight: 1.3,
    }}
  >
    <span style={{ display: "inline-flex", alignItems: "center", gap: "2px" }}>
      <IndianRupee size={11} strokeWidth={2.5} />
      {price}
    </span>
    {serves && <><span aria-hidden="true" style={{ color: "#53606b", fontWeight: 500 }}>·</span><span style={{ display: "inline-flex", alignItems: "center", gap: "3px", color: "#53606b", fontWeight: 500 }}><UsersRound size={11} strokeWidth={2} /> Serves {serves}</span></>}
  </div>
);

export default MenuItemMeta;
