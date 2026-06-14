 
Search 
/* ══════════════════════════════════════════════ 
STORAGE HELPERS (Track B: localStorage + JSON) 
══════════════════════════════════════════════ */ 
const STORAGE_KEY = 'brgy_clearance_requests'; 
function loadRequests() { 
try { 
const raw = localStorage.getItem(STORAGE_KEY); 
return raw ? JSON.parse(raw) : []; 
} catch (e) { 
console.error('Storage parse error:', e); 
return []; 
} 
} 
function saveRequests(data) { 
try { 
localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); 
return true; 
} catch (e) { 
console.error('Storage save error:', e); 
return false; 
} 
} 
/* ══════════════════════════════════════════════ 
ASYNC SIMULATION (Promise + async/await) 
══════════════════════════════════════════════ */ 
function simulateNetworkDelay(ms = 1400) { 
return new Promise(resolve => setTimeout(resolve, ms)); 
} 
async function asyncSaveRequest(requestData) { 
await simulateNetworkDelay(1400); 
const requests = loadRequests(); 
requests.push(requestData); 
const saved = saveRequests(requests); 
if (!saved) throw new Error('LocalStorage write failed'); 
return requestData; 
} 
/* ══════════════════════════════════════════════ 
DEBOUNCE 
══════════════════════════════════════════════ */ 
let searchTimer = null; 
function debounceSearch(val) { 
clearTimeout(searchTimer); 
searchTimer = setTimeout(() => { 
renderDashboard(currentFilter, val.toLowerCase().trim()); 
}, 300); 
} 
/* ══════════════════════════════════════════════ 
TOAST NOTIFICATIONS 
══════════════════════════════════════════════ */ 
function showToast(msg, type = 'default') { 
const container = document.getElementById('toastContainer'); 
const el = document.createElement('div'); 
el.className = `toast-item ${type}`; 
el.textContent = msg; 
container.appendChild(el); 
setTimeout(() => { 
el.style.animation = 'fadeOut 0.4s ease forwards'; 
setTimeout(() => el.remove(), 400); 
}, 3500); 
} 
/* ══════════════════════════════════════════════ 
TAB NAVIGATION 
══════════════════════════════════════════════ */ 
function showTab(tab) { 
document.querySelectorAll('.section').forEach(s => s.classList.remove('active')); 
document.querySelectorAll('.nav-tab-btn').forEach(b => b.classList.remove('active')); 
if (tab === 'public') { 
document.getElementById('sectionPublic').classList.add('active'); 
document.getElementById('tabPublic').classList.add('active'); 
} else if (tab === 'track') { 
document.getElementById('sectionTrack').classList.add('active'); 
document.getElementById('tabTrack').classList.add('active'); 
} else if (tab === 'admin') { 
document.getElementById('sectionAdmin').classList.add('active'); 
document.getElementById('tabAdmin').classList.add('active'); 
if (isLoggedIn) renderDashboard(); 
} 
} 
/* ══════════════════════════════════════════════ 
FORM: CLIENT-SIDE VALIDATION + FORMDATA API 
══════════════════════════════════════════════ */ 
document.getElementById('purpose').addEventListener('change', function () { 
const wrap = document.getElementById('otherPurposeWrap'); 
wrap.style.display = this.value === 'Other' ? 'block' : 'none'; 
if (this.value !== 'Other') { 
document.getElementById('otherPurpose').value = ''; 
} 
}); 
document.getElementById('clearanceForm').addEventListener('submit', async function (e) 
{ 
e.preventDefault(); // FormData API approach: prevent default submission 
const form = e.target; 
const errorBox = document.getElementById('formErrorFallback'); 
errorBox.classList.remove('show'); 
// ── HTML5 Constraint Validation API ── 
const fields = ['firstName', 'lastName', 'dob', 'civilStatus', 'address', 'contact', 'purpose']; 
let valid = true; 
fields.forEach(id => { 
const el = document.getElementById(id); 
if (!el.checkValidity()) { 
el.classList.add('is-invalid'); 
valid = false; 
} else { 
el.classList.remove('is-invalid'); 
} 
}); 
// Contact pattern 
const contact = document.getElementById('contact'); 
if (!contact.validity.valid) { 
contact.classList.add('is-invalid'); 
valid = false; 
} 
// Email optional but if filled must be valid 
const email = document.getElementById('email'); 
if (email.value && !email.validity.valid) { 
email.classList.add('is-invalid'); 
valid = false; 
} 
// Other purpose 
const purpose = document.getElementById('purpose').value; 
if (purpose === 'Other') { 
  const op = document.getElementById('otherPurpose'); 
  if (!op.value.trim()) { 
    op.classList.add('is-invalid'); 
    valid = false; 
  } else { 
    op.classList.remove('is-invalid'); 
  } 
} 
if (!valid) { 
  showToast('Please fill in all required fields correctly.', 'error'); 
  return; 
} 
const requestData = { 
  id: generateTrackingId(), 
firstName: sanitize(document.getElementById('firstName').value), 
lastName: sanitize(document.getElementById('lastName').value), 
dob: document.getElementById('dob').value, 
civilStatus: document.getElementById('civilStatus').value, 
address: sanitize(document.getElementById('address').value), 
contact: document.getElementById('contact').value, 
email: sanitize(document.getElementById('email').value), 
purpose: purpose === 'Other' 
? sanitize(document.getElementById('otherPurpose').value) 
: purpose, 
notes: sanitize(document.getElementById('notes').value), 
status: 'pending', 
submittedAt: new Date().toISOString(), 
}; 
// ── Disable button with spinner (async loading state) ── 
const btn = document.getElementById('submitBtn'); 
btn.disabled = true; 
btn.innerHTML = '<span class="spinner"></span> Submitting...'; 
try { 
  const saved = await asyncSaveRequest(requestData); 
  form.reset(); 
  document.getElementById('otherPurposeWrap').style.display = 'none'; 
  form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid')); 
  const existingTrack = document.getElementById('latestTrackingBox'); 
  if (existingTrack) existingTrack.remove(); 
  const wrapper = document.createElement('div'); 
  wrapper.id = 'latestTrackingBox'; 
  wrapper.innerHTML = `
    <div class="tracking-box">
      <div class="label">Your Tracking ID</div>
      <div class="track-id">${saved.id}</div>
      <div class="note">Save this ID to track your clearance status.</div>
    </div>`; 
  form.appendChild(wrapper); 
  showToast('Request submitted successfully!', 'success'); 
} catch (err) { 
  console.error('Submission error:', err); 
  errorBox.classList.add('show'); 
  showToast('Submission failed. Please try again.', 'error'); 
} finally { 
  btn.disabled = false; 
  btn.innerHTML = 'Submit Clearance Request'; 
} 
}); 
function sanitize(val) { 
return val ? String(val).replace(/[<>"'`]/g, '').trim() : ''; 
} 
function generateTrackingId() { 
const now = new Date(); 
const date = now.toISOString().slice(0, 10).replace(/-/g, ''); 
const rand = Math.random().toString(36).substring(2, 6).toUpperCase(); 
return `BRY-${date}-${rand}`; 
} 
/* ══════════════════════════════════════════════ 
TRACK REQUEST 
══════════════════════════════════════════════ */ 
function trackRequest() { 
  const id = document.getElementById('trackIdInput').value.toUpperCase().trim(); 
  const result = document.getElementById('trackResult'); 
  if (!id) { 
    result.innerHTML = '<p style="color:var(--red);font-size:0.85rem;">Please enter a Tracking ID.</p>'; 
    return; 
  } 
  const requests = loadRequests(); 
  const req = requests.find(r => r.id === id); 
  if (!req) { 
    result.innerHTML = `
      <div class="error-fallback show">
        <div class="icon"></div>
        <div class="msg"><strong>Not Found</strong> No record matches Tracking ID: <em>${id}</em></div>
      </div>`; 
    return; 
  } 
  result.innerHTML = `
    <div style="background:#fff;border:1px solid var(--border);border-radius:10px;padding:20px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
        <div style="font-family:'Playfair Display',serif;font-size:1rem;color:var(--navy);">${req.firstName} ${req.lastName}</div>
        <span class="status-badge ${req.status}">${req.status.toUpperCase()}</span>
      </div>
      <div class="detail-grid">
        <div class="detail-item"><div class="lbl">Tracking ID</div><div class="val" style="font-family:monospace;">${req.id}</div></div>
        <div class="detail-item"><div class="lbl">Purpose</div><div class="val">${req.purpose}</div></div>
        <div class="detail-item"><div class="lbl">Submitted</div><div class="val">${formatDate(req.submittedAt)}</div></div>
        <div class="detail-item"><div class="lbl">Contact</div><div class="val">${req.contact}</div></div>
      </div>
    </div>`;
}
 
/* ══════════════════════════════════════════════ 
ADMIN AUTH 
══════════════════════════════════════════════ */ 
let isLoggedIn = false; 
const ADMIN_CREDS = { user: 'admin', pass: 'barangay2026' }; 
function doLogin() { 
const u = document.getElementById('adminUser').value.trim(); 
const p = document.getElementById('adminPass').value; 
const err = document.getElementById('loginError'); 
if (u === ADMIN_CREDS.user && p === ADMIN_CREDS.pass) { 
isLoggedIn = true; 
err.style.display = 'none'; 
document.getElementById('loginPanel').style.display = 'none'; 
document.getElementById('dashboardPanel').style.display = 'block'; 
document.getElementById('dashDate').textContent = 
new Date().toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', 
day: 'numeric' }); 
renderDashboard(); 
} else { 
err.style.display = 'block'; 
document.getElementById('adminPass').value = ''; 
} 
} 
function doLogout() { 
isLoggedIn = false; 
document.getElementById('loginPanel').style.display = 'flex'; 
document.getElementById('dashboardPanel').style.display = 'none'; 
document.getElementById('adminUser').value = ''; 
document.getElementById('adminPass').value = ''; 
} 
/* ══════════════════════════════════════════════ 
DASHBOARD RENDER 
══════════════════════════════════════════════ */ 
let currentFilter = 'all'; 
function setFilter(f) { 
currentFilter = f; 
document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active')); 
document.getElementById('f' + f.charAt(0).toUpperCase() + 
f.slice(1)).classList.add('active'); 
renderDashboard(f, document.getElementById('searchInput').value.toLowerCase()); 
} 
function renderDashboard(filter = currentFilter, search = '') {
  const requests = loadRequests();
  document.getElementById('statTotal').textContent = requests.length;
  document.getElementById('statPending').textContent = requests.filter(r => r.status === 'pending').length;
  document.getElementById('statApproved').textContent = requests.filter(r => r.status === 'approved').length;
  document.getElementById('statRejected').textContent = requests.filter(r => r.status === 'rejected').length;
  let filtered = requests;
  if (filter !== 'all') filtered = filtered.filter(r => r.status === filter);
  if (search) {
    filtered = filtered.filter(r => {
      const fullName = `${r.firstName} ${r.lastName}`.toLowerCase();
      return fullName.includes(search) || r.id.toLowerCase().includes(search);
    });
  }
  filtered.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  const list = document.getElementById('requestsList');
  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="icon"></div><p>No requests found for the selected filter.</p></div>`;
    return;
  }
  list.innerHTML = filtered.map(req => {
    const notesRow = req.notes ? `<div class="detail-item" style="grid-column:1/-1"><div class="lbl">Notes</div><div class="val">${req.notes}</div></div>` : '';
    const approveBtn = req.status !== 'approved' ? `<button class="btn-action approve" onclick="updateStatus('${req.id}','approved')">Approve</button>` : '';
    const rejectBtn = req.status !== 'rejected' ? `<button class="btn-action reject" onclick="updateStatus('${req.id}','rejected')">Reject</button>` : '';
    return `
      <div class="request-card" id="card_${req.id}">
        <div class="request-card-header" onclick="toggleCard('${req.id}')">
          <div class="req-avatar">${(req.firstName[0] || '').toUpperCase()}${(req.lastName[0] || '').toUpperCase()}</div>
          <div class="req-info">
            <div class="name">${req.firstName} ${req.lastName}</div>
            <div class="meta">
              <span>🪪 ${req.id}</span>
              <span>${formatDate(req.submittedAt)}</span>
              <span>${req.purpose}</span>
            </div>
          </div>
          <span class="status-badge ${req.status}">${req.status}</span>
        </div>
        <div class="request-card-body" id="body_${req.id}">
          <div class="detail-grid">
            <div class="detail-item"><div class="lbl">Full Name</div><div class="val">${req.firstName} ${req.lastName}</div></div>
            <div class="detail-item"><div class="lbl">Date of Birth</div><div class="val">${req.dob || '—'}</div></div>
            <div class="detail-item"><div class="lbl">Civil Status</div><div class="val">${req.civilStatus}</div></div>
            <div class="detail-item"><div class="lbl">Contact</div><div class="val">${req.contact}</div></div>
            <div class="detail-item"><div class="lbl">Address</div><div class="val">${req.address}</div></div>
            <div class="detail-item"><div class="lbl">Email</div><div class="val">${req.email || '—'}</div></div>
            <div class="detail-item"><div class="lbl">Purpose</div><div class="val">${req.purpose}</div></div>
            <div class="detail-item"><div class="lbl">Submitted</div><div class="val">${formatDate(req.submittedAt)}</div></div>
            ${notesRow}
          </div>
          <div class="action-row">${approveBtn}${rejectBtn}<button class="btn-action delete" onclick="deleteRequest('${req.id}')">Delete</button></div>
        </div>
      </div>`;
  }).join('');
}
 
 
function toggleCard(id) { 
  const body = document.getElementById('body_' + id); 
  body.classList.toggle('open'); 
} 
function updateStatus(id, status) { 
const requests = loadRequests(); 
const idx = requests.findIndex(r => r.id === id); 
if (idx === -1) return; 
requests[idx].status = status; 
saveRequests(requests); 
showToast(`Request ${id} marked as ${status}.`, status === 'approved' ? 'success' : 
'error'); 
renderDashboard(); 
} 
function deleteRequest(id) { 
if (!confirm('Delete this clearance request? This cannot be undone.')) return; 
const requests = loadRequests().filter(r => r.id !== id); 
saveRequests(requests); 
showToast('Request deleted.', 'default'); 
renderDashboard(); 
} 
/* ══════════════════════════════════════════════ 
UTILS 
══════════════════════════════════════════════ */ 
function formatDate(iso) { 
if (!iso) return '—'; 
return new Date(iso).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 
'numeric', hour: '2-digit', minute: '2-digit' }); 
} 
/* ══════════════════════════════════════════════ 
SEED DEMO DATA (first load only) 
══════════════════════════════════════════════ */ 
(function seedDemo() { 
if (loadRequests().length > 0) return; 
const demos = [
  {
    id: 'BRY-20260601-DEMO1',
    firstName: 'Maria',
    lastName: 'Santos',
    dob: '1990-04-12',
    civilStatus: 'Married',
    address: 'Purok 2, Bantay, Ilocos Sur',
    contact: '09171234567',
    email: 'maria@email.com',
    purpose: 'Employment / Job Application',
    notes: 'Urgently needed for job application submission this week.',
    status: 'pending',
    submittedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'BRY-20260602-DEMO2',
    firstName: 'Jose',
    lastName: 'Reyes',
    dob: '1985-08-22',
    civilStatus: 'Single',
    address: 'Blk 5 Lot 3, Bantay, Ilocos Sur',
    contact: '09289876543',
    email: '',
    purpose: 'Business Permit',
    notes: '',
    status: 'approved',
    submittedAt: new Date(Date.now() - 172800000).toISOString(),
  },
  {
    id: 'BRY-20260603-DEMO3',
    firstName: 'Ana',
    lastName: 'Cruz',
    dob: '1998-01-30',
    civilStatus: 'Single',
    address: 'Zone 4, Bantay, Ilocos Sur',
    contact: '09154321098',
    email: 'ana.cruz@email.com',
    purpose: 'School / Academic Enrollment',
    notes: '',
    status: 'rejected',
    submittedAt: new Date(Date.now() - 259200000).toISOString(),
  },
  {
    id: 'BRY-20260604-DEMO4',
    firstName: 'Roberto',
    lastName: 'Lim',
    dob: '1975-11-05',
    civilStatus: 'Married',
    address: 'Purok 7, Bantay, Ilocos Sur',
    contact: '09361112233',
    email: '',
    purpose: 'Government ID / Benefits',
    notes: 'For SSS ID application.',
    status: 'pending',
    submittedAt: new Date(Date.now() - 43200000).toISOString(),
  },
]; 
saveRequests(demos); 
})(); 
