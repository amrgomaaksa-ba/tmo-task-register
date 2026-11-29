import { Fragment, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { useAllActivities, useMembers } from '../api/queries';
import type { Activity, GroupMember, Priority, Status } from '../api/types';
import { BarChart, Donut, HBars, Legend } from '../components/charts';
import type { DrillSpec } from '../components/Drill';
import { Num } from '../components/Drill';
import PriorityPill from '../components/PriorityPill';
import { useScope } from '../components/WorkGroupScope';
import { Empty, ErrorText, Kpi, Loading, Pager, Panel, StatusPill, usePaging } from '../components/ui';
import { ACTIVITY_STATES, activityState, toDrillActivity } from '../lib/activities';
import { PRIORITIES, STATUS_LABEL } from '../lib/fields';
import { addDays, fmtDate, monthEnd, monthFull, monthLabel, monthsBetween, parseDate, todayIso } from '../lib/format';
import { useEntrance } from '../lib/motion';
import { useRefs } from '../lib/useRefs';

/**
 * Workload by owner (1.39): how the activities of the detailed plans are spread over the people who own them.
 * Owners are group members (an activity's owner is a member of the task's work group). Filters live in the
 * page address, so a filtered view can be bookmarked or shared.
 */

const TYPE_LABEL: Record<string, string> = { leader: 'Leader', coordinator: 'Focal Point', member: 'Member' };
const STATUS_ORDER: Status[] = ['draft', 'needs_completion', 'ready', 'leader_approved', 'in_master_plan'];
const NO_OWNER = 0;
/** More activities under way at once than this, in any month, marks a person as heavily loaded. */
const HEAVY = 4;

type Sort = 'activities' | 'running' | 'due' | 'past' | 'days' | 'peak' | 'name';
const SORTS: { id: Sort; label: string }[] = [
  { id: 'activities', label: 'Most activities' },
  { id: 'running', label: 'Most under way' },
  { id: 'due', label: 'Most due in 30 days' },
  { id: 'past', label: 'Most past finish date' },
  { id: 'days', label: 'Most working days' },
  { id: 'peak', label: 'Highest monthly peak' },
  { id: 'name', label: 'Name' },
];

interface OwnerRow {
  key: number;
  name: string;
  member: GroupMember | null;
  group: string;
  acts: Activity[];
  tasks: number;
  running: number;
  upcoming: number;
  past: number;
  due: number;
  urgent: number;
  days: number;
  peak: number;
  next: string | null;
}

const acts = (title: string, rows: Activity[], sub?: string): DrillSpec => ({ kind: 'activities', title, sub, rows: rows.map(toDrillActivity) });
const overlaps = (a: Activity, from: Date, to: Date) => parseDate(a.start_date) <= to && parseDate(a.finish_date) >= from;

export default function WorkloadPage() {
  const { wg } = useScope();
  const refs = useRefs();
  const all = useAllActivities(wg);
  const members = useMembers();
  const [params, setParams] = useSearchParams();
  const root = useRef<HTMLDivElement>(null);
  const tablePaging = usePaging(10);
  const barPaging = usePaging(10);
  const heatPaging = usePaging(10);
  const [open, setOpen] = useState<Set<number>>(new Set());
  useEntrance(root, wg, !!all.data && !!members.data);

  const f = {
    q: params.get('q') ?? '',
    group: params.get('group') ?? '',
    type: params.get('type') ?? '',
    priority: params.get('priority') ?? '',
    state: params.get('state') ?? '',
    status: params.get('status') ?? '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    idle: params.get('idle') === '1',
    sort: (params.get('sort') as Sort) || 'activities',
  };
  const setF = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    tablePaging.setPage(1);
    barPaging.setPage(1);
    heatPaging.setPage(1);
  };
  const filtered = ['q', 'group', 'type', 'priority', 'state', 'status', 'from', 'to', 'idle'].some((k) => params.get(k));
  const clear = () => {
    const next = new URLSearchParams();
    if (params.get('sort')) next.set('sort', params.get('sort') as string);
    setParams(next, { replace: true });
  };

  const today = todayIso();
  const data = useMemo(() => {
    const list = all.data ?? [];
    const people = (members.data ?? []).filter((m) => m.is_active && (!wg || m.work_group === wg));
    const winFrom = f.from ? parseDate(f.from) : null;
    const winTo = f.to ? parseDate(f.to) : null;
    const state = new Map(list.map((a) => [a.id, activityState(a, today)]));
    const groupId = f.group ? Number(f.group) : null;
    const shown = list.filter((a) =>
      (!groupId || a.work_group === groupId) &&
      (!f.priority || (a.task_priority ?? 'medium') === f.priority) &&
      (!f.state || state.get(a.id) === f.state) &&
      (!f.status || a.task_status === f.status) &&
      (!f.type || (f.type === '-' ? !a.owner : a.owner_type === f.type)) &&
      (!winFrom || parseDate(a.finish_date) >= winFrom) &&
      (!winTo || parseDate(a.start_date) <= winTo));
    const soon = addDays(today, 30);
    const months = monthsBetween(
      f.from || ([...shown.map((a) => a.start_date)].sort()[0] ?? today),
      f.to || ([...shown.map((a) => a.finish_date)].sort().pop() ?? today),
    ).slice(0, 18);

    const byOwner = new Map<number, Activity[]>();
    for (const a of shown) {
      const k = a.owner ?? NO_OWNER;
      byOwner.set(k, [...(byOwner.get(k) ?? []), a]);
    }
    const memberById = new Map((members.data ?? []).map((m) => [m.id, m]));
    const peopleIn = people.filter((m) => (!groupId || m.work_group === groupId) && (!f.type || f.type === '-' || m.member_type === f.type));
    const keys = new Set<number>([...byOwner.keys(), ...(f.idle ? peopleIn.map((m) => m.id) : [])]);
    const make = (key: number): OwnerRow => {
      const mine = byOwner.get(key) ?? [];
      const member = key === NO_OWNER ? null : memberById.get(key) ?? null;
      const perMonth = months.map((m) => mine.filter((a) => overlaps(a, m, monthEnd(m))).length);
      return {
        key,
        name: key === NO_OWNER ? 'No owner yet' : member?.name ?? mine[0]?.owner_name ?? '—',
        member,
        group: member?.work_group_code ?? mine[0]?.owner_group ?? '',
        acts: mine,
        tasks: new Set(mine.map((a) => a.task)).size,
        running: mine.filter((a) => state.get(a.id) === 'running').length,
        upcoming: mine.filter((a) => state.get(a.id) === 'upcoming').length,
        past: mine.filter((a) => state.get(a.id) === 'past').length,
        due: mine.filter((a) => a.finish_date >= today && a.finish_date <= soon).length,
        urgent: mine.filter((a) => a.task_priority === 'critical' || a.task_priority === 'high').length,
        days: mine.reduce((n, a) => n + (a.duration_days ?? 0), 0),
        peak: Math.max(0, ...perMonth),
        next: mine.map((a) => a.finish_date).filter((d) => d >= today).sort()[0] ?? null,
      };
    };
    const needle = f.q.trim().toLowerCase();
    const rows = [...keys].map(make).filter((r) =>
      !needle || `${r.name} ${r.group} ${r.member?.job_title ?? ''}`.toLowerCase().includes(needle));
    const cmp: Record<Sort, (a: OwnerRow, b: OwnerRow) => number> = {
      activities: (a, b) => b.acts.length - a.acts.length,
      running: (a, b) => b.running - a.running,
      due: (a, b) => b.due - a.due,
      past: (a, b) => b.past - a.past,
      days: (a, b) => b.days - a.days,
      peak: (a, b) => b.peak - a.peak,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    rows.sort((a, b) => (a.key === NO_OWNER ? 1 : b.key === NO_OWNER ? -1 : cmp[f.sort](a, b) || a.name.localeCompare(b.name)));
    const owned = rows.filter((r) => r.key !== NO_OWNER);
    const idle = peopleIn.filter((m) => !byOwner.has(m.id));
    return { list, shown, state, months, rows, owned, idle, peopleIn, soon };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- f is derived from the address
  }, [all.data, members.data, wg, today, params.toString()]);

  if (all.error || members.error) return <ErrorText error={all.error || members.error} />;
  if (!all.data || !members.data || !refs.ready) return <Loading />;

  const { shown, state, months, rows, owned, idle, peopleIn, soon } = data;
  const withActs = owned.filter((r) => r.acts.length);
  const noOwner = shown.filter((a) => !a.owner);
  const busiest = [...withActs].sort((a, b) => b.acts.length - a.acts.length)[0];
  const heavy = withActs.filter((r) => r.peak > HEAVY);
  const avg = withActs.length ? (shown.length - noOwner.length) / withActs.length : 0;
  const due = shown.filter((a) => a.finish_date >= today && a.finish_date <= soon);
  const groups = refs.groups.filter((g) => !wg || g.id === wg);
  const todayIdx = months.findIndex((m) => parseDate(today) >= m && parseDate(today) <= monthEnd(m));
  const pageOf = <T,>(items: T[], p: { page: number; size: number }) => items.slice((p.page - 1) * p.size, p.page * p.size);
  const stateParts = (r: OwnerRow) => ACTIVITY_STATES.map((st) => {
    const n = r.acts.filter((a) => state.get(a.id) === st.key).length;
    return { value: n, color: st.tone, tip: `${r.name} · ${st.label}: ${n}` };
  });

  // Charts
  const barRows = rows.filter((r) => r.acts.length).map((r) => ({
    key: String(r.key),
    label: <>{r.key === NO_OWNER ? <span className="t2">{r.name}</span> : r.name} {r.group && <span className="tag wg">{r.group}</span>}</>,
    tip: r.member?.job_title || undefined,
    count: r.acts.length,
    drill: acts(r.name, r.acts),
    parts: stateParts(r),
  }));
  const daysRows = withActs.filter((r) => r.days).sort((a, b) => b.days - a.days).slice(0, 10).map((r) => ({
    key: String(r.key),
    label: <>{r.name} <span className="tag wg">{r.group}</span></>,
    count: r.days,
    drill: acts(`${r.name}: ${r.days} working days`, r.acts),
    parts: [{ value: r.days, color: 'var(--accent)', tip: `${r.name}: ${r.days} working days planned` }],
  }));
  const stateDonut = ACTIVITY_STATES.map((st) => {
    const mine = shown.filter((a) => state.get(a.id) === st.key);
    return { name: st.label, value: mine.length, color: st.tone, drill: acts(st.label, mine) };
  });
  const prioDonut = PRIORITIES.map((p) => {
    const mine = shown.filter((a) => (a.task_priority ?? 'medium') === p.id);
    return { name: p.label, value: mine.length, color: p.tone, drill: acts(`Task priority: ${p.label}`, mine) };
  });
  const groupRows = groups.map((g) => {
    const mine = shown.filter((a) => a.work_group === g.id);
    const ppl = peopleIn.filter((m) => m.work_group === g.id).length;
    const owners = new Set(mine.filter((a) => a.owner).map((a) => a.owner)).size;
    return {
      key: g.code,
      label: <><b className="mono">{g.code}</b> {g.name}</>,
      tip: `${owners} of ${ppl} members own activities · ${owners ? (mine.filter((a) => a.owner).length / owners).toFixed(1) : '0'} per owner`,
      count: mine.length,
      drill: acts(`${g.code} – ${g.name}`, mine),
      parts: ACTIVITY_STATES.map((st) => {
        const n = mine.filter((a) => state.get(a.id) === st.key).length;
        return { value: n, color: st.tone, tip: `${g.code} · ${st.label}: ${n}` };
      }),
    };
  }).filter((g) => g.count).sort((a, b) => b.count - a.count);
  const BUCKETS = [
    { label: 'None', test: (n: number) => n === 0 },
    { label: '1–2', test: (n: number) => n >= 1 && n <= 2 },
    { label: '3–5', test: (n: number) => n >= 3 && n <= 5 },
    { label: '6–10', test: (n: number) => n >= 6 && n <= 10 },
    { label: 'Over 10', test: (n: number) => n > 10 },
  ];
  const everyone = [...owned.map((r) => ({ name: r.name, n: r.acts.length })), ...idle.filter((m) => !owned.some((r) => r.key === m.id)).map((m) => ({ name: m.name, n: 0 }))];
  const spread = BUCKETS.map((b) => everyone.filter((p) => b.test(p.n)));

  // Monthly load: activities under way per owner and month.
  const heatRows = rows.filter((r) => r.acts.length);
  const heatMax = Math.max(1, ...heatRows.flatMap((r) => months.map((m) => r.acts.filter((a) => overlaps(a, m, monthEnd(m))).length)));

  const download = () => {
    const head = ['Owner', 'Work group', 'Role in group', 'Job title', 'Activities', 'Tasks', 'Under way', 'Upcoming', 'Past finish date', 'Due in 30 days', 'Critical or high', 'Working days', 'Monthly peak', 'Next finish'];
    const cell = (v: string | number | null) => {
      const t = v === null ? '' : String(v);
      const safe = /^[=+\-@]/.test(t) ? `'${t}` : t; // no spreadsheet formulas (CSV injection)
      return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    };
    const lines = rows.map((r) => [r.name, r.group, r.member?.member_type ? TYPE_LABEL[r.member.member_type] : '', r.member?.job_title ?? '', r.acts.length, r.tasks, r.running, r.upcoming, r.past, r.due, r.urgent, r.days, r.peak, r.next].map(cell).join(','));
    const blob = new Blob([`${String.fromCharCode(0xfeff)}${[head.join(','), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `task-register-workload-${today}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const toggle = (k: number) => setOpen((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  return (
    <div className="stack" ref={root}>
      <div className="filters wl-filters" role="group" aria-label="Filter the workload">
        <input type="search" placeholder="Search a person" value={f.q} onChange={(e) => setF('q', e.target.value)} aria-label="Search a person" />
        {!wg && (
          <select value={f.group} onChange={(e) => setF('group', e.target.value)} aria-label="Work group">
            <option value="">All work groups</option>
            {refs.groups.map((g) => <option key={g.id} value={g.id}>{g.code} – {g.name}</option>)}
          </select>
        )}
        <select value={f.type} onChange={(e) => setF('type', e.target.value)} aria-label="Role in the group">
          <option value="">Every role</option>
          <option value="leader">Leaders</option>
          <option value="coordinator">Focal Points</option>
          <option value="member">Members</option>
          <option value="-">No owner yet</option>
        </select>
        <select value={f.state} onChange={(e) => setF('state', e.target.value)} aria-label="Activity state">
          <option value="">Every activity state</option>
          {ACTIVITY_STATES.map((st) => <option key={st.key} value={st.key}>{st.label}</option>)}
        </select>
        <select value={f.priority} onChange={(e) => setF('priority', e.target.value)} aria-label="Task priority">
          <option value="">Every priority</option>
          {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <select value={f.status} onChange={(e) => setF('status', e.target.value)} aria-label="Task lifecycle">
          <option value="">Every lifecycle stage</option>
          {STATUS_ORDER.map((st) => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
        </select>
        <label className="wl-date"><span>From</span><input type="date" value={f.from} onChange={(e) => setF('from', e.target.value)} aria-label="Activities running from" /></label>
        <label className="wl-date"><span>To</span><input type="date" value={f.to} onChange={(e) => setF('to', e.target.value)} aria-label="Activities running until" /></label>
        <label className="wl-chk"><input type="checkbox" checked={f.idle} onChange={(e) => setF('idle', e.target.checked ? '1' : '')} /> People without activities</label>
        {filtered && <button type="button" className="btn ghost sm" onClick={clear}>Clear filters</button>}
      </div>

      <div className="kpis">
        <Kpi label="Owners" value={withActs.length} small={` / ${peopleIn.length}`} sub="Members who own activities" tip="Group members who own at least one of the activities shown, of the active members in scope." />
        <Kpi label="Activities" value={shown.length} sub={`${shown.length - noOwner.length} with an owner`} tip="Activities matching the filters." drill={acts('Activities', shown)} />
        <Kpi label="Per owner" value={avg.toFixed(1)} sub="Average activities" tip="Activities with an owner, divided by the number of owners." />
        <Kpi label="Busiest" value={busiest ? busiest.acts.length : 0} sub={busiest ? busiest.name : 'Nobody yet'} tip="The person who owns the most activities shown." drill={busiest ? acts(busiest.name, busiest.acts) : null} />
        <Kpi label="Under way" value={stateDonut[1].value} sub="Between start and finish" tip="Activities whose planned dates include today." drill={stateDonut[1].drill} />
        <Kpi label="Due in 30 days" value={due.length} sub="Planned finish soon" tip="Activities whose planned finish is in the next 30 days." drill={acts('Due in the next 30 days', due)} />
        <Kpi label="Heavily loaded" value={heavy.length} sub={`More than ${HEAVY} at once in a month`} tip={`People with more than ${HEAVY} activities under way in the same month: check that the plan is realistic.`}
          drill={acts('Heavily loaded people', heavy.flatMap((r) => r.acts))} />
        <Kpi label="Without owner" value={noOwner.length} sub={`${idle.length} members without activities`} tip="Activities with no owner yet, and active members in scope who own none." drill={acts('Without owner', noOwner)} />
      </div>

      <div className="grid g2">
        <Panel title="Activities per owner" tip="Activities each person owns, by where they stand. Click a number to see them." actions={<span className="dim small">{`${barRows.length} people`}</span>}>
          <HBars rows={pageOf(barRows, barPaging)} empty="No activities match the filters." />
          <Legend items={ACTIVITY_STATES.map((st) => ({ name: st.label, color: st.tone }))} />
          {barRows.length > 10 && <Pager count={barRows.length} page={barPaging.page} size={barPaging.size} onPage={barPaging.setPage} onSize={barPaging.setSize} />}
        </Panel>
        <div className="stack">
          <div className="grid g2 wl-donuts">
            <Panel title="By activity state" tip="Past finish date, under way, or upcoming, from the planned dates. Click a part to see the activities.">
              <Donut parts={stateDonut} center={shown.length} sub="activities" unit="activities" />
            </Panel>
            <Panel title="By task priority" tip="The priority of the task each activity belongs to; the centre counts Critical and High (urgent). Click a part to see the activities.">
              <Donut parts={prioDonut} center={prioDonut[0].value + prioDonut[1].value} sub="urgent" unit="activities" />
            </Panel>
          </div>
          <Panel title="How the load is spread" tip="How many people own no activity, one or two, three to five, and so on. Click a bar to see who.">
            <BarChart
              labels={BUCKETS.map((b) => b.label)}
              series={[{ name: 'People', color: 'var(--c1)', values: spread.map((p) => p.length) }]}
              unit="people"
              height={170}
              fullLabel={(i) => `${BUCKETS[i].label} activities`}
              names={(i) => spread[i].map((p) => p.name)}
            />
          </Panel>
        </div>
      </div>

      <Panel title="Monthly load" tip="Activities under way for each person in each month (an activity counts in every month it runs). Darker is busier; the current month is outlined. Click a cell to see the activities."
        actions={<span className="dim small">{months.length ? `${monthFull(months[0])} – ${monthFull(months[months.length - 1])}` : ''}</span>}>
        {heatRows.length && months.length ? (
          <>
            <div className="tw">
              <table className="heat">
                <thead>
                  <tr><th>Owner</th>{months.map((m, i) => <th key={m.toISOString()} className={i === todayIdx ? 'now' : ''}>{monthLabel(m)}</th>)}<th className="num">Peak</th></tr>
                </thead>
                <tbody>
                  {pageOf(heatRows, heatPaging).map((r) => (
                    <tr key={r.key}>
                      <th scope="row">{r.name} {r.group && <span className="tag wg">{r.group}</span>}</th>
                      {months.map((m, i) => {
                        const mine = r.acts.filter((a) => overlaps(a, m, monthEnd(m)));
                        const n = mine.length;
                        return (
                          <td key={m.toISOString()} className={`${i === todayIdx ? 'now' : ''}${n > HEAVY ? ' heavy' : ''}`} style={{ ['--h' as string]: n ? 0.12 + 0.88 * (n / heatMax) : 0 }}
                            data-tip={`${r.name} · ${monthFull(m)}: ${n} ${n === 1 ? 'activity' : 'activities'}`}>
                            {n ? <Num value={n} drill={acts(`${r.name} · ${monthFull(m)}`, mine)} /> : ''}
                          </td>
                        );
                      })}
                      <td className={`num${r.peak > HEAVY ? ' bad' : ''}`}>{r.peak}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {heatRows.length > 10 && <Pager count={heatRows.length} page={heatPaging.page} size={heatPaging.size} onPage={heatPaging.setPage} onSize={heatPaging.setSize} />}
          </>
        ) : <Empty>No activities match the filters.</Empty>}
      </Panel>

      <div className="grid g2">
        <Panel title={wg ? 'Load in the group' : 'Load by work group'} tip="Activities of each work group's tasks, by where they stand. Hover a name for owners per member and activities per owner.">
          <HBars rows={groupRows} empty="No activities match the filters." />
          <Legend items={ACTIVITY_STATES.map((st) => ({ name: st.label, color: st.tone }))} />
        </Panel>
        <Panel title="Planned working days" tip="The working days of each person's activities added up (activities that overlap count twice): the ten highest.">
          <HBars rows={daysRows} empty="No activities with dates." />
        </Panel>
      </div>

      <Panel title="Workload details" tip="One row per person. Open a row to see the activities, with their task, priority, dates and state."
        actions={
          <div className="wl-actions">
            <label className="set-choice"><span>Sort</span>
              <select value={f.sort} onChange={(e) => setF('sort', e.target.value === 'activities' ? '' : e.target.value)} aria-label="Sort">
                {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
            <button type="button" className="btn sm" onClick={download} disabled={!rows.length}>Download CSV</button>
          </div>
        }>
        {rows.length ? (
          <>
            <div className="tw">
              <table className="wl-table">
                <thead>
                  <tr>
                    <th aria-label="Open" />
                    <th>Owner</th><th>Group</th><th>Role</th>
                    <th className="num">Activities</th><th className="num">Tasks</th><th className="num">Under way</th><th className="num">Upcoming</th>
                    <th className="num">Past finish</th><th className="num">Due 30 days</th><th className="num">Critical / high</th><th className="num">Working days</th><th className="num">Peak</th><th>Next finish</th>
                  </tr>
                </thead>
                <tbody>
                  {pageOf(rows, tablePaging).map((r) => (
                    <Fragment key={r.key}>
                      <tr className={open.has(r.key) ? 'open' : ''}>
                        <td>{r.acts.length > 0 && (
                          <button type="button" className="btn ghost sm wl-open" aria-expanded={open.has(r.key)} aria-label={`${open.has(r.key) ? 'Hide' : 'Show'} the activities of ${r.name}`} onClick={() => toggle(r.key)}>
                            {open.has(r.key) ? '−' : '+'}
                          </button>
                        )}</td>
                        <td><b>{r.key === NO_OWNER ? <span className="t2">{r.name}</span> : r.name}</b>{r.member?.job_title && <span className="sub">{r.member.job_title}</span>}</td>
                        <td>{r.group && <span className="tag wg">{r.group}</span>}</td>
                        <td>{r.member?.member_type ? TYPE_LABEL[r.member.member_type] : ''}</td>
                        <td className="num"><Num value={r.acts.length} drill={acts(r.name, r.acts)} /></td>
                        <td className="num">{r.tasks}</td>
                        <td className="num">{r.running}</td>
                        <td className="num">{r.upcoming}</td>
                        <td className="num">{r.past}</td>
                        <td className="num">{r.due}</td>
                        <td className="num">{r.urgent}</td>
                        <td className="num">{r.days}</td>
                        <td className={`num${r.peak > HEAVY ? ' bad' : ''}`}>{r.peak}</td>
                        <td className="mono">{r.next ? fmtDate(r.next) : '—'}</td>
                      </tr>
                      {open.has(r.key) && (
                        <tr className="wl-sub">
                          <td />
                          <td colSpan={13}>
                            <table className="wl-acts">
                              <thead><tr><th>Activity</th><th>Task</th><th>Priority</th><th>Stage</th><th>Start</th><th>Finish</th><th className="num">Days</th><th>State</th></tr></thead>
                              <tbody>
                                {[...r.acts].sort((a, b) => a.start_date.localeCompare(b.start_date)).map((a) => {
                                  const st = ACTIVITY_STATES.find((x) => x.key === state.get(a.id)) ?? ACTIVITY_STATES[2];
                                  return (
                                    <tr key={a.id}>
                                      <td><span className="id">{a.code}</span> {a.name}{a.issues.length > 0 && <span className="bad small" data-tip={a.issues.join('\n')}> · check</span>}</td>
                                      <td><Link to={`/tasks/${a.task}?tab=activities`}><span className="id">{a.task_code}</span> {a.task_title}</Link></td>
                                      <td><PriorityPill priority={a.task_priority as Priority} compact /></td>
                                      <td><StatusPill status={a.task_status} /></td>
                                      <td className="mono">{fmtDate(a.start_date)}</td>
                                      <td className="mono">{fmtDate(a.finish_date)}</td>
                                      <td className="num">{a.duration_days ?? ''}</td>
                                      <td><span className="wl-state" style={{ ['--c' as string]: st.tone }}>{st.label}</span></td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 10 && <Pager count={rows.length} page={tablePaging.page} size={tablePaging.size} onPage={tablePaging.setPage} onSize={tablePaging.setSize} />}
          </>
        ) : <Empty>{filtered ? 'Nobody matches the filters.' : 'No activities have an owner yet.'}</Empty>}
      </Panel>

      {idle.length > 0 && (
        <Panel title="Members without activities" tip="Active members in scope who own no activity shown: available capacity, or people still to involve.">
          <div className="wl-idle">
            {idle.map((m) => (
              <span key={m.id} className="wl-person" data-tip={[m.job_title, TYPE_LABEL[m.member_type ?? 'member']].filter(Boolean).join(' · ')}>
                {m.name} <span className="tag wg">{m.work_group_code}</span>
              </span>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

