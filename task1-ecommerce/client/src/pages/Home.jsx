import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const CATEGORIES = ['Kitchen', 'Bags', 'Stationery', 'Home'];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [state, setState] = useState('loading');

  useEffect(() => {
    setState('loading');
    const q = new URLSearchParams({ ...(search && { search }), ...(category && { category }) });
    const t = setTimeout(() => {
      api(`/products?${q}`).then((d) => { setProducts(d); setState('ready'); }).catch(() => setState('error'));
    }, 250);
    return () => clearTimeout(t);
  }, [search, category]);

  return (
    <main>
      <section className="hero">
        <h1>Everyday things, made to last.</h1>
        <p>Small-batch goods for the kitchen, the desk and the home.</p>
      </section>
      <div className="filters">
        <input placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="chips">
          <button className={!category ? 'chip on' : 'chip'} onClick={() => setCategory('')}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c} className={category === c ? 'chip on' : 'chip'} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
      </div>
      {state === 'loading' && <p className="muted">Loading products…</p>}
      {state === 'error' && <p className="error">Couldn’t load products. Check that the server is running.</p>}
      {state === 'ready' && products.length === 0 && <p className="muted">No products match your search. Try another word or category.</p>}
      <div className="grid">
        {products.map((p) => (
          <Link key={p._id} to={`/product/${p._id}`} className="card">
            <img src={p.image} alt={p.name} loading="lazy" />
            <div className="card-body">
              <h3>{p.name}</h3>
              <span>${p.price.toFixed(2)}</span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
