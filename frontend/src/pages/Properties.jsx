import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Properties() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['properties'], queryFn: api.properties.list });
  const [form, setForm] = useState({ name: '', location: '', my_booking_url: '' });

  const create = useMutation({
    mutationFn: api.properties.create,
    onSuccess: () => {
      setForm({ name: '', location: '', my_booking_url: '' });
      qc.invalidateQueries({ queryKey: ['properties'] });
    },
  });
  const remove = useMutation({
    mutationFn: api.properties.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['properties'] }),
  });

  return (
    <>
      <div className="card">
        <h3>Add property</h3>
        <div className="row">
          <input placeholder="Name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Location" value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })} />
          <input placeholder="Your Booking.com URL (optional)" value={form.my_booking_url}
            onChange={(e) => setForm({ ...form, my_booking_url: e.target.value })} />
          <button
            disabled={!form.name || create.isPending}
            onClick={() => create.mutate(form)}
          >Add</button>
        </div>
      </div>

      <div className="card">
        <h3>Your properties</h3>
        {isLoading && <p>Loading…</p>}
        <table>
          <thead><tr><th>Name</th><th>Location</th><th>Competitors</th><th></th></tr></thead>
          <tbody>
            {data?.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.location || '—'}</td>
                <td><Link to={`/competitors/${p.id}`}>{p.competitorCount}</Link></td>
                <td><button className="secondary" onClick={() => {
                  if (confirm(`Delete ${p.name}?`)) remove.mutate(p.id);
                }}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
