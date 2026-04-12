const NOTICE_FROM_EMAIL = 'gofarmawork@gmail.com';
const ADMIN_TOKEN_KEY = 'gofarmwork_admin_token';

const landlordName = document.getElementById('notice-landlord-name');
const noticeSubcopy = document.getElementById('notice-subcopy');
const fromEmailInput = document.getElementById('notice-from-email');
const toEmailInput = document.getElementById('notice-to-email');
const subjectInput = document.getElementById('notice-subject');
const jobsList = document.getElementById('notice-jobs-list');
const messageBox = document.getElementById('notice-message');
const sendBtn = document.getElementById('notice-send-btn');
const printBtn = document.getElementById('notice-print-btn');
const statusMessage = document.getElementById('notice-status');

let currentUser = null;
let currentJobs = [];

function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

async function adminRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const token = getAdminToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : await response.text().catch(() => '');

  if (!response.ok) {
    const message = typeof data === 'string'
      ? data.trim()
      : (data.msg || data.message || '');
    throw new Error(message || `Request failed (${response.status})`);
  }

  return data;
}

function getUserIdFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('userId') || '';
}

function formatCurrency(amount) {
  return `Rs ${Number(amount || 0).toFixed(0)}`;
}

function getJobFundingTotal(job) {
  return Number(job.landlordAmount || 0) * Number(job.totalWorkersNeeded || 1);
}

function buildNoticeMessage(user, jobs) {
  return [
    `Hello ${user.name || user.username || 'Landlord'},`,
    '',
    'This is a payment notice from GO FARM WORK.',
    'The following approved landlord jobs are still unpaid on your account:',
    ...jobs.map((job, index) => `${index + 1}. ${job.title} | ${job.location || '-'} | ${formatCurrency(job.landlordAmount)}/day x ${Number(job.totalWorkersNeeded || 1)} workers = ${formatCurrency(getJobFundingTotal(job))} | ${job.paymentStatus || 'unpaid'}`),
    '',
    'Please complete the pending payment for these jobs at the earliest.',
    '',
    'A PDF notice will be attached when the platform email is sent.'
  ].join('\n');
}

function renderJobs(jobs) {
  if (!jobs.length) {
    jobsList.innerHTML = '<p class="empty-state">No unpaid jobs found for this landlord.</p>';
    return;
  }

  jobsList.innerHTML = jobs
    .map(
      (job) => `
        <article class="admin-item-card">
          <div class="admin-item-top">
            <div>
              <h4>${job.title}</h4>
              <p>${job.location || '-'}</p>
            </div>
            <span class="status-pill status-unpaid">${job.paymentStatus || 'unpaid'}</span>
          </div>
          <p class="admin-meta">Landlord Amount: ${formatCurrency(job.landlordAmount)}/day</p>
          <p class="admin-meta">Workers Needed: ${Number(job.totalWorkersNeeded || 1)} | Male: ${Number(job.maleWorkersNeeded || 0)} | Female: ${Number(job.femaleWorkersNeeded || 0)}</p>
          <p class="admin-meta">Total Amount: ${formatCurrency(getJobFundingTotal(job))} (${formatCurrency(job.landlordAmount)} x ${Number(job.totalWorkersNeeded || 1)})</p>
          <p class="admin-meta">Posted: ${new Date(job.postedDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
        </article>
      `
    )
    .join('');
}

function renderNotice(user, jobs) {
  currentUser = user;
  currentJobs = jobs;

  landlordName.textContent = `Send notice to ${user.name || user.username || 'Landlord'}`;
  const grandTotal = jobs.reduce((sum, job) => sum + getJobFundingTotal(job), 0);
  noticeSubcopy.textContent = `${jobs.length} unpaid job${jobs.length === 1 ? '' : 's'} will be included in this notice. Total due: ${formatCurrency(grandTotal)}.`;
  fromEmailInput.value = NOTICE_FROM_EMAIL;
  toEmailInput.value = user.email || '';
  subjectInput.value = 'GO FARM WORK payment notice for unpaid landlord jobs';
  messageBox.value = buildNoticeMessage(user, jobs);
  renderJobs(jobs);
}

function openPdfPreview() {
  if (!currentUser) {
    return;
  }

  const rows = currentJobs
    .map((job, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${job.title}</td>
        <td>${job.location || '-'}</td>
        <td>${formatCurrency(job.landlordAmount)}/day x ${Number(job.totalWorkersNeeded || 1)} = ${formatCurrency(getJobFundingTotal(job))}</td>
        <td>${job.paymentStatus || 'unpaid'}</td>
      </tr>
    `)
    .join('');

  const preview = window.open('', '_blank', 'width=900,height=700');
  if (!preview) {
    statusMessage.textContent = 'Unable to open PDF preview window.';
    statusMessage.style.color = '#c2410c';
    return;
  }

  preview.document.open();
  preview.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Payment Notice PDF View</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 32px; color: #1f2937; }
        h1, h2, p { margin: 0 0 12px; }
        table { width: 100%; border-collapse: collapse; margin-top: 18px; }
        th, td { border: 1px solid #d1d5db; padding: 10px; text-align: left; }
        th { background: #f3f4f6; }
      </style>
    </head>
    <body>
      <h1>GO FARM WORK Payment Notice</h1>
      <p>From: ${NOTICE_FROM_EMAIL}</p>
      <p>To: ${currentUser.email || '-'}</p>
      <p>Landlord: ${currentUser.name || currentUser.username || 'Landlord'}</p>
      <p>${messageBox.value.replace(/\n/g, '<br>')}</p>
      <h2>Unpaid Jobs</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Job</th>
            <th>Location</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </body>
    </html>
  `);
  preview.document.close();
}

async function loadNoticePage() {
  const userId = getUserIdFromQuery();
  if (!userId) {
    landlordName.textContent = 'Landlord not selected';
    noticeSubcopy.textContent = 'Open this page from the admin approved section.';
    return;
  }

  try {
    const [users, jobs] = await Promise.all([
      adminRequest('/api/admin/users?status=approved'),
      adminRequest('/api/admin/jobs')
    ]);
    const user = users.find((item) => String(item._id) === String(userId));
    const unpaidJobs = jobs.filter(
      (job) => String(job?.postedBy?._id) === String(userId) && job.paymentStatus === 'unpaid'
    );

    if (!user) {
      throw new Error('Approved landlord not found.');
    }

    renderNotice(user, unpaidJobs);
  } catch (error) {
    landlordName.textContent = 'Unable to load notice';
    noticeSubcopy.textContent = error.message;
    statusMessage.textContent = error.message;
    statusMessage.style.color = '#c2410c';
  }
}

sendBtn?.addEventListener('click', async () => {
  if (!currentUser) {
    return;
  }

  statusMessage.textContent = 'Sending notice...';
  statusMessage.style.color = '#24543a';

  try {
    const result = await adminRequest(`/api/admin/users/${currentUser._id}/send-payment-notice`, {
      method: 'POST'
    });
    const accepted = Array.isArray(result.mailInfo?.accepted) ? result.mailInfo.accepted.join(', ') : '';
    const rejected = Array.isArray(result.mailInfo?.rejected) ? result.mailInfo.rejected.join(', ') : '';
    statusMessage.textContent = accepted
      ? `Notice accepted by Gmail for: ${accepted}${rejected ? ` | Rejected: ${rejected}` : ''}`
      : (result.msg || `Notice sent successfully to ${currentUser.email}.`);
  } catch (error) {
    statusMessage.textContent = error.message;
    statusMessage.style.color = '#c2410c';
  }
});

printBtn?.addEventListener('click', openPdfPreview);

loadNoticePage();
