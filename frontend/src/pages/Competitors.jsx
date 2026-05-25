import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api.js';

export default function Competitors() {
  const qc = useQueryClient();
  const { propertyId: routeId } = useParams();
  const props = useQuery({ queryKey: ['properties'], queryFn: api.properties.list });
  const [selected, setSelected] = useState(routeId || '');
  const activeId = selected || routeId || props.data?.[0]?.id || '';

  const comps = useQuery({
    queryKey: ['competitors', activeId],
    queryFn: () => api.competitors.list(activeId),
    enabled: !!activeId,
  });

  const [form, setForm] = useState({ name: '', booking_url: '', tracking_days: 30 });
  const [error, setError] = useState('');
  const create = useMutation({
    mutationFn: () => api.competitors.create({ ...form, property_id: activeId }),
    onSuccess: () => {
      setForm({ name: '', booking_url: '', tracking_days: 30 });
      setError('');
      qc.invalidateQueries({ queryKey: ['competitors', activeId] });
    },
    onError: (err) => {
      setError(err.message || 'Failed to add competitor');
    },
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }) => api.competitors.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['competitors', activeId] }),
  });
  const remove = useMutation({
    mutationFn: api.competitors.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['competitors', activeId] }),
  });

  return (
    <>
      <div className="card row">
        <label className="col">
          <span className="muted">Property</span>
          <select value={activeId} onChange={(e) => setSelected(e.target.value)}>
            {props.data?.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="card">
        <h3>Add competitor</h3>
        {error && <p style={{ color: 'red', marginBottom: '1rem' }}>{error}</p>}
        <div className="row">
          <input placeholder="Name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Booking.com URL" value={form.booking_url}
            onChange={(e) => setForm({ ...form, booking_url: e.target.value })} />
          <input type="number" placeholder="Days" value={form.tracking_days} min={1} max={90}
            onChange={(e) => setForm({ ...form, tracking_days: Number(e.target.value) })}
            style={{ maxWidth: 100 }} />
          <button
            disabled={!form.name || !form.booking_url || !activeId || create.isPending}
            onClick={() => create.mutate()}
          >Add</button>
        </div>
      </div>

      <div className="card">
        <h3>Competitors</h3>
        {comps.isLoading && <p>Loading…</p>}
        <table>
          <thead>
            <tr><th>Name</th><th>URL</th><th>Days</th><th>Active</th><th></th></tr>
          </thead>
          <tbody>
            {comps.data?.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td style={{ maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  <a href={c.bookingUrl} target="_blank" rel="noreferrer">{c.bookingUrl}</a>
                </td>
                <td>{c.trackingDays}</td>
                <td>
                  <input
                    type="checkbox" checked={c.active}
                    onChange={(e) => update.mutate({ id: c.id, active: e.target.checked })}
                  />
                </td>
                <td>
                  <button className="secondary" onClick={() => {
                    if (confirm(`Delete ${c.name}?`)) remove.mutate(c.id);
                  }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
