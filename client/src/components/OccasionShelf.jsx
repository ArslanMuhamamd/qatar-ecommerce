import { useOccasions } from "../useOccasions.js";
import { Link } from "react-router-dom";
import { collections } from "../occasions.mjs";
import "./OccasionShelf.css";

export default function OccasionShelf({ products, arabic }) {
  const groups = collections(products, useOccasions());
  if (!groups.length) return null;
  return <section className="products-section ms-occasions" aria-labelledby="occasion-heading">
    <p className="section-eyebrow">{arabic ? "هدايا مختارة" : "Gift guide"}</p>
    <h2 id="occasion-heading">{arabic ? "تسوّق حسب المناسبة" : "Shop by Occasion"}</h2>
    <div className="mo-grid">
      {groups.map(([id,en,ar,path,color]) =>
        <Link data-color={color} key={id} to={"/occasion/" + id}>
          <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true"
            fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d={path}/>
          </svg>
          <span>{arabic ? ar : en}</span>
        </Link>)}
    </div>
  </section>;
}
