import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api.js';
import RateChart from '../components/RateChart.jsx';

export default function Dashboard() {
  const props = useQuery({ queryKey: ['properties'], queryFn: api.properties.list });
  const [selected, setSelected] = useState('');

  const activeId = selected || props.data?.[0]?.id || '';
  const rates = useQuery({
    queryKey: ['rates', activeId],
    queryFn: () => api.rates.byProperty(activeId, 90),
    enabled: !!activeId,
  });

  if (props.isLoading) return <p>Loading…</p>;
  if (!props.data?.length) {
    return (
      <div className="card">
        <h2>No properties yet</h2>
        <p className="muted">Add a property and at least one competitor to see rate comparisons here.</p>
      </div>
    );
  }

  return (
    <>
      <div className="card row">
        <label className="col">
          <span className="muted">Property</span>
          <select value={activeId} onChange={(e) => setSelected(e.target.value)}>
            {props.data.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.location ? `· ${p.location}` : ''} ({p.competitorCount} comp)
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="card">
        <h3>Competitor rates — next 30 days</h3>
        {rates.isLoading && <p className="muted">Loading rates…</p>}
        {rates.data && rates.data.length === 0 && (
          <p className="muted">No rate data yet. Trigger a scrape from the Jobs tab.</p>
        )}
        {rates.data && rates.data.length > 0 && <RateChart rows={rates.data} />}
      </div>

      {rates.data && rates.data.length > 0 && <RatesTable rows={rates.data} />}
    </>
  );
}

function RatesTable({ rows }) {
  const allCompetitors = useMemo(
    () => [...new Set(rows.map((r) => r.competitor_name))].sort(),
    [rows],
  );
  const allDates = useMemo(
    () => [...new Set(rows.map((r) => r.check_in))].sort(),
    [rows],
  );

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo]     = useState('');
  const [competitor, setCompetitor] = useState('');

  const filtered = useMemo(() => rows.filter((r) => {
    if (competitor && r.competitor_name !== competitor) return false;
    if (dateFrom && r.check_in < dateFrom) return false;
    if (dateTo   && r.check_in > dateTo)   return false;
    return true;
  }), [rows, competitor, dateFrom, dateTo]);

  const clearFilters = () => { setDateFrom(''); setDateTo(''); setCompetitor(''); };
  const hasFilter = dateFrom || dateTo || competitor;

  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0 }}>Latest rates</h3>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
          <span className="muted">Competitor</span>
          <select value={competitor} onChange={(e) => setCompetitor(e.target.value)} style={{ fontSize: '0.85rem' }}>
            <option value="">All</option>
            {allCompetitors.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
          <span className="muted">From</span>
          <input type="date" value={dateFrom} min={allDates[0] || ''}  max={allDates.at(-1) || ''}
            onChange={(e) => setDateFrom(e.target.value)} style={{ fontSize: '0.85rem' }} />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}>
          <span className="muted">To</span>
          <input type="date" value={dateTo} min={allDates[0] || ''} max={allDates.at(-1) || ''}
            onChange={(e) => setDateTo(e.target.value)} style={{ fontSize: '0.85rem' }} />
        </label>

        {hasFilter && (
          <button className="secondary" onClick={clearFilters} style={{ fontSize: '0.8rem', padding: '0.25rem 0.6rem' }}>
            Clear filters
          </button>
        )}

        <span className="muted" style={{ marginLeft: 'auto', fontSize: '0.82rem' }}>
          {filtered.length} of {rows.length} rows
        </span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Date</th><th>Competitor</th><th>Price</th>
            <th>Min nights</th><th>Avail</th><th>Room</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((r, i) => (
            <tr key={i}>
              <td>{new Date(r.check_in).toLocaleDateString()}</td>
              <td>{r.competitor_name}</td>
              <td>{r.price != null ? `${r.currency || ''} ${r.price}` : '—'}</td>
              <td>{r.minimum_nights ?? '—'}</td>
              <td>
                <span className={`badge ${r.availability === false ? 'err' : 'ok'}`}>
                  {r.availability === false ? 'sold out' : 'available'}
                </span>
              </td>
              <td>{r.room_type || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
