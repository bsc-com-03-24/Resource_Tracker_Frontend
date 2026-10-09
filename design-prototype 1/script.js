/* =====================================================================
   RESOURCE TRACKER: FRONTEND-ONLY PROTOTYPE
   No backend, no API calls. All "server" behaviour is simulated here with
   mock data, one central state object and localStorage.
   Sections: 1 Config · 2 Mock data · 3 State · 4 Helpers · 5 Icons
   6 Business logic · 7 UI components · 8 Pages · 9 Actions · 10 Init
   ===================================================================== */
'use strict';

/* 1. CONFIG --------------------------------------------------------- */
const PROTOTYPE_MODE = true;            // shows the "Preview as" role switcher
const STORAGE_KEY = 'resourceTracker.prototype.v1';
const ROLE_LABELS = { teamlead: 'Team Lead', manager: 'Line Manager', department: 'Department Manager', director: 'Managing Director' };
const ROLE_KEYS = Object.keys(ROLE_LABELS);
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3, Unassigned: 4 };
const STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];
const MONTHS = [{ key: '2026-07', label: 'Jul' }, { key: '2026-08', label: 'Aug' }, { key: '2026-09', label: 'Sep' }, { key: '2026-10', label: 'Oct' }];
// DEMO AUTHENTICATION ONLY. This is NOT real security. Any password of 4+ characters works.
const DEMO_ACCOUNTS = { 'teamlead@demo.com': 'teamlead', 'manager@demo.com': 'manager', 'department@demo.com': 'department', 'director@demo.com': 'director' };
const DEMO_PASSWORD = 'demo1234';
const LOADING_PAGES = ['dashboard', 'requests', 'history', 'resources', 'activity', 'audit', 'details'];

/* 2. MOCK DATA ------------------------------------------------------ */
const DEPARTMENTS = [
  { id: 'DEP-001', name: 'Engineering' }, { id: 'DEP-002', name: 'Finance' }, { id: 'DEP-003', name: 'Operations' },
  { id: 'DEP-004', name: 'Marketing' }, { id: 'DEP-005', name: 'Human Resources' }
];
const LM_BY_DEPT = { 'DEP-001': 'Grace Phiri', 'DEP-002': 'Ruth Kachingwe', 'DEP-003': 'Samuel Tembo', 'DEP-004': 'Ruth Kachingwe', 'DEP-005': 'Samuel Tembo' };
const TEAMS = [
  { name: 'Development Team', departmentId: 'DEP-001', lineManager: 'Grace Phiri', lead: 'John Banda', members: ['John Banda', 'Mercy Kalua', 'Tadala Moyo', 'Chikondi Banda', 'Yamikani Zulu'] },
  { name: 'QA Team', departmentId: 'DEP-001', lineManager: 'Grace Phiri', lead: 'Esther Nkhoma', members: ['Esther Nkhoma', 'Dalitso Mvula', 'Faith Chirwa'] },
  { name: 'Infrastructure Team', departmentId: 'DEP-001', lineManager: 'Samuel Tembo', lead: 'Wisdom Gondwe', members: ['Wisdom Gondwe', 'Blessings Kamanga', 'Alinafe Jere'] },
  { name: 'Accounts Team', departmentId: 'DEP-002', lineManager: 'Ruth Kachingwe', lead: 'Patrick Msiska', members: ['Patrick Msiska', 'Lucy Ngwira'] },
  { name: 'Logistics Team', departmentId: 'DEP-003', lineManager: 'Samuel Tembo', lead: 'Henry Chilima', members: ['Henry Chilima', 'Joyce Mkandawire', 'Isaac Phiri'] },
  { name: 'Campaign Team', departmentId: 'DEP-004', lineManager: 'Ruth Kachingwe', lead: 'Naomi Banda', members: ['Naomi Banda', 'Kondwani Lungu'] },
  { name: 'Recruitment Team', departmentId: 'DEP-005', lineManager: 'Samuel Tembo', lead: 'Alice Mhango', members: ['Alice Mhango', 'Frank Kumwenda'] }
];

function defaultUsers() {
  return {
    teamlead: { name: 'John Banda', email: 'teamlead@demo.com', position: 'Team Lead, Development', address: 'Area 47, Lilongwe', contact: '+265 999 123 456', password: DEMO_PASSWORD, departmentId: 'DEP-001', team: 'Development Team' },
    manager: { name: 'Grace Phiri', email: 'manager@demo.com', position: 'Line Manager, Engineering', address: 'Area 10, Lilongwe', contact: '+265 888 234 567', password: DEMO_PASSWORD, departmentId: 'DEP-001' },
    department: { name: 'Peter Mwale', email: 'department@demo.com', position: 'Department Manager, Engineering', address: 'Limbe, Blantyre', contact: '+265 991 345 678', password: DEMO_PASSWORD, departmentId: 'DEP-001' },
    director: { name: 'Linda Chirwa', email: 'director@demo.com', position: 'Managing Director', address: 'Sunnyside, Blantyre', contact: '+265 992 456 789', password: DEMO_PASSWORD, departmentId: '' }
  };
}

// Compact seed rows: [id, resource, dept#, manufacturer, price, batch, qty, team, project, date, status, priority, requester, extra]
const SEED_ROWS = [
  ['REQ-001', 'Laptop', 1, 'HP-840', 850000, 'BAT-2026-01', 2, 'Development Team', 'PRJ-001', '2026-10-01', 'Pending', 'High', 'John Banda'],
  ['REQ-002', 'Monitor 27-inch', 1, 'Dell-P2723', 210000, 'BAT-2026-02', 4, 'Development Team', 'PRJ-001', '2026-09-24', 'Rejected', 'Medium', 'John Banda', { feedback: 'The monitor budget for PRJ-001 was already allocated. Please resubmit with an updated cost justification.' }],
  ['REQ-003', 'Network Switch 24-port', 1, 'Cisco-SG350', 480000, 'BAT-2026-03', 2, 'Infrastructure Team', 'PRJ-004', '2026-09-28', 'Approved', 'Critical', 'Wisdom Gondwe'],
  ['REQ-004', 'Test Mobile Devices', 1, 'Samsung-A54', 320000, 'BAT-2026-04', 5, 'QA Team', 'PRJ-002', '2026-10-03', 'Pending', 'Medium', 'Esther Nkhoma'],
  ['REQ-005', 'Office Chairs', 2, 'ErgoPlus-C2', 95000, 'BAT-2026-05', 6, 'Accounts Team', 'PRJ-010', '2026-08-14', 'Approved', 'Low', 'Patrick Msiska', { returned: true }],
  ['REQ-006', 'Receipt Printer', 2, 'Epson-TM20', 140000, 'BAT-2026-06', 3, 'Accounts Team', 'PRJ-010', '2026-09-30', 'Pending', 'High', 'Patrick Msiska'],
  ['REQ-007', 'Delivery Van Tyres', 3, 'Bridgestone-R16', 260000, 'BAT-2026-07', 8, 'Logistics Team', 'PRJ-020', '2026-09-18', 'Approved', 'High', 'Henry Chilima'],
  ['REQ-008', 'Hand-held Scanners', 3, 'Zebra-TC21', 390000, 'BAT-2026-08', 6, 'Logistics Team', 'PRJ-021', '2026-10-02', 'Pending', 'Critical', 'Henry Chilima'],
  ['REQ-009', 'Safety Helmets', 3, '3M-H700', 28000, 'BAT-2026-09', 40, 'Logistics Team', 'PRJ-020', '2026-08-02', 'Approved', 'Medium', 'Joyce Mkandawire', { returned: true }],
  ['REQ-010', 'Projector', 4, 'Epson-EB-X49', 620000, 'BAT-2026-10', 1, 'Campaign Team', 'PRJ-030', '2026-09-10', 'Rejected', 'Low', 'Naomi Banda', { feedback: 'A shared projector is already available in the marketing suite. Please book it instead.' }],
  ['REQ-011', 'DSLR Camera Kit', 4, 'Canon-R50', 1150000, 'BAT-2026-11', 2, 'Campaign Team', 'PRJ-031', '2026-09-05', 'Approved', 'High', 'Naomi Banda'],
  ['REQ-012', 'Banner Stands', 4, 'RollUp-85', 45000, 'BAT-2026-12', 10, 'Campaign Team', 'PRJ-030', '2026-10-04', 'Pending', 'Unassigned', 'Kondwani Lungu'],
  ['REQ-013', 'Desktop Computers', 5, 'Lenovo-M70', 780000, 'BAT-2026-13', 3, 'Recruitment Team', 'PRJ-040', '2026-07-20', 'Approved', 'Medium', 'Alice Mhango', { returned: true }],
  ['REQ-014', 'Interview Tablets', 5, 'iPad-10', 690000, 'BAT-2026-14', 2, 'Recruitment Team', 'PRJ-040', '2026-09-22', 'Pending', 'Low', 'Alice Mhango'],
  ['REQ-015', 'Server Rack', 1, 'APC-NetShelter', 1300000, 'BAT-2026-15', 1, 'Infrastructure Team', 'PRJ-004', '2026-07-28', 'Approved', 'High', 'Wisdom Gondwe', { returned: true }],
  ['REQ-016', 'Keyboards', 1, 'Logitech-K380', 38000, 'BAT-2026-16', 10, 'Development Team', 'PRJ-001', '2026-08-20', 'Cancelled', 'Unassigned', 'John Banda'],
  ['REQ-017', 'UPS Battery Backup', 1, 'APC-BX1100', 175000, 'BAT-2026-17', 3, 'Infrastructure Team', 'PRJ-005', '2026-09-15', 'Approved', 'Medium', 'Wisdom Gondwe'],
  ['REQ-018', 'Laptop Bags', 2, 'Targus-15', 32000, 'BAT-2026-18', 5, 'Accounts Team', 'PRJ-011', '2026-10-05', 'Pending', 'Unassigned', 'Patrick Msiska'],
  ['REQ-019', 'Standing Desks', 1, 'FlexiSpot-E7', 540000, 'BAT-2026-19', 2, 'Development Team', 'PRJ-003', '2026-08-30', 'Approved', 'Medium', 'John Banda'],
  ['REQ-020', 'Webcams', 1, 'Logitech-C920', 85000, 'BAT-2026-20', 4, 'QA Team', 'PRJ-002', '2026-09-02', 'Rejected', 'High', 'Esther Nkhoma', { feedback: 'Webcams are covered by the existing remote-work kit. Please confirm the gap before requesting more.' }]
];

const SEED_RESOURCES = [
  ['RES-001', 'Laptop', 'Computing', 'HP-840', 'BAT-2026-01', 12, 9, 'Grace Phiri'],
  ['RES-002', 'Monitor 27-inch', 'Computing', 'Dell-P2723', 'BAT-2026-02', 20, 14, 'Grace Phiri'],
  ['RES-003', 'Network Switch 24-port', 'Networking', 'Cisco-SG350', 'BAT-2026-03', 6, 6, 'Samuel Tembo'],
  ['RES-004', 'Test Mobile Devices', 'Computing', 'Samsung-A54', 'BAT-2026-04', 8, 3, 'Grace Phiri'],
  ['RES-005', 'Office Chairs', 'Furniture', 'ErgoPlus-C2', 'BAT-2026-05', 30, 22, 'Ruth Kachingwe'],
  ['RES-006', 'Hand-held Scanners', 'Equipment', 'Zebra-TC21', 'BAT-2026-08', 10, 0, 'Samuel Tembo'],
  ['RES-007', 'Safety Helmets', 'Safety', '3M-H700', 'BAT-2026-09', 60, 20, 'Samuel Tembo'],
  ['RES-008', 'Projector', 'Audio-Visual', 'Epson-EB-X49', 'BAT-2026-10', 3, 3, 'Ruth Kachingwe'],
  ['RES-009', 'DSLR Camera Kit', 'Audio-Visual', 'Canon-R50', 'BAT-2026-11', 4, 2, 'Ruth Kachingwe'],
  ['RES-010', 'Server Rack', 'Networking', 'APC-NetShelter', 'BAT-2026-15', 2, 0, 'Samuel Tembo'],
  ['RES-011', 'Delivery Van Tyres', 'Vehicle Parts', 'Bridgestone-R16', 'BAT-2026-07', 16, 8, 'Samuel Tembo'],
  ['RES-012', 'Desktop Computers', 'Computing', 'Lenovo-M70', 'BAT-2026-13', 9, 4, 'Samuel Tembo']
];

const SEED_NOTIFICATIONS = [
  ['manager', 'request', 'New resource request submitted.', 'REQ-001', '2026-10-01T09:10', false],
  ['manager', 'request', 'New resource request submitted.', 'REQ-004', '2026-10-03T09:10', false],
  ['manager', 'request', 'New resource request submitted.', 'REQ-008', '2026-10-02T09:10', false],
  ['manager', 'system', 'Resource returned.', 'REQ-015', '2026-08-06T15:00', true],
  ['teamlead', 'rejection', 'Request REQ-002 rejected.', 'REQ-002', '2026-09-25T11:00', false],
  ['teamlead', 'rejection', 'Line Manager provided feedback.', 'REQ-002', '2026-09-25T11:01', false],
  ['teamlead', 'approval', 'Request REQ-019 approved.', 'REQ-019', '2026-08-31T11:00', true],
  ['department', 'approval', 'Request REQ-003 approved.', 'REQ-003', '2026-09-29T11:00', false],
  ['department', 'system', 'Resource returned.', 'REQ-015', '2026-08-06T15:00', true],
  ['director', 'approval', 'Request REQ-011 approved.', 'REQ-011', '2026-09-06T11:00', false],
  ['director', 'system', 'Resource returned.', 'REQ-013', '2026-07-29T15:00', true]
];

/* 3. STATE ---------------------------------------------------------- */
const appState = {
  currentUser: null, currentRole: null, currentPage: 'landing', pageParams: {},
  requests: [], resources: [], notifications: [], auditTrail: [],
  settings: { theme: 'light', notify: { request: true, approval: true, rejection: true, system: true } },
  filters: {}, users: defaultUsers(), draft: null,
  ui: { loading: false, error: false, drawerOpen: false, notifTab: 'all' }
};

/* 4. HELPERS -------------------------------------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n, l = 2) => String(n).padStart(l, '0');
const money = n => 'MWK ' + Number(n || 0).toLocaleString('en-US');
const sum = (list, fn) => list.reduce((t, x) => t + fn(x), 0);
const initials = name => String(name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
const firstName = name => String(name || '').split(' ')[0];
function toLocalISO(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
const nowISO = () => toLocalISO(new Date());
const todayStr = () => nowISO().slice(0, 10);
function parseDate(s) { return new Date(String(s).length === 10 ? s + 'T00:00' : s); }
const fmtDate = s => s ? parseDate(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
const fmtTime = s => s ? parseDate(s).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
const fmtDateTime = s => s ? `${fmtDate(s)}, ${fmtTime(s)}` : '-';
let uidCounter = 0;
const uid = () => Date.now().toString(36) + (uidCounter++).toString(36);
const getRequest = id => appState.requests.find(r => r.id === id);
const isValidEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
function isValidDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00');
  return !isNaN(d) && toLocalISO(d).slice(0, 10) === v && d.getFullYear() >= 2020 && d.getFullYear() <= 2100;
}
function relDate(dateStr, dayOffset, h, m) { const d = parseDate(dateStr); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return toLocalISO(d); }

/* 5. ICONS (inline SVG, feather-style) ------------------------------ */
const ICONS = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v9"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  checkCircle: '<circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/>',
  xCircle: '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="M4.9 4.9l14.2 14.2"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.9 17.9A10.9 10.9 0 0 1 12 20C5 20 1 12 1 12a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  chevUp2: '<path d="M7 11l5-5 5 5M7 18l5-5 5 5"/>',
  chevUp: '<path d="M6 15l6-6 6 6"/>',
  chevDown: '<path d="M6 9l6 6 6-6"/>',
  minus: '<path d="M5 12h14"/>',
  arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  building: '<path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  trendUp: '<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
  trendDown: '<path d="M23 18l-9.5-9.5-5 5L1 6"/><path d="M17 18h6v-6"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
  wallet: '<path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 1 0-4h14M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>'
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

/* 6. BUSINESS LOGIC (simulated "backend") ---------------------------- */
function buildSeedRequest(row) {
  const [id, resourceName, dep, manufacturerLabel, pricing, batchNumber, quantity, requestingTeam, projectId, date, status, priority, requester, extra = {}] = row;
  const d = DEPARTMENTS[dep - 1];
  const lm = LM_BY_DEPT[d.id];
  const r = { id, resourceName, departmentId: d.id, departmentName: d.name, manufacturerLabel, pricing, batchNumber, quantity, requestingTeam, projectId, date, status, priority, requester, feedback: extra.feedback || '', returned: !!extra.returned, decidedBy: '', timeline: [] };
  const ev = (step, actor, role, ts) => r.timeline.push({ step, actor, role, ts });
  ev('Created', requester, 'teamlead', relDate(date, 0, 9, 0));
  ev('Submitted', requester, 'teamlead', relDate(date, 0, 9, 10));
  if (status === 'Cancelled') { ev('Cancelled', requester, 'teamlead', relDate(date, 1, 14, 0)); return r; }
  if (priority !== 'Unassigned' || status !== 'Pending') {
    ev('Reviewed', lm, 'manager', relDate(date, 1, 10, 0));
    if (priority !== 'Unassigned') ev('Prioritized', lm, 'manager', relDate(date, 1, 10, 20));
  }
  if (status === 'Approved' || status === 'Rejected') { r.decidedBy = lm; ev(status, lm, 'manager', relDate(date, 1, 11, 0)); }
  if (r.returned) ev('Returned', requester, 'teamlead', relDate(date, 9, 15, 0));
  return r;
}
const STEP_ACTION = { Created: 'Request created', Submitted: 'Request submitted', Reviewed: 'Request reviewed', Prioritized: 'Priority changed', Approved: 'Request approved', Rejected: 'Request rejected', Cancelled: 'Request cancelled', Returned: 'Resource returned' };

function seedAll() {
  appState.requests = SEED_ROWS.map(buildSeedRequest);
  appState.resources = SEED_RESOURCES.map(([id, name, type, manufacturer, batch, total, inUse, vendor]) => ({ id, name, type, manufacturer, batch, total, inUse, vendor }));
  appState.notifications = SEED_NOTIFICATIONS.map(([role, type, text, requestId, time, read], i) => ({ id: 'NTF-S' + (i + 1), role, type, text, requestId, time, read }));
  const events = [];
  appState.requests.forEach(r => r.timeline.forEach(e => {
    events.push({ user: e.actor, role: e.role, action: STEP_ACTION[e.step], requestId: r.id, timestamp: e.ts, details: `${r.resourceName} × ${r.quantity} (${r.requestingTeam})` });
    if (e.step === 'Rejected') events.push({ user: e.actor, role: e.role, action: 'Feedback added', requestId: r.id, timestamp: e.ts, details: r.feedback });
  }));
  events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  appState.auditTrail = events.map((e, i) => ({ id: 'AUD-' + pad(i + 1, 4), ...e }));
  appState.users = defaultUsers(); appState.draft = null; appState.filters = {};
  appState.settings = { theme: 'light', notify: { request: true, approval: true, rejection: true, system: true } };
}

function save() {
  try {
    const { requests, resources, notifications, auditTrail, settings, users, draft } = appState;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ requests, resources, notifications, auditTrail, settings, users, draft, session: appState.currentRole }));
  } catch (e) { /* storage unavailable: prototype still works in memory */ }
}
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!d.requests || !d.resources) return false;
    Object.assign(appState, { requests: d.requests, resources: d.resources, notifications: d.notifications || [], auditTrail: d.auditTrail || [], settings: d.settings || appState.settings, users: d.users || defaultUsers(), draft: d.draft || null });
    if (d.session && appState.users[d.session]) { appState.currentRole = d.session; appState.currentUser = appState.users[d.session]; }
    return true;
  } catch (e) { return false; }
}

const actorName = () => appState.currentUser ? appState.currentUser.name : 'System';
function addEvent(req, step) { req.timeline.push({ step, actor: actorName(), role: appState.currentRole, ts: nowISO() }); }
function logAudit(action, requestId, details) {
  appState.auditTrail.push({ id: 'AUD-' + pad(appState.auditTrail.length + 1, 4), user: actorName(), role: appState.currentRole, action, requestId: requestId || '', timestamp: nowISO(), details: details || '' });
}
function notify(roles, type, text, requestId) {
  roles.forEach(role => appState.notifications.push({ id: 'NTF-' + uid(), role, type, text, requestId: requestId || '', time: nowISO(), read: false }));
}
function nextRequestId() {
  const max = Math.max(0, ...appState.requests.map(r => parseInt(r.id.replace(/\D/g, ''), 10) || 0));
  return 'REQ-' + pad(max + 1, 3);
}

/* Role-based data scope: what each role is allowed to see */
function scopedRequests() {
  const u = appState.currentUser, role = appState.currentRole, all = appState.requests;
  if (role === 'teamlead') return all.filter(r => r.requestingTeam === u.team);
  if (role === 'department') return all.filter(r => r.departmentId === u.departmentId);
  return all.slice();
}
const countStatus = (list, s) => list.filter(r => r.status === s).length;
function sortRequests(list, priorityFirst) {
  return list.slice().sort((a, b) => {
    if (priorityFirst) {
      const pa = a.status === 'Pending' ? 0 : 1, pb = b.status === 'Pending' ? 0 : 1;
      if (pa !== pb) return pa - pb;
      if (pa === 0 && PRIORITY_RANK[a.priority] !== PRIORITY_RANK[b.priority]) return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    }
    return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
  });
}
function getFilters(key) { if (!appState.filters[key]) appState.filters[key] = { q: '', status: '', priority: '', team: '', department: '', date: '', type: '', action: '' }; return appState.filters[key]; }
function filterRequests(list, f) {
  const q = f.q.trim().toLowerCase();
  return list.filter(r =>
    (!q || [r.resourceName, r.id, r.requestingTeam, r.departmentId, r.departmentName, r.projectId].some(v => String(v).toLowerCase().includes(q))) &&
    (!f.status || r.status === f.status) && (!f.priority || r.priority === f.priority) &&
    (!f.team || r.requestingTeam === f.team) && (!f.department || r.departmentId === f.department) && (!f.date || r.date >= f.date));
}
const resStatus = r => (r.inUse > 0 ? 'In Use' : 'Not In Use');

/* Duplicate detection: same resource + manufacturer + batch + team + project */
function findDuplicate(v, ignoreId) {
  const n = s => String(s).trim().toLowerCase();
  return appState.requests.find(r => r.id !== ignoreId && r.status !== 'Cancelled' && n(r.resourceName) === n(v.resourceName) && n(r.manufacturerLabel) === n(v.manufacturerLabel) && n(r.batchNumber) === n(v.batchNumber) && n(r.requestingTeam) === n(v.requestingTeam) && n(r.projectId) === n(v.projectId));
}
/* Inventory simulation: approving takes stock, returning gives it back */
function applyInventory(req, direction) {
  let res = appState.resources.find(x => x.name.toLowerCase() === req.resourceName.toLowerCase());
  if (!res) {
    if (direction < 0) return;
    res = { id: 'RES-' + pad(appState.resources.length + 1, 3), name: req.resourceName, type: 'General', manufacturer: req.manufacturerLabel, batch: req.batchNumber, total: 0, inUse: 0, vendor: req.decidedBy || actorName() };
    appState.resources.push(res);
  }
  if (direction > 0) { res.inUse += req.quantity; res.total = Math.max(res.total, res.inUse); } else { res.inUse = Math.max(0, res.inUse - req.quantity); }
}

function spendingByDept(requests = appState.requests) {
  return DEPARTMENTS.map(d => {
    const all = requests.filter(r => r.departmentId === d.id);
    const approved = all.filter(r => r.status === 'Approved');
    const monthly = MONTHS.map(m => sum(approved.filter(r => r.date.startsWith(m.key)), r => r.pricing * r.quantity));
    const prev = monthly[0] + monthly[1], cur = monthly[2] + monthly[3];
    let trend;
    if (!prev && !cur) trend = { dir: 'flat', label: 'No spend', icon: 'minus' };
    else if (!prev) trend = { dir: 'up', label: 'New spend', icon: 'trendUp' };
    else { const pct = Math.round((cur - prev) / prev * 100); trend = pct > 0 ? { dir: 'up', label: `Up ${pct}%`, icon: 'trendUp' } : pct < 0 ? { dir: 'down', label: `Down ${Math.abs(pct)}%`, icon: 'trendDown' } : { dir: 'flat', label: 'Flat', icon: 'minus' }; }
    return { ...d, total: sum(monthly, x => x), count: all.length, monthly, trend };
  });
}

/* 7. UI COMPONENTS (reusable render functions) ---------------------- */
const STATUS_META = { Pending: { icon: 'clock', cls: 'pending' }, Approved: { icon: 'checkCircle', cls: 'approved' }, Rejected: { icon: 'xCircle', cls: 'rejected' }, Cancelled: { icon: 'ban', cls: 'cancelled' } };
const PRIORITY_META = { Critical: { icon: 'chevUp2', cls: 'critical' }, High: { icon: 'chevUp', cls: 'high' }, Medium: { icon: 'minus', cls: 'medium' }, Low: { icon: 'chevDown', cls: 'low' }, Unassigned: { icon: 'minus', cls: 'unassigned' } };
const renderStatusBadge = s => `<span class="badge badge-${STATUS_META[s].cls}">${icon(STATUS_META[s].icon)}${esc(s)}</span>`;
const renderPriorityBadge = p => `<span class="badge badge-${PRIORITY_META[p].cls}">${icon(PRIORITY_META[p].icon)}${p === 'Unassigned' ? 'Priority not set' : esc(p)}</span>`;
const renderResourceStatusBadge = r => resStatus(r) === 'In Use' ? `<span class="badge badge-inuse">${icon('activity')}In Use</span>` : `<span class="badge badge-notinuse">${icon('check')}Not In Use</span>`;

function renderStatCard({ label, value, iconName, small, accent }) {
  return `<div class="stat-card ${accent ? 'accent' : ''}"><div class="stat-top"><span>${esc(label)}</span>${icon(iconName)}</div><div class="stat-value ${small ? 'small' : ''}">${esc(value)}</div></div>`;
}
function renderEmptyState(title, text, actionHtml = '') { return `<div class="state" role="status">${icon('search')}<h2>${esc(title)}</h2><p>${esc(text || '')}</p>${actionHtml}</div>`; }
function renderErrorState() { return `<div class="state" role="alert">${icon('alert')}<h2>Something went wrong. Please try again.</h2><p>This is a simulated error state for the prototype.</p><button class="btn btn-primary" data-action="retry">Try again</button></div>`; }
function renderLoadingState() {
  return `<div class="page" aria-busy="true" aria-label="Loading"><div class="skeleton sk-line" style="width:40%"></div><div class="stat-grid">${'<div class="skeleton sk-stat"></div>'.repeat(4)}</div><div class="card-grid">${'<div class="skeleton sk-card"></div>'.repeat(4)}</div></div>`;
}
function renderAlert(type, text) { const ic = { warning: 'alert', info: 'info', error: 'xCircle', success: 'checkCircle' }[type]; return `<div class="alert alert-${type}" role="${type === 'error' ? 'alert' : 'status'}">${icon(ic)}<div>${text}</div></div>`; }
const pageHeading = (title, sub, actions = '') => `<div class="page-head-row"><div class="page-head"><h1 class="page-title">${esc(title)}</h1>${sub ? `<p class="meta">${sub}</p>` : ''}</div>${actions}</div>`;

function renderField({ id, label, type = 'text', value = '', required = true, placeholder = '', hint = '', options = null, readonly = false, full = false, rows }) {
  const desc = `${hint ? `hint-${id} ` : ''}err-${id}`;
  let control;
  if (options) control = `<select id="${id}" name="${id}" aria-describedby="${desc}" ${required ? 'aria-required="true"' : ''}>${options.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
  else if (type === 'textarea') control = `<textarea id="${id}" name="${id}" rows="${rows || 4}" placeholder="${esc(placeholder)}" aria-describedby="${desc}" ${required ? 'aria-required="true"' : ''}>${esc(value)}</textarea>`;
  else control = `<input id="${id}" name="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" aria-describedby="${desc}" ${required ? 'aria-required="true"' : ''} ${readonly ? 'readonly' : ''} ${type === 'number' ? 'step="any" inputmode="decimal"' : ''}>`;
  return `<div class="field ${full ? 'field-full' : ''}" data-field><label for="${id}">${esc(label)}${required ? '<span class="req" aria-hidden="true">*</span>' : ''}</label>${control}${hint ? `<div class="helper" id="hint-${id}">${esc(hint)}</div>` : ''}<div class="field-error" id="err-${id}" role="alert"></div></div>`;
}
function setFieldError(id, msg) {
  const input = document.getElementById(id), err = document.getElementById('err-' + id);
  if (err) err.textContent = msg || '';
  if (input) { input.classList.toggle('invalid', !!msg); input.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
}
function showErrors(errors, ids) {
  ids.forEach(id => setFieldError(id, errors[id] || ''));
  const first = ids.find(id => errors[id]);
  if (first) document.getElementById(first).focus();
  return !first;
}

function renderRequestCard(r, { rank } = {}) {
  const role = appState.currentRole, own = role === 'teamlead' && r.requestingTeam === appState.currentUser.team;
  const btn = (act, label, cls = 'btn-secondary', extra = '') => `<button class="btn btn-sm ${cls}" data-action="${act}" data-id="${r.id}" ${extra}>${label}</button>`;
  let actions = '';
  if (role === 'manager' && r.status === 'Pending') actions = btn('open-details', `${icon('file')} Review Request`, 'btn-primary');
  else actions = btn('open-details', `${icon('eye')} View Details`, 'btn-secondary');
  if (own && r.status === 'Pending') actions += btn('edit-request', `${icon('edit')} Edit`, 'btn-ghost') + btn('cancel-request', `${icon('ban')} Cancel`, 'btn-ghost');
  if (own && r.status === 'Rejected') actions += btn('open-details', `${icon('alert')} View Feedback`, 'btn-ghost');
  return `<article class="card request-card" aria-label="Request ${r.id}">
    <div class="rc-head"><div class="inline-note">${rank ? `<span class="rank" aria-label="Rank ${rank}">${rank}</span>` : ''}<span class="req-id">${r.id}</span></div><div class="badges">${renderPriorityBadge(r.priority)}${renderStatusBadge(r.status)}</div></div>
    <h3 class="card-title" style="margin-top:8px">${esc(r.resourceName)}</h3>
    <dl class="meta-grid"><div><dt>Quantity</dt><dd>${r.quantity}</dd></div><div><dt>Date</dt><dd>${fmtDate(r.date)}</dd></div><div><dt>Team</dt><dd>${esc(r.requestingTeam)}</dd></div></dl>
    <div class="rc-actions">${actions}</div></article>`;
}
function renderResourceCard(res) {
  return `<article class="card" aria-label="${esc(res.name)}"><div class="rc-head"><span class="req-id">${res.id}</span>${renderResourceStatusBadge(res)}</div>
    <h3 class="card-title" style="margin-top:8px">${esc(res.name)}</h3><p class="meta">${esc(res.type)}</p>
    <dl class="meta-grid"><div><dt>Manufacturer</dt><dd>${esc(res.manufacturer)}</dd></div><div><dt>Batch</dt><dd>${esc(res.batch)}</dd></div><div><dt>Available</dt><dd>${res.total - res.inUse} of ${res.total}</dd></div><div><dt>Vendor / Line Manager</dt><dd>${esc(res.vendor)}</dd></div></dl>
    <div class="rc-actions"><button class="btn btn-sm btn-secondary" data-action="resource-details" data-id="${res.id}">${icon('eye')} Resource Details</button></div></article>`;
}
const NOTIF_ICON = { request: 'send', approval: 'checkCircle', rejection: 'xCircle', system: 'info' };
function renderNotification(n) {
  return `<li class="notif ${n.read ? '' : 'unread'}"><span class="notif-icon">${icon(NOTIF_ICON[n.type])}</span><div class="notif-body">
    <div class="notif-text">${esc(n.text)} ${n.read ? '' : '<span class="unread-tag">Unread</span>'}</div>
    <div class="meta">${n.requestId ? esc(n.requestId) + ' · ' : ''}${fmtDateTime(n.time)}</div>
    <div class="notif-actions">${n.requestId ? `<button class="btn btn-sm btn-secondary" data-action="notif-open" data-id="${n.id}">View request</button>` : ''}${n.read ? '' : `<button class="btn btn-sm btn-ghost" data-action="notif-read" data-id="${n.id}">${icon('check')} Mark as read</button>`}</div></div></li>`;
}
function renderRequestTimeline(r) {
  const last = step => [...r.timeline].reverse().find(e => e.step === step);
  const decision = last('Approved') || last('Rejected') || last('Cancelled');
  const steps = [
    { label: 'Created', e: last('Created') }, { label: 'Submitted', e: last('Submitted') }, { label: 'Reviewed', e: last('Reviewed') }, { label: 'Prioritized', e: last('Prioritized') },
    { label: decision ? decision.step : 'Approved / Rejected', e: decision, bad: decision && decision.step !== 'Approved' },
    { label: 'Returned', e: last('Returned'), na: r.status !== 'Approved' }
  ];
  return `<ol class="timeline" aria-label="Request lifecycle">${steps.map(s => `<li class="tl-step ${s.e ? 'done' : ''} ${s.bad ? 'bad' : ''} ${!s.e && s.na ? 'na' : ''}"><span class="tl-dot">${icon(s.e ? (s.bad ? 'x' : 'check') : 'minus')}</span><div><div><span class="tl-title">${s.label}</span><span class="tl-state">${s.e ? 'Completed' : s.na ? 'Not applicable' : 'Pending'}</span></div><div class="meta">${s.e ? `${esc(s.e.actor)} · ${fmtDateTime(s.e.ts)}` : 'Waiting'}</div></div></li>`).join('')}</ol>`;
}
function renderAuditTrail(entries) {
  if (!entries.length) return renderEmptyState('No audit records found.', 'Try clearing the filters.');
  const shown = entries.slice(0, 100);
  return `<div class="table-wrap"><table class="rt-table"><thead><tr><th>Time</th><th>User</th><th>Role</th><th>Action</th><th>Request</th><th>Details</th></tr></thead><tbody>${shown.map(a => `<tr>
    <td data-label="Time">${fmtDateTime(a.timestamp)}</td><td data-label="User" class="td-main">${esc(a.user)}</td><td data-label="Role">${esc(ROLE_LABELS[a.role] || a.role)}</td><td data-label="Action"><strong>${esc(a.action)}</strong></td>
    <td data-label="Request">${a.requestId && getRequest(a.requestId) ? `<button class="link-row" data-action="open-details" data-id="${a.requestId}">${a.requestId}</button>` : esc(a.requestId || '-')}</td><td data-label="Details">${esc(a.details || '-')}</td></tr>`).join('')}</tbody></table></div>${entries.length > 100 ? `<p class="meta">Showing the newest 100 of ${entries.length} records.</p>` : ''}`;
}

/* Filter bar (search + selects). Selects scroll horizontally on mobile. */
function renderFilterBar(key, names, placeholder) {
  const f = getFilters(key);
  const teams = [...new Set(scopedRequests().map(r => r.requestingTeam))].sort();
  const sel = (name, label, opts) => `<select data-filter="${name}" aria-label="Filter by ${label}"><option value="">${label}</option>${opts.map(o => { const v = typeof o === 'string' ? o : o.value, l = typeof o === 'string' ? o : o.label; return `<option value="${esc(v)}" ${f[name] === v ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
  const controls = {
    status: () => sel('status', 'Status', STATUSES), priority: () => sel('priority', 'Priority', [...PRIORITIES, 'Unassigned']),
    team: () => sel('team', 'Team', teams), department: () => sel('department', 'Department', DEPARTMENTS.map(d => ({ value: d.id, label: `${d.id} · ${d.name}` }))),
    date: () => `<input type="date" data-filter="date" aria-label="Date from (on or after)" title="Date on or after" value="${esc(f.date)}">`,
    rstatus: () => sel('status', 'Status', ['In Use', 'Not In Use']), type: () => sel('type', 'Type', [...new Set(appState.resources.map(r => r.type))].sort()),
    action: () => sel('action', 'Action', [...new Set(appState.auditTrail.map(a => a.action))].sort())
  };
  return `<div class="filter-bar" data-filter-key="${key}"><div class="search-field">${icon('search')}<input type="search" data-filter="q" aria-label="Search" placeholder="${esc(placeholder)}" value="${esc(f.q)}"></div>
    <div class="filter-scroll">${names.map(n => controls[n]()).join('')}<button class="btn btn-ghost btn-sm" data-action="clear-filters" data-key="${key}">${icon('x')} Clear Filters</button></div></div>`;
}

/* Modal: title, description, content, primary + secondary action, close button */
function renderModal({ title, description, content, primaryLabel, secondaryLabel, danger, wide, hidePrimary }) {
  return `<div class="modal-backdrop" data-action="modal-backdrop"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-head"><h2 class="modal-title" id="modal-title">${esc(title)}</h2><button class="icon-btn" data-action="modal-close" aria-label="Close dialog">${icon('x')}</button></div>
    ${description ? `<p class="modal-desc">${description}</p>` : ''}<div class="modal-body">${content || ''}</div>
    <div class="modal-foot">${secondaryLabel ? `<button class="btn btn-secondary" data-action="modal-secondary">${esc(secondaryLabel)}</button>` : ''}${hidePrimary ? '' : `<button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="modal-primary">${esc(primaryLabel || 'OK')}</button>`}</div></div></div>`;
}
let modalCtx = null;
function openModal(opts) {
  modalCtx = { opts, opener: document.activeElement };
  $('#modal-root').innerHTML = renderModal(opts);
  document.body.classList.add('modal-open');
  const target = $('#modal-root input, #modal-root textarea, #modal-root select') || $('#modal-root .modal-foot .btn-primary, #modal-root .modal-foot .btn-danger') || $('#modal-root .icon-btn');
  if (target) target.focus();
}
function closeModal() {
  $('#modal-root').innerHTML = ''; document.body.classList.remove('modal-open');
  if (modalCtx && modalCtx.opener && document.contains(modalCtx.opener)) modalCtx.opener.focus();
  modalCtx = null;
}
function showToast(type, msg) {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`; el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `${icon({ success: 'checkCircle', error: 'xCircle', warning: 'alert' }[type] || 'info')}<span>${esc(msg)}</span>`;
  $('#toast-root').appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

/* Navigation chrome */
function navItemsFor(role) {
  const mid = {
    teamlead: [{ page: 'requests', label: 'My Requests', icon: 'list' }, { page: 'create', label: 'Create Request', icon: 'plus' }],
    manager: [{ page: 'requests', label: 'Review Requests', icon: 'list' }, { page: 'history', label: 'Request History', icon: 'history' }],
    department: [{ page: 'requests', label: 'Department Requests', icon: 'list' }, { page: 'activity', label: 'Department Activity', icon: 'activity' }],
    director: [{ page: 'requests', label: 'All Requests', icon: 'list' }]
  }[role];
  return [{ page: 'dashboard', label: 'Dashboard', icon: 'home' }, ...mid, { page: 'resources', label: 'Resources', icon: 'box' }, { page: 'notifications', label: 'Notifications', icon: 'bell' }, { page: 'audit', label: 'Audit Trail', icon: 'shield' }, { page: 'profile', label: 'My Profile', icon: 'user' }, { page: 'settings', label: 'Settings', icon: 'settings' }];
}
const activePage = () => (appState.currentPage === 'details' ? 'requests' : appState.currentPage);
function visibleNotifications() { const s = appState.settings.notify; return appState.notifications.filter(n => n.role === appState.currentRole && s[n.type] !== false).sort((a, b) => b.time.localeCompare(a.time)); }
const unreadCount = () => visibleNotifications().filter(n => !n.read).length;
function navButton(i) {
  const cur = activePage() === i.page ? 'aria-current="page"' : '';
  const badge = i.page === 'notifications' && unreadCount() ? `<span class="badge-count" aria-label="${unreadCount()} unread">${unreadCount()}</span>` : '';
  return `<button class="nav-item" data-action="nav" data-page="${i.page}" ${cur}>${icon(i.icon)}<span>${i.label}</span>${badge}</button>`;
}
const brandHtml = () => `<div class="brand"><span class="brand-mark">${icon('box')}</span><span>Resource Tracker</span></div>`;
function sideUser() { const u = appState.currentUser; return `<div class="side-user"><span class="avatar">${initials(u.name)}</span><div><strong>${esc(u.name)}</strong><small>${ROLE_LABELS[appState.currentRole]}</small></div></div>`; }
function renderSidebar() {
  return `<aside class="sidebar" aria-label="Sidebar">${brandHtml()}${sideUser()}<nav aria-label="Main" class="nav-list">${navItemsFor(appState.currentRole).map(navButton).join('')}</nav><div class="side-foot"><button class="nav-item" data-action="logout">${icon('logout')}<span>Logout</span></button></div></aside>`;
}
function renderDrawer() {
  if (!appState.ui.drawerOpen) return '';
  const secondary = navItemsFor(appState.currentRole).filter(i => !['dashboard', 'resources', 'notifications', 'profile'].includes(i.page));
  return `<div class="drawer-backdrop" data-action="close-drawer"></div><div class="drawer" role="dialog" aria-modal="true" aria-label="Menu"><div class="drawer-head">${brandHtml()}<button class="icon-btn" data-action="close-drawer" aria-label="Close menu">${icon('x')}</button></div>${sideUser()}<nav aria-label="More" class="nav-list">${secondary.map(navButton).join('')}</nav><div class="side-foot"><button class="nav-item" data-action="logout">${icon('logout')}<span>Logout</span></button></div></div>`;
}
function renderMobileNavigation() {
  const items = [{ page: 'dashboard', label: 'Dashboard', icon: 'home' }, { page: 'resources', label: 'Resources', icon: 'box' }, { page: 'notifications', label: 'Alerts', icon: 'bell' }, { page: 'profile', label: 'Profile', icon: 'user' }];
  return `<nav class="bottom-nav mobile-only" aria-label="Primary">${items.map(i => `<button data-action="nav" data-page="${i.page}" ${activePage() === i.page ? 'aria-current="page"' : ''}>${icon(i.icon)}<span>${i.label}</span>${i.page === 'notifications' && unreadCount() ? `<span class="badge-count" aria-label="${unreadCount()} unread">${unreadCount()}</span>` : ''}</button>`).join('')}</nav>`;
}
function renderHeader() {
  const u = appState.currentUser, n = unreadCount();
  return `<header class="app-header"><button class="icon-btn mobile-only" data-action="toggle-drawer" aria-label="Open menu">${icon('menu')}</button><span class="mobile-only">${brandHtml()}</span><span class="desktop-only meta">${ROLE_LABELS[appState.currentRole]} · ${esc(u.departmentId ? (DEPARTMENTS.find(d => d.id === u.departmentId) || {}).name || '' : 'Organization')}</span><span class="header-spacer"></span>
    <button class="icon-btn" data-action="nav" data-page="notifications" aria-label="Notifications${n ? `, ${n} unread` : ''}">${icon('bell')}${n ? `<span class="badge-count">${n}</span>` : ''}</button>
    <button class="header-user btn btn-ghost" data-action="nav" data-page="profile" aria-label="My profile"><span class="avatar">${initials(u.name)}</span><span>${esc(u.name)}</span></button></header>`;
}
function renderRoleSwitcher() {
  if (!PROTOTYPE_MODE) return '';
  return `<div class="proto-bar"><span class="tag">PROTOTYPE</span><label for="role-switcher">Preview as:</label><select id="role-switcher" data-change="role-switch">${ROLE_KEYS.map(k => `<option value="${k}" ${k === appState.currentRole ? 'selected' : ''}>${ROLE_LABELS[k]}</option>`).join('')}</select></div>`;
}

/* Charts (CSS + vanilla JS, no libraries) */
function renderDonut(list) {
  const counts = STATUSES.map(s => countStatus(list, s)), total = sum(counts, x => x);
  let acc = 0;
  const grad = total ? STATUSES.map((s, i) => { const a = acc; acc += counts[i] / total * 100; return `var(--chart-${s.toLowerCase()}) ${a}% ${acc}%`; }).join(', ') : 'var(--surface-2) 0 100%';
  return `<div class="donut-wrap"><div class="donut" role="img" aria-label="Requests by status: ${STATUSES.map((s, i) => `${s} ${counts[i]}`).join(', ')}" style="background:conic-gradient(${grad})"><div class="donut-hole"><strong>${total}</strong><span>requests</span></div></div>
    <ul class="legend">${STATUSES.map((s, i) => `<li><span class="dot dot-${s.toLowerCase()}"></span>${icon(STATUS_META[s].icon)} ${s}<b>${counts[i]}</b></li>`).join('')}</ul></div>`;
}
function renderStackBar(list) {
  const total = list.length || 1;
  return `<div class="stack-bar" role="img" aria-label="Status distribution">${STATUSES.map(s => `<span class="dot-${s.toLowerCase()}" style="--w:${countStatus(list, s) / total * 100}%"></span>`).join('')}</div>`;
}
function renderHBars(rows) {
  const max = Math.max(1, ...rows.map(r => r.total));
  return `<div class="hbar">${rows.map(r => `<div class="hbar-row"><div class="hbar-label"><span>${esc(r.name)}</span><span>${money(r.total)}</span></div><div class="hbar-track"><div class="hbar-fill" style="--w:${r.total / max * 100}%"></div></div></div>`).join('')}</div>`;
}
function renderMonthlyBars(depts) {
  const totals = MONTHS.map((m, i) => sum(depts, d => d.monthly[i])), max = Math.max(1, ...totals);
  return `<div class="vbars" role="img" aria-label="Monthly spending: ${MONTHS.map((m, i) => `${m.label} ${money(totals[i])}`).join(', ')}">${MONTHS.map((m, i) => `<div class="vbar ${i === MONTHS.length - 1 ? 'current' : ''}"><span>${totals[i] ? (totals[i] / 1e6).toFixed(1) + 'M' : '0'}</span><div class="vbar-col" style="--h:${totals[i] / max * 80}%"></div><span>${m.label}</span></div>`).join('')}</div>`;
}

/* 8. PAGES ---------------------------------------------------------- */
function renderLanding() {
  const steps = [['Request', 'send'], ['Review', 'eye'], ['Prioritize', 'chevUp2'], ['Approve / Reject', 'checkCircle'], ['Track', 'activity']];
  const roles = [['teamlead', 'Create, edit and track requests for your team.', 'users'], ['manager', 'Prioritise, approve or reject with clear feedback.', 'star'], ['department', 'Watch teams and activity across your department.', 'building'], ['director', 'Read-only view of requests and spending.', 'wallet']];
  return `<div class="landing"><header class="landing-header">${brandHtml()}<button class="btn btn-primary btn-sm" data-action="nav" data-page="login">Login</button></header>
    <section class="hero"><div class="hero-inner"><div><h1>Every resource request, <span>one clear path.</span></h1><p>Resource Tracker replaces scattered requests with one place to create, review, approve and follow resources from request to return.</p>
      <div class="hero-actions" style="margin-top:20px"><button class="btn btn-primary btn-lg" data-action="nav" data-page="login">Login</button><button class="btn btn-secondary btn-lg" data-action="nav" data-page="login">Get Started</button></div></div>
      <div class="card" style="color:var(--text)"><h2 class="section-title">Status at a glance</h2><div style="margin-top:12px">${renderDonut(appState.requests)}</div></div></div></section>
    <section class="section" aria-labelledby="life"><h2 class="section-title" id="life">How a request moves</h2><ol class="lifecycle">${steps.map((s, i) => `<li class="life-step"><span class="num">${icon(s[1])}</span><div><div class="meta">Step ${i + 1}</div><strong>${s[0]}</strong></div></li>`).join('')}</ol></section>
    <section class="section" aria-labelledby="who"><h2 class="section-title" id="who">Built for four roles</h2><div class="role-cards">${roles.map(([k, t, ic]) => `<div class="card"><span class="notif-icon">${icon(ic)}</span><h3 class="card-title" style="margin-top:10px">${ROLE_LABELS[k]}</h3><p class="meta" style="margin:6px 0 12px">${t}</p>${PROTOTYPE_MODE ? `<button class="btn btn-secondary btn-sm btn-block" data-action="quick-login" data-role="${k}">Preview as ${ROLE_LABELS[k]}</button>` : ''}</div>`).join('')}</div></section>
    <footer class="landing-foot">Frontend prototype · demo data only · no backend</footer></div>`;
}
function renderLogin() {
  return `<div class="auth"><div class="auth-brand">${brandHtml()}<h1 class="page-title" style="color:#fff;margin-top:24px">Welcome back</h1><p>Sign in to create, review and track resource requests.</p><button class="btn btn-ghost btn-sm" style="color:#fff;margin-top:16px;align-self:flex-start" data-action="nav" data-page="landing">${icon('arrowLeft')} Back to home</button></div>
    <div class="auth-panel"><form class="auth-form" id="login-form" data-form="login" novalidate>
      <h2 class="section-title">Login</h2>
      ${renderField({ id: 'login-email', label: 'Email or username', type: 'text', placeholder: 'teamlead@demo.com' })}
      <div class="field" data-field><label for="login-password">Password<span class="req" aria-hidden="true">*</span></label><div class="password-wrap"><input id="login-password" type="password" autocomplete="current-password" aria-describedby="err-login-password" aria-required="true"><button type="button" class="icon-btn" data-action="toggle-password" aria-label="Show password">${icon('eye')}</button></div><div class="field-error" id="err-login-password" role="alert"></div></div>
      <button class="btn btn-primary btn-lg btn-block" type="submit">Login</button>
      <div><p class="label meta" style="margin-bottom:8px"><strong>Select a demo role</strong> (fills the form):</p><div class="demo-grid">${Object.entries(DEMO_ACCOUNTS).map(([email, role]) => `<button type="button" class="btn btn-secondary" data-action="demo-fill" data-email="${email}">${ROLE_LABELS[role]}<small>${email}</small></button>`).join('')}</div></div>
      <p class="code-note">Demo authentication only, not real security. Any password of 4+ characters works (suggested: ${DEMO_PASSWORD}).</p></form></div></div>`;
}

function renderDashboard() { return { teamlead: renderTeamLeadDashboard, manager: renderManagerDashboard, department: renderDepartmentDashboard, director: renderDirectorDashboard }[appState.currentRole](); }

function renderTeamLeadDashboard() {
  const u = appState.currentUser, list = scopedRequests(), team = TEAMS.find(t => t.name === u.team), dept = DEPARTMENTS.find(d => d.id === u.departmentId);
  const recent = sortRequests(list).slice(0, 5);
  return `<div class="page">${pageHeading('Welcome, ' + firstName(u.name), `${esc(u.team)} · ${esc(dept.name)}`)}
    ${appState.draft ? renderAlert('info', 'You have a saved draft request. <button class="link-btn" data-action="nav" data-page="create">Continue editing</button>') : ''}
    <section class="stat-grid" aria-label="Request statistics">${renderStatCard({ label: 'Total Requests', value: list.length, iconName: 'list', accent: true })}${renderStatCard({ label: 'Pending', value: countStatus(list, 'Pending'), iconName: 'clock' })}${renderStatCard({ label: 'Approved', value: countStatus(list, 'Approved'), iconName: 'checkCircle' })}${renderStatCard({ label: 'Rejected', value: countStatus(list, 'Rejected'), iconName: 'xCircle' })}</section>
    <section class="card cta-card"><div><h2 class="section-title" style="color:#fff">Need a resource?</h2><p>Submit a request and your Line Manager is notified straight away.</p></div><button class="btn btn-primary btn-lg btn-block" data-action="nav" data-page="create">${icon('plus')} Create Resource Request</button></section>
    <div class="grid-2 wide-left"><section class="card" aria-labelledby="recent-h"><div class="card-header"><h2 class="section-title" id="recent-h">Recent Requests</h2><button class="btn btn-ghost btn-sm" data-action="nav" data-page="requests">View all ${icon('arrowRight')}</button></div>
      ${recent.length ? `<div class="card-grid">${recent.map(r => renderRequestCard(r)).join('')}</div>` : renderEmptyState('No requests found.', 'Create your first resource request.')}</section>
      <section class="card" aria-labelledby="team-h"><h2 class="section-title" id="team-h">Team Information</h2><dl class="kv" style="margin:12px 0"><div><dt>Team name</dt><dd>${esc(team.name)}</dd></div><div><dt>Department</dt><dd>${esc(dept.name)}</dd></div><div><dt>Line Manager</dt><dd>${esc(team.lineManager)}</dd></div><div><dt>Members</dt><dd>${team.members.length}</dd></div></dl>
      <div class="chip-list">${team.members.map(m => `<span class="chip"><span class="avatar">${initials(m)}</span>${esc(m)}</span>`).join('')}</div></section></div></div>`;
}

function renderManagerDashboard() {
  const f = getFilters('lmdash'), teams = [...new Set(appState.requests.map(r => r.requestingTeam))].sort();
  return `<div class="page">${pageHeading('Line Manager Dashboard', 'Review, prioritise and decide on resource requests.')}
    <div class="card"><div class="filter-scroll" data-filter-key="lmdash" role="group" aria-label="Dashboard filters"><select data-filter="team" aria-label="Filter by team"><option value="">All teams</option>${teams.map(t => `<option ${f.team === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
      <select data-filter="department" aria-label="Filter by department ID"><option value="">All department IDs</option>${DEPARTMENTS.map(d => `<option value="${d.id}" ${f.department === d.id ? 'selected' : ''}>${d.id} · ${d.name}</option>`).join('')}</select><button class="btn btn-ghost btn-sm" data-action="clear-filters" data-key="lmdash">${icon('x')} Clear Filters</button></div></div>
    <div id="list-region" class="page" data-region="lmdash">${renderLmDashRegion()}</div></div>`;
}
function renderLmDashRegion() {
  const f = getFilters('lmdash');
  const list = scopedRequests().filter(r => (!f.team || r.requestingTeam === f.team) && (!f.department || r.departmentId === f.department));
  const pending = list.filter(r => r.status === 'Pending'), top = sortRequests(pending, true).slice(0, 5);
  return `<section class="stat-grid" aria-label="Request statistics">${renderStatCard({ label: 'Pending Requests', value: pending.length, iconName: 'clock', accent: true })}${renderStatCard({ label: 'High Priority Requests', value: pending.filter(r => ['Critical', 'High'].includes(r.priority)).length, iconName: 'chevUp2' })}${renderStatCard({ label: 'Approved Requests', value: countStatus(list, 'Approved'), iconName: 'checkCircle' })}${renderStatCard({ label: 'Rejected Requests', value: countStatus(list, 'Rejected'), iconName: 'xCircle' })}</section>
    <section class="card" aria-labelledby="top5"><div class="card-header"><h2 class="section-title" id="top5">Top Five Requests by Priority</h2><button class="btn btn-ghost btn-sm" data-action="nav" data-page="requests">Open review queue ${icon('arrowRight')}</button></div>
    ${top.length ? `<div class="card-grid cols-3">${top.map((r, i) => renderRequestCard(r, { rank: i + 1 })).join('')}</div>` : renderEmptyState('No requests found.', 'Nothing is waiting for review.')}</section>`;
}

function renderDepartmentDashboard() {
  const u = appState.currentUser, dept = DEPARTMENTS.find(d => d.id === u.departmentId), list = scopedRequests(), teams = TEAMS.filter(t => t.departmentId === dept.id);
  const feed = activityEntries().slice(0, 5), history = sortRequests(list.filter(r => r.status === 'Approved')).slice(0, 6);
  return `<div class="page">${pageHeading(dept.name + ' Department', `${dept.id} · Overview for ${esc(u.name)}`)}
    <section class="stat-grid cols-4" aria-label="Department statistics">${renderStatCard({ label: 'Total Teams', value: teams.length, iconName: 'users', accent: true })}${renderStatCard({ label: 'Team Members', value: sum(teams, t => t.members.length), iconName: 'user' })}${renderStatCard({ label: 'Total Requests', value: list.length, iconName: 'list' })}${renderStatCard({ label: 'Pending', value: countStatus(list, 'Pending'), iconName: 'clock' })}${renderStatCard({ label: 'Approved', value: countStatus(list, 'Approved'), iconName: 'checkCircle' })}${renderStatCard({ label: 'Rejected', value: countStatus(list, 'Rejected'), iconName: 'xCircle' })}</section>
    <section class="card"><h2 class="section-title" style="margin-bottom:10px">Request status</h2>${renderStackBar(list)}<ul class="legend" style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px 18px">${STATUSES.map(s => `<li><span class="dot dot-${s.toLowerCase()}"></span>${s}: <b style="margin:0">${countStatus(list, s)}</b></li>`).join('')}</ul></section>
    <section aria-labelledby="teams-h"><h2 class="section-title" id="teams-h" style="margin-bottom:10px">Teams</h2><div class="card-grid cols-3">${teams.map(t => { const tr = list.filter(r => r.requestingTeam === t.name); return `<article class="card team-card"><h3 class="card-title">${esc(t.name)}</h3><p class="meta">Line Manager: <strong>${esc(t.lineManager)}</strong></p>
      <div class="team-stats"><div><strong>${t.members.length}</strong><span>Members</span></div><div><strong>${tr.length}</strong><span>Requests</span></div><div><strong>${countStatus(tr, 'Pending')}</strong><span>Pending</span></div><div><strong>${countStatus(tr, 'Approved')}</strong><span>Approved</span></div></div>
      <button class="btn btn-secondary btn-sm btn-block" data-action="view-team" data-team="${esc(t.name)}">${icon('users')} View Team</button></article>`; }).join('')}</div></section>
    <div class="grid-2"><section class="card"><div class="card-header"><h2 class="section-title">Recent Activity</h2><button class="btn btn-ghost btn-sm" data-action="nav" data-page="activity">View all ${icon('arrowRight')}</button></div>${renderActivityFeed(feed)}</section>
      <section class="card"><h2 class="section-title" style="margin-bottom:10px">Department Resource History</h2>${history.length ? `<div class="table-wrap"><table class="rt-table"><thead><tr><th>Resource</th><th>Qty</th><th>Team</th><th>State</th></tr></thead><tbody>${history.map(r => `<tr><td data-label="Resource" class="td-main">${esc(r.resourceName)}</td><td data-label="Qty">${r.quantity}</td><td data-label="Team">${esc(r.requestingTeam)}</td><td data-label="State">${r.returned ? `<span class="badge badge-notinuse">${icon('undo')}Returned</span>` : `<span class="badge badge-inuse">${icon('box')}With team</span>`}</td></tr>`).join('')}</tbody></table></div>` : renderEmptyState('No resource history yet.')}</section></div></div>`;
}

function renderDirectorDashboard() {
  const list = appState.requests, depts = spendingByDept(), spend = sum(list.filter(r => r.status === 'Approved'), r => r.pricing * r.quantity);
  const avail = sum(appState.resources, r => r.total - r.inUse), inUse = sum(appState.resources, r => r.inUse);
  return `<div class="page">${pageHeading('Executive Overview', 'Organization-wide requests, spending and inventory.')}
    ${renderAlert('info', '<span class="readonly-banner">Read-only view. Approvals and edits are done by Line Managers.</span>')}
    <section class="stat-grid cols-4" aria-label="Organization statistics">${renderStatCard({ label: 'Total Requests', value: list.length, iconName: 'list', accent: true })}${renderStatCard({ label: 'Pending', value: countStatus(list, 'Pending'), iconName: 'clock' })}${renderStatCard({ label: 'Approved', value: countStatus(list, 'Approved'), iconName: 'checkCircle' })}${renderStatCard({ label: 'Rejected', value: countStatus(list, 'Rejected'), iconName: 'xCircle' })}${renderStatCard({ label: 'Cancelled', value: countStatus(list, 'Cancelled'), iconName: 'ban' })}${renderStatCard({ label: 'Total Spending', value: money(spend), iconName: 'wallet', small: true, accent: true })}${renderStatCard({ label: 'Resources Available', value: avail, iconName: 'box' })}${renderStatCard({ label: 'Resources In Use', value: inUse, iconName: 'activity' })}</section>
    <div class="grid-2"><section class="card"><h2 class="section-title" style="margin-bottom:14px">Requests by status</h2>${renderDonut(list)}</section>
      <section class="card"><h2 class="section-title" style="margin-bottom:6px">Monthly spending</h2><p class="meta">Approved requests, MWK millions</p>${renderMonthlyBars(depts)}</section></div>
    <section class="card" aria-labelledby="dsp"><h2 class="section-title" id="dsp" style="margin-bottom:14px">Department spending</h2>${renderHBars(depts.slice().sort((a, b) => b.total - a.total))}
      <div class="table-wrap" style="margin-top:18px"><table class="rt-table"><thead><tr><th>Department</th><th>Spending</th><th>Requests</th><th>Trend (Sep–Oct vs Jul–Aug)</th></tr></thead><tbody>${depts.map(d => { const max = Math.max(1, ...d.monthly); return `<tr><td data-label="Department" class="td-main">${esc(d.name)}</td><td data-label="Spending">${money(d.total)}</td><td data-label="Requests">${d.count}</td><td data-label="Trend"><span class="inline-note"><span class="mini-bars" aria-hidden="true">${d.monthly.map(m => `<i style="--h:${m / max * 100}%"></i>`).join('')}</span><span class="badge badge-${d.trend.dir}">${icon(d.trend.icon)}${d.trend.label}</span></span></td></tr>`; }).join('')}</tbody></table></div></section></div>`;
}

/* Requests list (all roles) */
function renderRequestsPage() {
  const role = appState.currentRole;
  const t = { teamlead: ['My Requests', 'Every request raised by your team.'], manager: ['Review Requests', 'Pending requests appear first, ordered by priority.'], department: ['Department Requests', 'Read-only view of your department.'], director: ['All Requests', 'Read-only view of the whole organization.'] }[role];
  const names = role === 'teamlead' ? ['status', 'priority', 'date'] : ['status', 'priority', 'team', 'department', 'date'];
  return `<div class="page">${pageHeading(t[0], t[1], role === 'teamlead' ? `<button class="btn btn-primary" data-action="nav" data-page="create">${icon('plus')} Create Request</button>` : '')}
    ${renderFilterBar('requests', names, 'Search resource, ID, team, dept ID, project')}<div id="list-region" data-region="requests">${renderRequestsRegion()}</div></div>`;
}
function renderRequestsRegion() {
  const list = sortRequests(filterRequests(scopedRequests(), getFilters('requests')), appState.currentRole === 'manager');
  if (!list.length) return renderEmptyState('No requests found.', 'Try a different search or clear the filters.');
  return `<p class="meta" aria-live="polite">${list.length} request${list.length === 1 ? '' : 's'}</p><div class="card-grid cols-3">${list.map(r => renderRequestCard(r)).join('')}</div>`;
}
function renderHistoryPage() {
  return `<div class="page">${pageHeading('Request History', 'Every decided or cancelled request.')}${renderFilterBar('history', ['status', 'priority', 'team', 'department', 'date'], 'Search resource, ID, team, dept ID, project')}<div id="list-region" data-region="history">${renderHistoryRegion()}</div></div>`;
}
function renderHistoryRegion() {
  const list = sortRequests(filterRequests(scopedRequests().filter(r => r.status !== 'Pending'), getFilters('history')));
  if (!list.length) return renderEmptyState('No requests found.', 'Try a different search or clear the filters.');
  return `<div class="table-wrap"><table class="rt-table"><thead><tr><th>Request ID</th><th>Resource</th><th>Team</th><th>Date</th><th>Priority</th><th>Status</th><th>Decision maker</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${list.map(r => `<tr><td data-label="Request ID" class="td-main"><span class="req-id">${r.id}</span></td><td data-label="Resource">${esc(r.resourceName)}</td><td data-label="Team">${esc(r.requestingTeam)}</td><td data-label="Date">${fmtDate(r.date)}</td><td data-label="Priority">${renderPriorityBadge(r.priority)}</td><td data-label="Status">${renderStatusBadge(r.status)}</td><td data-label="Decision maker">${esc(r.decidedBy || (r.status === 'Cancelled' ? r.requester + ' (requester)' : '-'))}</td><td class="cell-actions"><button class="btn btn-sm btn-secondary" data-action="open-details" data-id="${r.id}">View</button></td></tr>`).join('')}</tbody></table></div>`;
}

/* Request details + lifecycle + role actions */
function renderRequestDetails() {
  const { id, from } = appState.pageParams, r = getRequest(id);
  if (!r) return renderEmptyState('Request not found.', 'It may have been removed.', '<button class="btn btn-primary" data-action="nav" data-page="requests">Back to requests</button>');
  const role = appState.currentRole, own = role === 'teamlead' && r.requestingTeam === appState.currentUser.team;
  const canEdit = own && r.status === 'Pending', canReview = role === 'manager' && r.status === 'Pending', canReturn = (own || role === 'manager') && r.status === 'Approved' && !r.returned;
  const dl = [['Request ID', r.id], ['Resource', r.resourceName], ['Quantity', r.quantity], ['Price (each)', money(r.pricing)], ['Total', money(r.pricing * r.quantity)], ['Department', `${r.departmentName} (${r.departmentId})`], ['Team', r.requestingTeam], ['Project ID', r.projectId], ['Manufacturer', r.manufacturerLabel], ['Batch number', r.batchNumber], ['Date', fmtDate(r.date)], ['Requester', r.requester]];
  const actions = (canEdit ? `<button class="btn btn-secondary" data-action="edit-request" data-id="${r.id}">${icon('edit')} Edit</button><button class="btn btn-secondary" data-action="cancel-request" data-id="${r.id}">${icon('ban')} Cancel Request</button>` : '') +
    (canReview ? `<button class="btn btn-danger" data-action="reject" data-id="${r.id}">${icon('xCircle')} Reject</button><button class="btn btn-primary" data-action="approve" data-id="${r.id}">${icon('checkCircle')} Approve</button>` : '') +
    (canReturn ? `<button class="btn btn-navy" data-action="return" data-id="${r.id}">${icon('undo')} Mark as Returned</button>` : '');
  return `<div class="page"><div><button class="btn btn-ghost btn-sm" data-action="back">${icon('arrowLeft')} Back</button></div>
    ${pageHeading(canReview ? 'Review ' + r.id : 'Request ' + r.id, esc(r.resourceName) + ' · ' + esc(r.requestingTeam), `<div class="badges">${renderPriorityBadge(r.priority)}${renderStatusBadge(r.status)}${r.returned ? `<span class="badge badge-notinuse">${icon('undo')}Returned</span>` : ''}</div>`)}
    <div class="grid-2 wide-left"><div class="page">
      <section class="card" aria-labelledby="det-h"><h2 class="section-title" id="det-h">Request details</h2><dl class="meta-grid">${dl.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>
      ${r.feedback ? `<section class="feedback-box" id="feedback" tabindex="-1"><strong>${icon('alert')} Feedback from ${esc(r.decidedBy || 'Line Manager')}</strong><p>${esc(r.feedback)}</p></section>` : ''}
      ${canReview ? `<section class="card" aria-labelledby="pri-h"><h2 class="section-title" id="pri-h" style="margin-bottom:12px">Assign Priority</h2>${renderField({ id: 'priority-select', label: 'Priority', required: false, value: r.priority === 'Unassigned' ? '' : r.priority, options: [{ value: '', label: 'Select priority' }, ...PRIORITIES.map(p => ({ value: p, label: p }))], hint: 'Required before approving.' })}<button class="btn btn-secondary" style="margin-top:12px" data-action="save-priority" data-id="${r.id}">Save Priority</button></section>` : ''}</div>
      <section class="card" aria-labelledby="tl-h"><h2 class="section-title" id="tl-h" style="margin-bottom:14px">Request lifecycle</h2>${renderRequestTimeline(r)}</section></div>
    ${actions ? `<div class="action-bar" role="group" aria-label="Request actions">${actions}</div>` : ''}${role === 'director' || role === 'department' ? renderAlert('info', 'Read-only view for your role.') : ''}</div>`;
}

/* Create / edit request form */
const REQ_FIELDS = ['resourceName', 'departmentId', 'departmentName', 'manufacturerLabel', 'pricing', 'batchNumber', 'quantity', 'requestingTeam', 'projectId', 'date'];
function renderRequestForm() {
  const editId = appState.pageParams.id, editing = editId ? getRequest(editId) : null, u = appState.currentUser;
  if (appState.currentRole !== 'teamlead' || (editId && (!editing || editing.status !== 'Pending'))) return renderEmptyState('This request cannot be edited.', 'Only pending requests can be changed by their Team Lead.', '<button class="btn btn-primary" data-action="nav" data-page="requests">Back to requests</button>');
  const dept = DEPARTMENTS.find(d => d.id === u.departmentId);
  const v = editing || (appState.draft ? { ...appState.draft, requestingTeam: u.team } : { resourceName: '', departmentId: dept.id, departmentName: dept.name, manufacturerLabel: '', pricing: '', batchNumber: '', quantity: '', requestingTeam: u.team, projectId: '', date: todayStr() });
  return `<div class="page"><div><button class="btn btn-ghost btn-sm" data-action="back">${icon('arrowLeft')} Back</button></div>${pageHeading(editing ? 'Edit ' + editing.id : 'Create Resource Request', 'Fields marked * are required.')}
    ${!editing && appState.draft ? renderAlert('info', 'Your saved draft was restored.') : ''}
    <form class="card" id="request-form" data-form="request" data-edit-id="${editing ? editing.id : ''}" novalidate><div class="form-grid">
      ${renderField({ id: 'resourceName', label: 'Resource Name', value: v.resourceName, placeholder: 'e.g. Laptop' })}
      ${renderField({ id: 'departmentId', label: 'Department ID', value: v.departmentId, options: DEPARTMENTS.map(d => ({ value: d.id, label: `${d.id} · ${d.name}` })) })}
      ${renderField({ id: 'departmentName', label: 'Department Name', value: v.departmentName, readonly: true, hint: 'Filled from the Department ID.' })}
      ${renderField({ id: 'manufacturerLabel', label: "Manufacturer's Label", value: v.manufacturerLabel, placeholder: 'e.g. HP-840' })}
      ${renderField({ id: 'pricing', label: 'Pricing (MWK, per unit)', type: 'number', value: v.pricing, placeholder: '0' })}
      ${renderField({ id: 'batchNumber', label: 'Batch Number', value: v.batchNumber, placeholder: 'e.g. BAT-2026-01' })}
      ${renderField({ id: 'quantity', label: 'Quantity', type: 'number', value: v.quantity, placeholder: '1' })}
      ${renderField({ id: 'requestingTeam', label: 'Requesting Team', value: v.requestingTeam, readonly: true })}
      ${renderField({ id: 'projectId', label: 'Project ID', value: v.projectId, placeholder: 'e.g. PRJ-001' })}
      ${renderField({ id: 'date', label: 'Date', type: 'date', value: v.date })}</div>
      <div class="action-bar" style="margin-top:20px"><button type="button" class="btn btn-ghost" data-action="cancel-form">Cancel</button>${editing ? '' : `<button type="button" class="btn btn-secondary" data-action="save-draft">Save Draft</button>`}<button type="submit" class="btn btn-primary">${editing ? 'Save Changes' : 'Submit Request'}</button></div></form></div>`;
}

/* Resources / inventory */
function renderResourcesPage() {
  return `<div class="page">${pageHeading('Resources', 'Available inventory and who holds it.')}${renderFilterBar('resources', ['rstatus', 'type'], 'Search resource, manufacturer, batch, vendor')}<div id="list-region" data-region="resources">${renderResourcesRegion()}</div></div>`;
}
function renderResourcesRegion() {
  const f = getFilters('resources'), q = f.q.trim().toLowerCase();
  const list = appState.resources.filter(r => (!q || [r.name, r.id, r.manufacturer, r.batch, r.vendor, r.type].some(v => String(v).toLowerCase().includes(q))) && (!f.status || resStatus(r) === f.status) && (!f.type || r.type === f.type));
  if (!list.length) return renderEmptyState('No resources found.', 'Try a different search or clear the filters.');
  return `<p class="meta" aria-live="polite">${list.length} resource${list.length === 1 ? '' : 's'}</p><div class="card-grid cols-3">${list.map(renderResourceCard).join('')}</div>`;
}

/* Notifications */
function renderNotificationsPage() {
  const all = visibleNotifications(), tab = appState.ui.notifTab, list = tab === 'unread' ? all.filter(n => !n.read) : all;
  return `<div class="page">${pageHeading('Notifications', `${all.filter(n => !n.read).length} unread`, `<button class="btn btn-secondary btn-sm" data-action="notif-readall" ${all.some(n => !n.read) ? '' : 'disabled'}>${icon('check')} Mark all as read</button>`)}
    <div class="tabs" role="group" aria-label="Filter notifications"><button data-action="notif-tab" data-tab="all" aria-pressed="${tab === 'all'}">All</button><button data-action="notif-tab" data-tab="unread" aria-pressed="${tab === 'unread'}">Unread</button></div>
    ${list.length ? `<ul class="card list-card">${list.map(renderNotification).join('')}</ul>` : renderEmptyState(tab === 'unread' ? 'You are all caught up.' : 'No notifications yet.')}</div>`;
}

/* Audit trail + department activity */
function auditEntries() {
  let list = appState.auditTrail;
  if (appState.currentRole === 'teamlead') list = list.filter(a => a.user === appState.currentUser.name);
  return list.slice().sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id));
}
function renderAuditPage() { return `<div class="page">${pageHeading('Audit Trail', 'Newest events first.')}${renderFilterBar('audit', ['action'], 'Search user, action, request ID')}<div id="list-region" data-region="audit">${renderAuditRegion()}</div></div>`; }
function renderAuditRegion() {
  const f = getFilters('audit'), q = f.q.trim().toLowerCase();
  return renderAuditTrail(auditEntries().filter(a => (!q || [a.user, a.action, a.requestId, a.details].some(v => String(v).toLowerCase().includes(q))) && (!f.action || a.action === f.action)));
}
function activityEntries() {
  const ids = new Set(scopedRequests().map(r => r.id));
  return appState.auditTrail.filter(a => a.requestId && ids.has(a.requestId)).sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id));
}
function renderActivityFeed(entries) {
  if (!entries.length) return renderEmptyState('No activity yet.');
  return `<ul class="feed">${entries.map(a => `<li class="feed-item"><span class="avatar">${initials(a.user)}</span><div class="feed-body"><div><b>${esc(a.user)}</b> <span class="meta">(${ROLE_LABELS[a.role] || a.role})</span>: ${esc(a.action)}</div><div class="meta"><button class="link-row" data-action="open-details" data-id="${a.requestId}">${a.requestId}</button> ${a.details ? '· ' + esc(a.details) : ''}</div></div><div class="feed-time meta">${fmtDate(a.timestamp)}<br>${fmtTime(a.timestamp)}</div></li>`).join('')}</ul>`;
}
function renderActivityPage() { return `<div class="page">${pageHeading('Department Activity', 'Chronological activity across your department.')}<section class="card">${renderActivityFeed(activityEntries().slice(0, 60))}</section></div>`; }

/* Profile + settings */
function renderProfile() {
  const u = appState.currentUser, theme = appState.settings.theme;
  return `<div class="page">${pageHeading('My Profile', ROLE_LABELS[appState.currentRole])}
    <section class="card" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div class="avatar avatar-lg" role="img" aria-label="Profile image placeholder">${initials(u.name)}<button class="avatar-edit" data-action="avatar-placeholder" aria-label="Change profile image (placeholder)">${icon('camera')}</button></div><div><h2 class="section-title">${esc(u.name)}</h2><p class="meta">${esc(u.position)}</p></div></section>
    <div class="grid-2"><section class="card" aria-labelledby="pd"><div class="card-header"><h2 class="section-title" id="pd">Personal details</h2></div><dl class="kv"><div><dt>Name</dt><dd>${esc(u.name)}</dd></div><div><dt>Email</dt><dd>${esc(u.email)}</dd></div><div><dt>Position</dt><dd>${esc(u.position)}</dd></div><div><dt>Home Address</dt><dd>${esc(u.address)}</dd></div><div><dt>Contact</dt><dd>${esc(u.contact)}</dd></div><div><dt>Password</dt><dd><span aria-label="Hidden password">••••••••</span></dd></div></dl>
      <div class="btn-row" style="margin-top:16px"><button class="btn btn-primary" data-action="edit-profile">${icon('edit')} Edit Profile</button><button class="btn btn-secondary" data-action="change-password">${icon('lock')} Change Password</button></div></section>
      <section class="card"><h2 class="section-title" style="margin-bottom:12px">Theme</h2><div class="segmented" role="radiogroup" aria-label="Theme"><label><input type="radio" name="theme-p" value="light" data-setting="theme" ${theme === 'light' ? 'checked' : ''}><span>${icon('sun')} Light</span></label><label><input type="radio" name="theme-p" value="dark" data-setting="theme" ${theme === 'dark' ? 'checked' : ''}><span>${icon('moon')} Dark</span></label></div></section></div></div>`;
}
function renderSettings() {
  const s = appState.settings, rows = [['request', 'Request updates', 'New, edited and cancelled requests'], ['approval', 'Approval notifications', 'When a request is approved'], ['rejection', 'Rejection notifications', 'Rejections and feedback'], ['system', 'System notifications', 'Returns and system messages']];
  return `<div class="page">${pageHeading('Settings', 'Stored in this browser only.')}<div class="grid-2">
    <section class="card"><h2 class="section-title" style="margin-bottom:12px">Appearance</h2><div class="segmented" role="radiogroup" aria-label="Appearance"><label><input type="radio" name="theme-s" value="light" data-setting="theme" ${s.theme === 'light' ? 'checked' : ''}><span>${icon('sun')} Light mode</span></label><label><input type="radio" name="theme-s" value="dark" data-setting="theme" ${s.theme === 'dark' ? 'checked' : ''}><span>${icon('moon')} Dark mode</span></label></div></section>
    <section class="card"><h2 class="section-title">Notifications</h2>${rows.map(([k, l, d]) => `<label class="switch"><span><strong>${l}</strong><br><span class="meta">${d}</span></span><input type="checkbox" role="switch" data-setting="notify.${k}" ${s.notify[k] ? 'checked' : ''}></label>`).join('')}</section>
    ${PROTOTYPE_MODE ? `<section class="card"><h2 class="section-title" style="margin-bottom:6px">Prototype tools</h2><p class="meta" style="margin-bottom:12px">Preview UI states or restore the demo data.</p><div class="btn-row"><button class="btn btn-secondary btn-sm" data-action="sim-loading">Preview loading</button><button class="btn btn-secondary btn-sm" data-action="sim-error">Preview error</button><button class="btn btn-danger btn-sm" data-action="reset-data">Reset demo data</button></div></section>` : ''}</div></div>`;
}

/* Router + shell */
function renderPage() {
  if (appState.ui.loading) return renderLoadingState();
  if (appState.ui.error) return renderErrorState();
  const allowed = navItemsFor(appState.currentRole).map(i => i.page).concat('details');
  if (!allowed.includes(appState.currentPage)) appState.currentPage = 'dashboard';
  return { dashboard: renderDashboard, requests: renderRequestsPage, create: renderRequestForm, details: renderRequestDetails, history: renderHistoryPage, resources: renderResourcesPage, notifications: renderNotificationsPage, audit: renderAuditPage, activity: renderActivityPage, profile: renderProfile, settings: renderSettings }[appState.currentPage]();
}
function applyTheme() { document.documentElement.setAttribute('data-theme', appState.settings.theme); }
function render() {
  applyTheme();
  const app = $('#app');
  if (!appState.currentUser && !['landing', 'login'].includes(appState.currentPage)) appState.currentPage = 'landing';
  if (appState.currentPage === 'landing') app.innerHTML = `<main id="main" tabindex="-1">${renderLanding()}</main>`;
  else if (appState.currentPage === 'login') app.innerHTML = `<main id="main" tabindex="-1">${renderLogin()}</main>`;
  else app.innerHTML = `<div class="app-shell">${renderSidebar()}<div class="main-col"><div class="top">${renderRoleSwitcher()}${renderHeader()}</div><main id="main" class="content" tabindex="-1">${renderPage()}</main></div></div>${renderMobileNavigation()}${renderDrawer()}`;
}
let loadTimer = null;
function navigate(page, params = {}) {
  Object.assign(appState, { currentPage: page, pageParams: params });
  appState.ui.drawerOpen = false; appState.ui.error = false; window.scrollTo(0, 0);
  clearTimeout(loadTimer);
  if (appState.currentUser && LOADING_PAGES.includes(page)) {
    appState.ui.loading = true; render();
    loadTimer = setTimeout(() => { appState.ui.loading = false; render(); const m = $('#main'); if (m) m.focus({ preventScroll: true }); }, 260);
  } else { appState.ui.loading = false; render(); const m = $('#main'); if (m) m.focus({ preventScroll: true }); }
}

/* 9. ACTIONS (user interactions → state changes → re-render) -------- */
function loginAs(role) {
  appState.currentRole = role; appState.currentUser = appState.users[role];
  logAudit('Login', '', 'Signed in (demo authentication)');
  save(); navigate('dashboard'); showToast('success', `Signed in as ${ROLE_LABELS[role]}.`);
}
function handleLogin() {
  const email = $('#login-email').value.trim().toLowerCase(), pw = $('#login-password').value, errors = {};
  if (!email) errors['login-email'] = 'Enter your email or username.';
  else if (email.includes('@') && !isValidEmail(email)) errors['login-email'] = 'Enter a valid email address.';
  else if (!DEMO_ACCOUNTS[email]) errors['login-email'] = 'No demo account found. Use one of the demo roles below.';
  if (!pw) errors['login-password'] = 'Enter your password.'; else if (pw.length < 4) errors['login-password'] = 'Password must be at least 4 characters.';
  if (showErrors(errors, ['login-email', 'login-password'])) loginAs(DEMO_ACCOUNTS[email]);
}
function confirmLogout() {
  openModal({ title: 'Log out?', description: 'You will return to the landing page.', primaryLabel: 'Log out', secondaryLabel: 'Stay signed in', onPrimary: () => {
    logAudit('Logout', '', 'Signed out');
    appState.currentUser = null; appState.currentRole = null; appState.ui.drawerOpen = false; save(); navigate('landing');
  } });
}

/* Request form: validate → duplicate check → submit */
function readRequestForm() { const v = {}; REQ_FIELDS.forEach(k => { const el = document.getElementById(k); v[k] = el ? el.value.trim() : ''; }); return v; }
function validateRequest(v) {
  const e = {}, req = { resourceName: 'Resource name is required.', departmentId: 'Department ID is required.', departmentName: 'Department name is required.', manufacturerLabel: "Manufacturer's label is required.", batchNumber: 'Batch number is required.', requestingTeam: 'Requesting team is required.', projectId: 'Project ID is required.' };
  Object.keys(req).forEach(k => { if (!v[k]) e[k] = req[k]; });
  if (v.pricing === '') e.pricing = 'Price is required.'; else if (isNaN(Number(v.pricing))) e.pricing = 'Enter a valid number.'; else if (Number(v.pricing) < 0) e.pricing = 'Price cannot be negative.';
  if (v.quantity === '') e.quantity = 'Quantity is required.'; else if (isNaN(Number(v.quantity)) || !Number.isInteger(Number(v.quantity))) e.quantity = 'Quantity must be a whole number.'; else if (Number(v.quantity) <= 0) e.quantity = 'Quantity must be greater than zero.';
  if (!v.date) e.date = 'Date is required.'; else if (!isValidDate(v.date)) e.date = 'Enter a valid date.';
  return e;
}
function handleRequestSubmit(form) {
  const v = readRequestForm(), errors = validateRequest(v), editId = form.dataset.editId;
  if (!showErrors(errors, REQ_FIELDS)) { showToast('error', 'Please fix the highlighted fields.'); return; }
  const proceed = () => (editId ? confirmEdit(editId, v) : createRequest(v));
  const dup = findDuplicate(v, editId);
  if (!dup) return proceed();
  openModal({ title: 'Possible duplicate request detected.', description: 'A request with the same resource, manufacturer label, batch number, team and project already exists.', wide: true,
    content: `${renderAlert('warning', 'Please check before continuing. This is a frontend-only check.')}<div class="dup-summary"><div class="rc-head"><span class="req-id">${dup.id}</span><div class="badges">${renderPriorityBadge(dup.priority)}${renderStatusBadge(dup.status)}</div></div><dl class="meta-grid"><div><dt>Resource</dt><dd>${esc(dup.resourceName)}</dd></div><div><dt>Manufacturer</dt><dd>${esc(dup.manufacturerLabel)}</dd></div><div><dt>Batch</dt><dd>${esc(dup.batchNumber)}</dd></div><div><dt>Team</dt><dd>${esc(dup.requestingTeam)}</dd></div><div><dt>Project</dt><dd>${esc(dup.projectId)}</dd></div><div><dt>Date</dt><dd>${fmtDate(dup.date)}</dd></div></dl></div>`,
    primaryLabel: 'Continue Anyway', secondaryLabel: 'Cancel Submission', onPrimary: () => { setTimeout(proceed, 0); } });
}
function createRequest(v) {
  const r = { id: nextRequestId(), resourceName: v.resourceName, departmentId: v.departmentId, departmentName: v.departmentName, manufacturerLabel: v.manufacturerLabel, pricing: Number(v.pricing), batchNumber: v.batchNumber, quantity: Number(v.quantity), requestingTeam: v.requestingTeam, projectId: v.projectId, date: v.date, status: 'Pending', priority: 'Unassigned', requester: actorName(), feedback: '', returned: false, decidedBy: '', timeline: [] };
  addEvent(r, 'Created'); addEvent(r, 'Submitted'); appState.requests.push(r);
  logAudit('Request created', r.id, `${r.resourceName} × ${r.quantity}`); logAudit('Request submitted', r.id, 'Sent to Line Manager');
  notify(['manager'], 'request', 'New resource request submitted.', r.id);
  appState.draft = null; save(); navigate('details', { id: r.id, from: 'requests' }); showToast('success', 'Request submitted successfully.');
}
function confirmEdit(id, v) {
  openModal({ title: 'Save changes?', description: `Update ${id} with the new details? Your Line Manager will see the changes.`, primaryLabel: 'Save Changes', secondaryLabel: 'Keep Editing', onPrimary: () => {
    const r = getRequest(id);
    Object.assign(r, { resourceName: v.resourceName, departmentId: v.departmentId, departmentName: v.departmentName, manufacturerLabel: v.manufacturerLabel, pricing: Number(v.pricing), batchNumber: v.batchNumber, quantity: Number(v.quantity), projectId: v.projectId, date: v.date });
    logAudit('Request edited', id, 'Details updated'); notify(['manager'], 'request', `Request ${id} was edited.`, id);
    save(); navigate('details', { id, from: 'requests' }); showToast('success', 'Request updated.');
  } });
}
function cancelRequest(id) {
  const r = getRequest(id);
  openModal({ title: 'Cancel this request?', description: 'Are you sure you want to cancel this request?', content: `<div class="dup-summary"><span class="req-id">${r.id}</span> · ${esc(r.resourceName)} × ${r.quantity}</div>`, primaryLabel: 'Cancel Request', secondaryLabel: 'Keep Request', danger: true, onPrimary: () => {
    r.status = 'Cancelled'; addEvent(r, 'Cancelled'); logAudit('Request cancelled', id, 'Cancelled by requester'); notify(['manager'], 'request', `Request ${id} was cancelled.`, id);
    save(); render(); showToast('success', `Request ${id} cancelled.`);
  } });
}

/* Line Manager decisions */
function setPriority(r, p) {
  const old = r.priority; r.priority = p;
  if (!r.timeline.some(e => e.step === 'Reviewed')) addEvent(r, 'Reviewed');
  addEvent(r, 'Prioritized'); logAudit('Priority changed', r.id, `${old} → ${p}`); notify(['teamlead'], 'request', `Priority for ${r.id} set to ${p}.`, r.id);
}
function savePriority(id) {
  const r = getRequest(id), val = $('#priority-select').value;
  if (!val) { setFieldError('priority-select', 'Select a priority first.'); return; }
  setFieldError('priority-select', '');
  if (val === r.priority) { showToast('warning', `Priority is already ${val}.`); return; }
  setPriority(r, val); save(); render(); showToast('success', `Priority set to ${val}.`);
}
function approveRequest(id) {
  const r = getRequest(id), sel = $('#priority-select');
  if (sel && sel.value && sel.value !== r.priority) setPriority(r, sel.value);
  if (r.priority === 'Unassigned') { setFieldError('priority-select', 'Assign a priority before approving.'); showToast('warning', 'Assign a priority before approving.'); return; }
  openModal({ title: 'Approve this resource request?', description: `${r.id} · ${esc(r.resourceName)} × ${r.quantity} for ${esc(r.requestingTeam)} (${esc(r.priority)} priority).`, primaryLabel: 'Approve Request', secondaryLabel: 'Cancel', onPrimary: () => {
    r.status = 'Approved'; r.decidedBy = actorName();
    if (!r.timeline.some(e => e.step === 'Reviewed')) addEvent(r, 'Reviewed');
    addEvent(r, 'Approved'); applyInventory(r, +1); logAudit('Request approved', id, `${r.resourceName} × ${r.quantity}`);
    notify(['teamlead', 'department', 'director'], 'approval', `Request ${id} approved.`, id);
    save(); render(); showToast('success', `Request ${id} approved.`);
  } });
}
function rejectRequest(id) {
  const r = getRequest(id);
  openModal({ title: 'Reject this request', description: `Explain why ${r.id} is being rejected. The Team Lead will see this feedback.`, content: renderField({ id: 'reject-reason', label: 'Reason for rejection', type: 'textarea', placeholder: 'e.g. Budget already allocated…' }), primaryLabel: 'Reject Request', secondaryLabel: 'Cancel', danger: true, onPrimary: () => {
    const reason = $('#reject-reason').value.trim();
    if (!reason) { setFieldError('reject-reason', 'A reason for rejection is required.'); $('#reject-reason').focus(); return false; }
    r.status = 'Rejected'; r.feedback = reason; r.decidedBy = actorName();
    if (!r.timeline.some(e => e.step === 'Reviewed')) addEvent(r, 'Reviewed');
    addEvent(r, 'Rejected'); logAudit('Request rejected', id, r.resourceName); logAudit('Feedback added', id, reason);
    notify(['teamlead', 'department'], 'rejection', `Request ${id} rejected.`, id); notify(['teamlead'], 'rejection', 'Line Manager provided feedback.', id);
    save(); render(); showToast('success', `Request ${id} rejected. Feedback sent.`);
  } });
}
function returnRequest(id) {
  const r = getRequest(id);
  openModal({ title: 'Mark as returned?', description: `Confirm that ${r.quantity} × ${esc(r.resourceName)} from ${r.id} has been returned.`, primaryLabel: 'Mark as Returned', secondaryLabel: 'Cancel', onPrimary: () => {
    r.returned = true; addEvent(r, 'Returned'); applyInventory(r, -1); logAudit('Resource returned', id, `${r.resourceName} × ${r.quantity}`);
    notify(['teamlead', 'manager', 'department', 'director'], 'system', 'Resource returned.', id);
    save(); render(); showToast('success', 'Resource marked as returned.');
  } });
}

/* Notifications */
function markRead(id) { const n = appState.notifications.find(x => x.id === id); if (n) n.read = true; save(); }

/* Profile */
function editProfile() {
  const u = appState.currentUser;
  openModal({ title: 'Edit profile', description: 'Changes are saved in this browser only.', content: [['pf-name', 'Name', 'text', u.name], ['pf-email', 'Email', 'email', u.email], ['pf-position', 'Position', 'text', u.position], ['pf-address', 'Home Address', 'text', u.address], ['pf-contact', 'Contact Details', 'tel', u.contact]].map(([id, label, type, value]) => renderField({ id, label, type, value })).join(''), primaryLabel: 'Save Profile', secondaryLabel: 'Cancel', onPrimary: () => {
    const v = { name: $('#pf-name').value.trim(), email: $('#pf-email').value.trim(), position: $('#pf-position').value.trim(), address: $('#pf-address').value.trim(), contact: $('#pf-contact').value.trim() }, e = {};
    if (!v.name) e['pf-name'] = 'Name is required.';
    if (!v.email) e['pf-email'] = 'Email is required.'; else if (!isValidEmail(v.email)) e['pf-email'] = 'Enter a valid email address.';
    if (!v.position) e['pf-position'] = 'Position is required.';
    if (!v.address) e['pf-address'] = 'Home address is required.';
    if (!v.contact) e['pf-contact'] = 'Contact details are required.'; else if (!/^\+?[\d\s-]{7,}$/.test(v.contact)) e['pf-contact'] = 'Enter a valid phone number.';
    if (!showErrors(e, ['pf-name', 'pf-email', 'pf-position', 'pf-address', 'pf-contact'])) return false;
    Object.assign(u, v); logAudit('Profile updated', '', 'Personal details changed'); save(); render(); showToast('success', 'Profile updated.');
  } });
}
function changePassword() {
  const u = appState.currentUser;
  openModal({ title: 'Change password', description: 'Simulated only. Nothing is sent anywhere.', content: ['pw-current|Current password', 'pw-new|New password', 'pw-confirm|Confirm new password'].map(s => { const [id, label] = s.split('|'); return renderField({ id, label, type: 'password' }); }).join(''), primaryLabel: 'Update Password', secondaryLabel: 'Cancel', onPrimary: () => {
    const cur = $('#pw-current').value, nw = $('#pw-new').value, cf = $('#pw-confirm').value, e = {};
    if (!cur) e['pw-current'] = 'Enter your current password.'; else if (cur !== u.password) e['pw-current'] = 'Current password is incorrect.';
    if (!nw) e['pw-new'] = 'Enter a new password.'; else if (nw.length < 8) e['pw-new'] = 'Use at least 8 characters.';
    if (!cf) e['pw-confirm'] = 'Confirm your new password.'; else if (cf !== nw) e['pw-confirm'] = 'Passwords do not match.';
    if (!showErrors(e, ['pw-current', 'pw-new', 'pw-confirm'])) return false;
    u.password = nw; logAudit('Password changed', '', 'Simulated password change'); save(); showToast('success', 'Password updated (simulated).');
  } });
}

/* Resource + team modals */
function showResourceDetails(id) {
  const r = appState.resources.find(x => x.id === id), related = appState.requests.filter(q => q.resourceName.toLowerCase() === r.name.toLowerCase());
  openModal({ title: r.name, description: `${r.id} · ${esc(r.type)}`, hidePrimary: true, secondaryLabel: 'Close', content: `<div class="badges">${renderResourceStatusBadge(r)}</div><dl class="kv"><div><dt>Manufacturer</dt><dd>${esc(r.manufacturer)}</dd></div><div><dt>Batch number</dt><dd>${esc(r.batch)}</dd></div><div><dt>Total quantity</dt><dd>${r.total}</dd></div><div><dt>In use</dt><dd>${r.inUse}</dd></div><div><dt>Available</dt><dd>${r.total - r.inUse}</dd></div><div><dt>Vendor / Line Manager</dt><dd>${esc(r.vendor)}</dd></div><div><dt>Related requests</dt><dd>${related.length ? related.map(q => q.id).join(', ') : 'None'}</dd></div></dl>` });
}
function showTeam(name) {
  const t = TEAMS.find(x => x.name === name), reqs = appState.requests.filter(r => r.requestingTeam === name);
  openModal({ title: t.name, description: `Line Manager: <strong>${esc(t.lineManager)}</strong>`, wide: true, hidePrimary: true, secondaryLabel: 'Close',
    content: `<div class="chip-list">${t.members.map(m => `<span class="chip"><span class="avatar">${initials(m)}</span>${esc(m)}${m === t.lead ? ' (Team Lead)' : ''}</span>`).join('')}</div><h3 class="card-title">Requests (${reqs.length})</h3>${reqs.length ? `<ul class="feed">${reqs.map(r => `<li class="feed-item"><div class="feed-body"><span class="req-id">${r.id}</span> · ${esc(r.resourceName)} × ${r.quantity}</div>${renderStatusBadge(r.status)}</li>`).join('')}</ul>` : '<p class="meta">No requests yet.</p>'}` });
}

const ACTIONS = {
  nav: el => navigate(el.dataset.page),
  back: () => navigate(appState.pageParams.from && appState.pageParams.from !== 'details' ? appState.pageParams.from : 'requests'),
  'open-details': el => navigate('details', { id: el.dataset.id, from: appState.currentPage }),
  'toggle-drawer': () => { appState.ui.drawerOpen = true; render(); const c = $('.drawer .icon-btn'); if (c) c.focus(); },
  'close-drawer': () => { appState.ui.drawerOpen = false; render(); },
  'toggle-password': el => { const i = $('#login-password'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.innerHTML = icon(show ? 'eyeOff' : 'eye'); el.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); },
  'demo-fill': el => { $('#login-email').value = el.dataset.email; $('#login-password').value = DEMO_PASSWORD; setFieldError('login-email', ''); setFieldError('login-password', ''); $('#login-form button[type=submit]').focus(); },
  'quick-login': el => loginAs(el.dataset.role),
  logout: confirmLogout,
  'edit-request': el => navigate('create', { id: el.dataset.id, from: appState.currentPage }),
  'cancel-request': el => cancelRequest(el.dataset.id),
  'cancel-form': () => navigate(appState.pageParams.id ? 'details' : 'dashboard', appState.pageParams.id ? { id: appState.pageParams.id, from: 'requests' } : {}),
  'save-draft': () => { appState.draft = readRequestForm(); save(); showToast('success', 'Draft saved.'); },
  approve: el => approveRequest(el.dataset.id), reject: el => rejectRequest(el.dataset.id), return: el => returnRequest(el.dataset.id),
  'save-priority': el => savePriority(el.dataset.id),
  'clear-filters': el => { appState.filters[el.dataset.key] = null; render(); },
  'view-team': el => showTeam(el.dataset.team),
  'resource-details': el => showResourceDetails(el.dataset.id),
  'notif-tab': el => { appState.ui.notifTab = el.dataset.tab; render(); },
  'notif-read': el => { markRead(el.dataset.id); render(); },
  'notif-readall': () => { visibleNotifications().forEach(n => { n.read = true; }); save(); render(); showToast('success', 'All notifications marked as read.'); },
  'notif-open': el => { const n = appState.notifications.find(x => x.id === el.dataset.id); markRead(n.id); navigate('details', { id: n.requestId, from: 'notifications' }); },
  'edit-profile': editProfile, 'change-password': changePassword,
  'avatar-placeholder': () => showToast('warning', 'Image upload is a placeholder in this prototype.'),
  'sim-loading': () => { navigate('dashboard'); appState.ui.loading = true; render(); clearTimeout(loadTimer); loadTimer = setTimeout(() => { appState.ui.loading = false; render(); }, 1800); },
  'sim-error': () => { appState.currentPage = 'dashboard'; appState.ui.error = true; render(); },
  retry: () => { appState.ui.error = false; render(); },
  'reset-data': () => openModal({ title: 'Reset demo data?', description: 'All requests, notifications, audit records and settings return to their starting values.', primaryLabel: 'Reset', secondaryLabel: 'Cancel', danger: true, onPrimary: () => { seedAll(); appState.currentUser = appState.users[appState.currentRole]; save(); navigate('dashboard'); showToast('success', 'Demo data reset.'); } }),
  'modal-close': () => closeModal(),
  'modal-backdrop': (el, e) => { if (e.target === el) closeModal(); },
  'modal-secondary': () => { const o = modalCtx && modalCtx.opts; closeModal(); if (o && o.onSecondary) o.onSecondary(); },
  'modal-primary': () => { const o = modalCtx && modalCtx.opts; if (!o) return; const keep = o.onPrimary ? o.onPrimary($('#modal-root')) : undefined; if (keep !== false) closeModal(); }
};
function switchRole(role) { appState.currentRole = role; appState.currentUser = appState.users[role]; appState.ui.drawerOpen = false; save(); navigate('dashboard'); }
function refreshRegion(key) {
  const el = $('#list-region'); if (!el) return;
  const fn = { requests: renderRequestsRegion, history: renderHistoryRegion, resources: renderResourcesRegion, audit: renderAuditRegion, lmdash: renderLmDashRegion }[key];
  if (fn) el.innerHTML = fn();
}
function setSetting(path, value) {
  if (path === 'theme') appState.settings.theme = value; else appState.settings.notify[path.split('.')[1]] = value;
  save(); if (path === 'theme') { render(); } else { const n = unreadCount(); /* badge updates on next render */ render(); }
}

/* Event delegation: one listener per event type */
function bindEvents() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]'); if (!el) return;
    const fn = ACTIONS[el.dataset.action]; if (fn) { if (el.tagName === 'A') e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target;
    if (f.dataset.form === 'login') handleLogin(); else if (f.dataset.form === 'request') handleRequestSubmit(f);
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.classList.contains('invalid')) setFieldError(t.id, '');
    if (t.dataset.filter !== undefined) { const key = t.closest('[data-filter-key]').dataset.filterKey; getFilters(key)[t.dataset.filter] = t.value; refreshRegion(key); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.change === 'role-switch') switchRole(t.value);
    else if (t.id === 'departmentId') { const d = DEPARTMENTS.find(x => x.id === t.value); $('#departmentName').value = d ? d.name : ''; setFieldError('departmentName', ''); }
    else if (t.dataset.setting) setSetting(t.dataset.setting, t.type === 'checkbox' ? t.checked : t.value);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (modalCtx) closeModal(); else if (appState.ui.drawerOpen) ACTIONS['close-drawer'](); }
    if (e.key === 'Tab' && modalCtx) { // keep focus inside the dialog
      const f = $$('#modal-root button, #modal-root input, #modal-root select, #modal-root textarea').filter(x => !x.disabled);
      if (!f.length) return; const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

/* 10. INIT ---------------------------------------------------------- */
function init() {
  if (!load()) { seedAll(); save(); }
  appState.currentPage = appState.currentUser ? 'dashboard' : 'landing';
  bindEvents(); render();
}
document.addEventListener('DOMContentLoaded', init);
