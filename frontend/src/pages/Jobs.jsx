import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api.js';

const statusClass = (s) =>
  s === 'ingested' || s === 'ready' ? 'ok'
  : s === 'failed' ? 'err'
  : 'warn';

export default function Jobs() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['jobs'],
    queryFn: api.jobs.list,
    refetchInterval: 10_000,
  });

  const runNow = useMutation({
    mutationFn: api.jobs.runNow,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs'] }),
  });
  const pollNow = useMutation({
    mutationFn: api.jobs.pollNow,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs'] }),
  });

  return (
    <>
      <div className="card row">
        <button onClick={() => runNow.mutate()} disabled={runNow.isPending}>
          {runNow.isPending ? 'Triggering…' : 'Run scrape now'}
        </button>
        <button className="secondary" onClick={() => pollNow.mutate()} disabled={pollNow.isPending}>
          {pollNow.isPending ? 'Polling…' : 'Poll Bright Data now'}
        </button>
        <span className="muted">
          Daily cron runs automatically. Use these for manual control.
        </span>
      </div>

      <div className="card">
        <h3>Recent jobs</h3>
        {isLoading && <p>Loading…</p>}
        <table>
          <thead>
            <tr><th>Triggered</th><th>Snapshot</th><th>URLs</th><th>Status</th><th>Completed</th><th>Error</th></tr>
          </thead>
          <tbody>
            {data?.map((j) => (
              <tr key={j.id}>
                <td>{new Date(j.triggeredAt).toLocaleString()}</td>
                <td><code>{j.snapshotId || '—'}</code></td>
                <td>{j.urlCount}</td>
                <td><span className={`badge ${statusClass(j.status)}`}>{j.status}</span></td>
                <td>{j.completedAt ? new Date(j.completedAt).toLocaleString() : '—'}</td>
                <td style={{ color: '#991b1b' }}>{j.error || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
