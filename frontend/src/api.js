const json = async (res) => {
  if (!res.ok) throw new Error((await res.text()) || res.statusText);
  return res.status === 204 ? null : res.json();
};

export const api = {
  properties: {
    list: () => fetch('/api/properties').then(json),
    create: (body) => fetch('/api/properties', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(json),
    remove: (id) => fetch(`/api/properties/${id}`, { method: 'DELETE' }).then(json),
  },
  competitors: {
    list: (propertyId) => fetch(`/api/competitors?property_id=${propertyId}`).then(json),
    create: (body) => fetch('/api/competitors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(json),
    update: (id, body) => fetch(`/api/competitors/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(json),
    remove: (id) => fetch(`/api/competitors/${id}`, { method: 'DELETE' }).then(json),
  },
  rates: {
    byProperty: (propertyId, days = 30) =>
      fetch(`/api/rates/by-property/${propertyId}?days=${days}`).then(json),
  },
  jobs: {
    list: () => fetch('/api/jobs').then(json),
    runNow: () => fetch('/api/jobs/run-now', { method: 'POST' }).then(json),
    pollNow: () => fetch('/api/jobs/poll-now', { method: 'POST' }).then(json),
  },
};
