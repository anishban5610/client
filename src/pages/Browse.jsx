import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import HeroRibbons from '../components/HeroRibbons.jsx';
import Carousel from '../components/Carousel.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { Alert } from '../components/common.jsx';

const SORTS = [
  ['newest', 'Newest'], ['oldest', 'Oldest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'],
  ['name_asc', 'Name: A–Z'], ['name_desc', 'Name: Z–A'], ['rating', 'Top rated'], ['popularity', 'Best selling'],
];

/**
 * Shop page. All search/filter/sort state lives in the URL query string so
 * results are shareable and survive refresh. See server APIS.md `GET /api/products`.
 */
export default function Browse() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [facets, setFacets] = useState({ categories: [], cities: [] });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(params.get('q') || '');
  const [price, setPrice] = useState({ min: params.get('min_price') || '', max: params.get('max_price') || '' });

  const get = (k, d = '') => params.get(k) || d;
  const page = Number(get('page', 1));

  /** Update one or more params; resets to page 1 unless `page` itself changes. */
  const setFilters = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: undefined, ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };

  const [featured, setFeatured] = useState([]);
  useEffect(() => {
    api.products({ sort: 'newest', limit: 6 }).then((d) => setFeatured(d.items.filter((x) => x.images?.[0]))).catch(() => {});
  }, []);

  useEffect(() => {
    api.categories().then(setFacets).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api.products({ ...Object.fromEntries(params), limit: 12 })
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [params]);

  const clear = () => { setQ(''); setPrice({ min: '', max: '' }); setParams({}); };
  const hasFilters = [...params.keys()].some((k) => k !== 'page');

  const showHero = !hasFilters && page === 1;

  return (
    <>
    {showHero && (
      <section className="hero">
        <HeroRibbons />
        <div className="hero-text">
          <span className="hero-eyebrow">Official store</span>
          <h1>Good things, delivered to your door.</h1>
          <p>Browse the latest from Aternos — fresh arrivals, honest prices, and tracking on every order.</p>
          <div className="hero-perks"><span>🚚 Delivery &amp; pickup</span><span>💵 Pay on delivery</span><span>📦 Live order tracking</span></div>
        </div>
        <Carousel products={featured} />
      </section>
    )}
    <div className="shop">
      <aside className="filters card">
        <div className="row between"><h3>Filters</h3>{hasFilters && <button className="link" onClick={clear}>Clear all</button>}</div>

        <label>Get it by
          <div className="seg">
            {[['', 'Any'], ['delivery', '🚚 Delivery'], ['pickup', '🏬 Pickup']].map(([v, label]) => (
              <button key={v} type="button" className={get('fulfillment') === v ? 'active' : ''}
                onClick={() => setFilters({ fulfillment: v })}>{label}</button>
            ))}
          </div>
        </label>

        <label>Category
          <select value={get('category')} onChange={(e) => setFilters({ category: e.target.value })}>
            <option value="">All categories</option>
            {facets.categories.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}
          </select>
        </label>

        <label>City
          <select value={get('city')} onChange={(e) => setFilters({ city: e.target.value })}>
            <option value="">Anywhere</option>
            {facets.cities.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>

        <form onSubmit={(e) => { e.preventDefault(); setFilters({ min_price: price.min, max_price: price.max }); }}>
          <label>Price range
            <div className="row">
              <input type="number" min="0" placeholder="Min" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
              <input type="number" min="0" placeholder="Max" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
              <button className="btn btn-ghost">Go</button>
            </div>
          </label>
        </form>

        <label>Minimum rating
          <select value={get('min_rating')} onChange={(e) => setFilters({ min_rating: e.target.value })}>
            <option value="">Any</option>
            {[4, 3, 2, 1].map((r) => <option key={r} value={r}>{r}★ & up</option>)}
          </select>
        </label>

        <label className="check">
          <input type="checkbox" checked={get('in_stock') === 'true'} onChange={(e) => setFilters({ in_stock: e.target.checked ? 'true' : '' })} />
          In stock only
        </label>
      </aside>

      <section>
        <form className="searchbar" onSubmit={(e) => { e.preventDefault(); setFilters({ q: q.trim() }); }}>
          <input type="search" placeholder="Search products, categories, shops…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn">Search</button>
          <select aria-label="Sort" value={get('sort', 'newest')} onChange={(e) => setFilters({ sort: e.target.value })}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </form>

        <Alert>{error}</Alert>
        <p className="muted">{loading ? 'Loading…' : `${data.total} result${data.total === 1 ? '' : 's'}`}{get('q') && ` for “${get('q')}”`}</p>

        <div className="grid">{data.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        {!loading && !data.items.length && !error && <p className="center muted">No products match. Try clearing some filters.</p>}

        {data.pages > 1 && (
          <div className="pager">
            <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setFilters({ page: String(page - 1) })}>← Prev</button>
            <span>Page {page} of {data.pages}</span>
            <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setFilters({ page: String(page + 1) })}>Next →</button>
          </div>
        )}
      </section>
    </div>
    </>
  );
}
