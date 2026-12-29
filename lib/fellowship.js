import { meeting } from './meeting.js?v=market1';
// Browser-local role workbenches. Never publish visitor data to the scene or another tenant.
const percent = (x) => (100 * x).toFixed(1) + '%';
const delta = (n) => (n > 0 ? '+' : '') + n.toFixed(2);
const need = (ok, text) => {
  if (!ok) throw new Error(text);
};
export const roster = [
  {
    name: 'Wang',
    role: 'Data quality & evaluation',
    color: '#5ee2ff',
    device: 0,
    goal: 'Reduce incomplete product listings before they reach a buyer.',
    tool: 'Catalogue QA',
    fields: ['Rows reviewed', 'Rows with missing fields', 'Duplicate rows', 'Rows failing both checks'],
    checks: [
      'Sample across sellers and regions',
      'Review ownership and consent',
      'Record the cost of rejecting a valid listing',
    ],
    run: ([n, a, b, both]) => {
      need(n > 0 && both <= Math.min(a, b) && a + b - both <= n, 'Check row counts and overlap.');
      return (
        n -
        a -
        b +
        both +
        ' usable rows · ' +
        percent((n - a - b + both) / n) +
        ' pass rate. Review ' +
        (a + b - both) +
        ' flagged rows.'
      );
    },
  },
  {
    name: 'Zhao',
    role: 'Reasoning & calibration',
    color: '#92aaff',
    device: 1,
    goal: 'Determine whether better recommendations justify extra compute.',
    tool: 'Calibration review',
    fields: ['Predicted success (%)', 'Observed success (%)', 'Baseline compute hours', 'Candidate compute hours'],
    checks: [
      'List the leading hypothesis and one alternative',
      'Keep the evaluation set fixed',
      'Explain the trade-off before scaling',
    ],
    run: ([a, b, c, d]) => {
      need(Math.max(a, b) <= 100 && c > 0, 'Use percentages up to 100 and nonzero baseline hours.');
      return (
        delta(a - b) +
        ' percentage points of forecast bias · ' +
        delta((100 * (d - c)) / c) +
        '% change in compute hours.'
      );
    },
  },
  {
    name: 'Wu',
    role: 'Synthetic data & verification',
    color: '#81f7bf',
    device: 2,
    goal: 'Find mock checkout edge cases without using customer data.',
    tool: 'Synthetic order generator',
    fields: ['Cart limit (units)', 'Stock on hand (units)'],
    checks: [
      'Capture the generator settings',
      'Run boundary cases in a sandbox',
      'Compare actual behaviour against expected results',
    ],
    run: ([limit, stock]) => {
      need(
        limit > 0 && Math.max(limit, stock) < 1000000,
        'Enter a positive cart limit and values below one million.',
      );
      return [...new Set([0, 1, limit - 1, limit, limit + 1, stock, stock + 1])]
        .sort((a, b) => a - b)
        .map(
          (n) =>
            n +
            ' units → ' +
            (n <= 0
              ? 'invalid quantity'
              : n > limit
                ? 'over limit'
                : n > stock
                  ? 'insufficient stock'
                  : 'eligible'),
        )
        .join('\n');
    },
  },
  {
    name: 'Ba',
    role: 'Optimization & stability',
    color: '#ffc071',
    device: 0,
    goal: 'Check whether a ranking change improves performance consistently.',
    tool: 'Ablation tracker',
    fields: ['Baseline loss', 'Candidate loss · run 1', 'Candidate loss · run 2', 'Candidate loss · run 3'],
    checks: [
      'Change only one component',
      'Compare matched seeds and data',
      'Inspect instability and late divergence',
    ],
    run: ([base, ...runs]) => {
      const mean = runs.reduce((a, b) => a + b, 0) / runs.length;
      return (
        'Mean loss ' +
        mean.toFixed(4) +
        ' · change ' +
        (mean - base).toFixed(4) +
        ' · run spread ' +
        (Math.max(...runs) - Math.min(...runs)).toFixed(4) +
        '. ' +
        (Math.max(...runs) < base ? 'All runs improved.' : 'Review inconsistent or flat results.')
      );
    },
  },
  {
    name: 'Yu',
    role: 'Multimodal experience',
    color: '#e9a6ff',
    device: 4,
    goal: 'Check product tours for visual quality, accurate captions and synchronized audio.',
    tool: 'Media alignment review',
    fields: [
      'Clips reviewed',
      'Passed visual checks',
      'Passed audio checks',
      'Passed all checks including synchronization',
    ],
    checks: [
      'Compare product colours with source media',
      'Check narration against captions',
      'Verify touch, keyboard and low-bandwidth access',
    ],
    run: ([n, a, b, c]) => {
      need(n > 0 && Math.max(a, b) <= n && c <= Math.min(a, b), 'Aligned clips must pass both media checks.');
      return (
        'Visual ' +
        percent(a / n) +
        ' · audio ' +
        percent(b / n) +
        ' · aligned ' +
        percent(c / n) +
        ' · ' +
        (n - c) +
        ' clips need review.'
      );
    },
  },
  {
    name: 'Hong',
    role: 'Formal verification',
    color: '#ff9679',
    device: 5,
    goal: 'Find a counterexample to a proposed booth allocation rule before launch.',
    tool: 'Bounded capacity check',
    fields: ['Booth capacity', 'Maximum admitted bookings', 'Units per booking'],
    checks: [
      'Define the invariant and its assumptions',
      'Record a minimal counterexample if found',
      'Attach independent proof-assistant results before claiming proof',
    ],
    run: ([n, b, u]) => {
      need(u > 0 && Math.max(n, b, u) < 1000000, 'Use a positive unit count and inputs below one million.');
      const k = Math.floor(n / u) + 1;
      return k <= b
        ? 'Counterexample at ' + k + ' bookings. Demand ' + k * u + ' exceeds ' + n + ' units.'
        : 'No violation for 0–' + b + ' bookings at ' + u + ' units each. This checks a bounded model only.';
    },
  },
  {
    name: 'Shi',
    role: 'Enterprise reliability',
    color: '#9ae59d',
    device: 3,
    goal: 'Keep checkout latency and operating costs within agreed budgets.',
    tool: 'Service budget review',
    fields: ['Measured p95 latency (ms)', 'Latency target (ms)', 'Monthly cost (USD)', 'Monthly budget (USD)'],
    checks: [
      'Identify the failure mode and affected tenants',
      'Record fallback and escalation owners',
      'Schedule recovery testing',
    ],
    run: ([a, b, c, d]) =>
      'Latency headroom ' +
      delta(b - a) +
      ' ms · budget remaining $' +
      (d - c).toFixed(2) +
      ' · ' +
      (a <= b && c <= d ? 'within both budgets.' : 'escalate the overrun.'),
  },
  {
    name: 'Tan',
    role: 'Systems & delivery',
    color: '#70c7ff',
    device: 2,
    goal: 'Move a prototype from code review to a controlled release.',
    tool: 'Release readiness',
    fields: ['Required CI checks', 'Passed CI checks', 'Open release blockers'],
    checks: [
      'Review the repository diff and access changes',
      'Validate a staging deployment',
      'Document rollback and post-release monitoring',
    ],
    run: ([n, a, b], checks) => {
      need(n > 0 && a <= n, 'Enter valid check counts.');
      return a === n && !b && checks.every(Boolean)
        ? 'Ready for human release review. No deployment was triggered.'
        : n -
            a +
            ' checks outstanding · ' +
            b +
            ' blockers · ' +
            checks.filter((x) => !x).length +
            ' checklist items open.';
    },
  },
];

export function fellowship({ tour, visit, display, officeActive }) {
  const node = (tag, parent, text = '') => {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  };
  const button = (parent, name, fn) => {
    const b = node('button', parent, name);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  const open = button(tour.querySelector('.bar'), 'Meet AI Fellows', () => meet());
  open.id = 'fellows';
  tour.querySelector('.bar').insertBefore(open, document.getElementById('design3'));
  const modal = node('dialog', tour);
  modal.id = 'fellowship';
  modal.setAttribute('aria-label', 'Retail fellowship');
  const drafts = new Map();
  let selected = -1;
  const start = meeting({ modal, reset, button, node, roster, go, desk, directory });
  const meet = (i = Math.max(selected, 0), product) => start(i, product);
  function reset(title) {
    modal.oninput = null;
    modal.replaceChildren();
    button(modal, 'Close', () => modal.close()).className = 'dismiss';
    node('small', modal, 'PLANET AMERICA   /   RETAIL & TECH EXPO');
    node('h2', modal, title);
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  function directory() {
    reset('Fellowship offices');
    node(
      'p',
      modal,
      'Eight software roles for exhibition operations. Choose an office to use its workbench. Calculations run on this device.',
    );
    const grid = node('div', modal);
    grid.className = 'fellowGrid';
    roster.forEach((r, i) => {
      const b = button(grid, '', () => go(i));
      b.style.borderLeftColor = r.color;
      node('small', b, 'F0' + (i + 1) + '   /   ' + r.tool);
      node('strong', b, r.name + ' Fellow');
      node('span', b, r.role);
    });
  }
  function go(i) {
    selected = i;
    modal.close();
    visit();
  }
  function desk(i) {
    const role = roster[i],
      key = 'dv:frontier:v1:' + role.name;
    reset(role.name + ' Fellow · ' + role.tool);
    node('p', modal, role.goal);
    button(modal, 'Talk to ' + role.name, () => meet(i));
    let data = drafts.get(key);
    try {
      data ??= JSON.parse(localStorage.getItem(key));
    } catch {}
    const field = (label, initial, kind) => {
      const wrap = node('label', modal, label);
      const input = node(kind === 'notes' ? 'textarea' : 'input', wrap);
      if (kind === 'count') {
        input.type = 'number';
        input.min = '0';
        input.step = 'any';
      }
      input.value = initial ?? '';
      return input;
    };
    const brief = field('Business objective', data?.brief ?? role.goal, 'notes');
    const inputs = role.fields.map((name, k) => field(name, data?.inputs?.[k], 'count'));
    const checks = role.checks.map((label, k) => {
      const wrap = node('label', modal),
        c = node('input', wrap);
      c.type = 'checkbox';
      c.checked = !!data?.checks?.[k];
      wrap.append(' ' + label);
      return c;
    });
    const notes = field('Evidence, decision and next owner', data?.notes, 'notes');
    const result = node('output', modal);
    result.setAttribute('aria-live', 'polite');
    const read = () => ({
      brief: brief.value,
      inputs: inputs.map((x) => x.value),
      checks: checks.map((x) => x.checked),
      notes: notes.value,
    });
    function evaluate() {
      const draft = read(),
        values = draft.inputs.map(Number);
      try {
        need(
          draft.inputs.every(Boolean) && values.every((v) => Number.isFinite(v) && v >= 0 && v <= 1e12),
          'Fill in each measurement with a non-negative number.',
        );
        if ([0, 2, 4, 5, 7].includes(i)) need(values.every(Number.isSafeInteger), 'Use whole numbers for counts.');
        result.textContent = role.run(values, draft.checks);
        return true;
      } catch (e) {
        result.textContent = e.message;
        return false;
      }
    }
    const status = node(
      'p',
      modal,
      'Drafts remain in this browser. Avoid personal data and credentials. No messages are sent.',
    );
    modal.oninput = () => {
      drafts.set(key, read());
      result.textContent = '';
      try {
        localStorage.setItem(key, JSON.stringify(read()));
        status.textContent = 'Draft saved on this device.';
      } catch {
        status.textContent = 'Browser storage unavailable. Export to keep this draft.';
      }
    };
    button(modal, 'Run check', evaluate);
    button(modal, 'Export brief', () => {
      if (!evaluate()) return;
      const d = read();
      const body = [
        role.name + ' Fellow · ' + role.role,
        d.brief,
        ...role.fields.map((name, n) => name + ' — ' + d.inputs[n]),
        result.textContent,
        ...role.checks.map((name, n) => (d.checks[n] ? '[x] ' : '[ ] ') + name),
        d.notes,
      ].join('\n\n');
      const a = document.createElement('a');
      a.download = role.name + '-frontier-brief.txt';
      a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain' }));
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });
    button(modal, 'All offices', directory);
  }
  function show(control) {
    const member = roster[selected];
    display(selected);
    const guide = document.getElementById('guide');
    document.getElementById('brand').textContent = member
      ? 'F0' + (selected + 1) + ' · ' + member.name + ' Fellow'
      : 'Planet America · Fellowship offices';
    guide.textContent = member ? member.role + ' · Software role. ' : 'Eight software roles. ';
    control('Talk to ' + (member?.name || 'AI Fellows'), () => meet());
    if (member) control('Workbench', () => desk(selected));
    control('Choose office', directory);
    control('Next office', () => go((selected + 1) % roster.length));
  }
  function fromHash() {
    const i = roster.findIndex((r) => location.hash === '#office-' + r.name.toLowerCase());
    if (location.hash === '#meet') meet();
    else if (i >= 0) go(i);
    else if (location.hash === '#fellows') {
      visit();
      directory();
    } else if (location.hash === '#office') {
      selected = -1;
      visit();
    } else return;
    tour.scrollIntoView();
  }
  addEventListener('hashchange', fromHash);
  return {
    show,
    fromHash,
    meet,
    activate() {
      if (officeActive()) meet();
    },
  };
}
