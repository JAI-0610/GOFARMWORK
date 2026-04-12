const adminLoginCard = document.getElementById('admin-login-card');
const adminDashboard = document.getElementById('admin-dashboard');
const adminLoginForm = document.getElementById('admin-login-form');
const adminLoginMessage = document.getElementById('admin-login-message');
const adminEmailInput = document.getElementById('admin-email');
const adminPasswordInput = document.getElementById('admin-password');
const adminSessionEmail = document.getElementById('admin-session-email');
const adminSummary = document.getElementById('admin-summary');
const adminUsersList = document.getElementById('admin-users-list');
const adminApprovedUsersList = document.getElementById('admin-approved-users-list');
const adminRejectedUsersList = document.getElementById('admin-rejected-users-list');
const adminJobsList = document.getElementById('admin-jobs-list');
const adminActivityList = document.getElementById('admin-activity-list');
const adminUsersHeading = document.getElementById('admin-users-heading');
const adminUsersSubcopy = document.getElementById('admin-users-subcopy');
const userSearchInput = document.getElementById('user-search-input');
const userFilterBtn = document.getElementById('user-filter-btn');
const adminRefreshBtn = document.getElementById('admin-refresh-btn');
const adminLogoutBtn = document.getElementById('admin-logout-btn');

const ADMIN_TOKEN_KEY = 'gofarmwork_admin_token';
const ADMIN_EMAIL_KEY = 'gofarmwork_admin_email';
const adminState = {
  approvedUsers: [],
  allJobs: []
};

function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

function setAdminSession(token, email) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(ADMIN_EMAIL_KEY, email);
}

function clearAdminSession() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_EMAIL_KEY);
}

function setLoginMessage(message, isError = false) {
  adminLoginMessage.textContent = message;
  adminLoginMessage.style.color = isError ? '#c2410c' : '#24543a';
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
    throw new Error(message || `Admin request failed (${response.status})`);
  }

  return data;
}

function formatDate(value) {
  if (!value) {
    return 'Not available';
  }

  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

function formatUserRole(user) {
  return user.userType === 'hire' ? 'Landlord' : 'Worker';
}

function renderSummaryCards(summary) {
  const items = [
    ['Total users', summary.totalUsers],
    ['Pending approvals', summary.pendingUsers],
    ['Approved users', summary.approvedUsers],
    ['Rejected users', summary.rejectedUsers],
    ['Total jobs', summary.totalJobs],
    ['Open jobs', summary.openJobs],
    ['Assigned jobs', summary.assignedJobs],
    ['Paid out jobs', summary.paidOutJobs]
  ];

  adminSummary.innerHTML = items
    .map(
      ([label, value]) => `
        <article class="admin-stat-card">
          <span>${label}</span>
          <strong>${value}</strong>
        </article>
      `
    )
    .join('');
}

function updatePendingSectionMeta(count, search = '') {
  if (!adminUsersHeading || !adminUsersSubcopy) {
    return;
  }

  adminUsersHeading.textContent = 'Pending user requests';
  adminUsersSubcopy.textContent = count
    ? `${count} pending user request${count === 1 ? '' : 's'} ${search ? 'matched your search.' : 'ready for review.'}`
    : search
      ? 'No pending users matched your search.'
      : 'No pending requests right now.';
}

function getLandlordPaymentSummary(jobs = []) {
  const summary = {
    totalJobs: jobs.length,
    unpaidJobs: 0,
    orderCreatedJobs: 0,
    paidJobs: 0,
    paidOutJobs: 0
  };

  jobs.forEach((job) => {
    switch (job.paymentStatus) {
      case 'paid_to_worker':
        summary.paidOutJobs += 1;
        break;
      case 'paid':
      case 'payout_pending':
        summary.paidJobs += 1;
        break;
      case 'order_created':
        summary.orderCreatedJobs += 1;
        break;
      default:
        summary.unpaidJobs += 1;
        break;
    }
  });

  return summary;
}

function getLandlordPaymentMarkup(user, jobsByLandlord) {
  if (user.userType !== 'hire') {
    return '';
  }

  const landlordJobs = jobsByLandlord.get(String(user._id)) || [];
  const paymentSummary = getLandlordPaymentSummary(landlordJobs);
  const statusClass = paymentSummary.unpaidJobs > 0
    ? 'unpaid'
    : paymentSummary.orderCreatedJobs > 0
      ? 'order_created'
      : paymentSummary.totalJobs > 0
        ? 'paid'
        : 'pending';
  const statusLabel = paymentSummary.unpaidJobs > 0
    ? 'Unpaid jobs pending'
    : paymentSummary.orderCreatedJobs > 0
      ? 'Payment started'
      : paymentSummary.totalJobs > 0
        ? 'Paid'
        : 'No jobs yet';
  const noticeButton = paymentSummary.unpaidJobs > 0
    ? `<a class="secondary-btn compact-btn admin-notice-link" href="/notice.html?userId=${encodeURIComponent(user._id)}">Open Notice Page</a>`
    : '';

  return `
    <div class="admin-payment-block">
      <div class="admin-item-top">
        <p class="admin-meta">Landlord payment status</p>
        <span class="status-pill status-${statusClass}">${statusLabel}</span>
      </div>
      <p class="admin-meta">Jobs posted: ${paymentSummary.totalJobs} | Unpaid: ${paymentSummary.unpaidJobs} | Payment started: ${paymentSummary.orderCreatedJobs} | Paid: ${paymentSummary.paidJobs} | Paid out: ${paymentSummary.paidOutJobs}</p>
      ${noticeButton}
    </div>
  `;
}

function renderPendingUsers(users) {
  if (!users.length) {
    adminUsersList.innerHTML = '<p class="empty-state">No pending users found.</p>';
    return;
  }

  adminUsersList.innerHTML = users
    .map(
      (user) => `
        <article class="admin-item-card">
          <div class="admin-item-top">
            <div>
              <h4>${user.name}</h4>
              <p>${user.email}</p>
            </div>
            <span class="status-pill status-${user.approvalStatus || 'pending'}">${user.approvalStatus || 'pending'}</span>
          </div>
          <p class="admin-meta">${formatUserRole(user)} - ${user.phone}</p>
          <p class="admin-meta">Joined ${formatDate(user.joinDate)}</p>
          <p class="admin-notes">${user.approvalNotes || 'No admin note added yet.'}</p>
          <div class="admin-actions">
            <button class="primary-btn compact-btn" data-user-id="${user._id}" data-status="approved" type="button">Approve</button>
            <button class="secondary-btn compact-btn" data-user-id="${user._id}" data-status="rejected" type="button">Reject</button>
          </div>
        </article>
      `
    )
    .join('');
}

function renderStatusUsers(users, container, status, jobsByLandlord) {
  if (!container) {
    return;
  }

  if (!users.length) {
    container.innerHTML = `<p class="empty-state">No ${status} users found.</p>`;
    return;
  }

  container.innerHTML = users
    .map((user) => {
      const primaryActionLabel = status === 'approved' ? 'Reject' : 'Approve';
      const primaryActionStatus = status === 'approved' ? 'rejected' : 'approved';
      const adminTimestamp = user.approvedAt ? formatDate(user.approvedAt) : 'Not available';
      const paymentMarkup = status === 'approved' ? getLandlordPaymentMarkup(user, jobsByLandlord) : '';

      return `
        <article class="admin-item-card">
          <div class="admin-item-top">
            <div>
              <h4>${user.name}</h4>
              <p>${user.email}</p>
            </div>
            <span class="status-pill status-${user.approvalStatus || status}">${user.approvalStatus || status}</span>
          </div>
          <p class="admin-meta">${formatUserRole(user)} - ${user.phone}</p>
          <p class="admin-meta">Joined ${formatDate(user.joinDate)}</p>
          <p class="admin-meta">${status === 'approved' ? 'Approved' : 'Updated'} ${adminTimestamp}${user.approvedBy ? ` by ${user.approvedBy}` : ''}</p>
          <p class="admin-notes">${user.approvalNotes || 'No admin note added yet.'}</p>
          ${paymentMarkup}
          <div class="admin-actions">
            <button class="${status === 'approved' ? 'secondary-btn' : 'primary-btn'} compact-btn" data-user-id="${user._id}" data-status="${primaryActionStatus}" type="button">${primaryActionLabel}</button>
            <button class="ghost-btn compact-btn" data-user-id="${user._id}" data-status="pending" type="button">Mark Pending</button>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderJobs(jobs) {
  if (!jobs.length) {
    adminJobsList.innerHTML = '<p class="empty-state">No jobs available.</p>';
    return;
  }

  adminJobsList.innerHTML = jobs
    .slice(0, 12)
    .map(
      (job) => `
        <article class="admin-item-card">
          <div class="admin-item-top">
            <div>
              <h4>${job.title}</h4>
              <p>${job.location}</p>
            </div>
            <span class="status-pill status-${job.status}">${job.status}</span>
          </div>
          <p class="admin-meta">Posted by ${job.postedBy?.name || job.postedBy?.username || 'Unknown'}</p>
          <p class="admin-meta">Payment ${job.paymentStatus} - Applicants ${job.applicants?.length || 0}</p>
          <p class="admin-meta">Assigned worker: ${job.assignedWorker?.name || job.assignedWorker?.username || 'Not assigned'}</p>
        </article>
      `
    )
    .join('');
}

function renderActivity(activity) {
  if (!activity.length) {
    adminActivityList.innerHTML = '<p class="empty-state">No recent activity yet.</p>';
    return;
  }

  adminActivityList.innerHTML = activity
    .map(
      (item) => `
        <article class="activity-row">
          <div>
            <h4>${item.title}</h4>
            <p>${item.detail}</p>
          </div>
          <span>${formatDate(item.createdAt)}</span>
        </article>
      `
    )
    .join('');
}

async function loadOverview() {
  const overview = await adminRequest('/api/admin/overview');
  renderSummaryCards(overview.summary);
  renderJobs(overview.recentJobs);
  renderActivity(overview.activity);
  return overview;
}

function createSearchParams(search = '') {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.set('search', search.trim());
  }

  return params;
}

async function loadApprovalSections() {
  const search = userSearchInput?.value.trim() || '';
  const params = createSearchParams(search);
  const baseQuery = params.toString();
  const withStatus = (status) => {
    const next = new URLSearchParams(baseQuery);
    next.set('status', status);
    return next.toString();
  };

  const [pendingUsers, approvedUsers, rejectedUsers, allJobs] = await Promise.all([
    adminRequest(`/api/admin/users?${withStatus('pending')}`),
    adminRequest(`/api/admin/users?${withStatus('approved')}`),
    adminRequest(`/api/admin/users?${withStatus('rejected')}`),
    adminRequest('/api/admin/jobs')
  ]);

  const jobsByLandlord = new Map();
  allJobs.forEach((job) => {
    const landlordId = job?.postedBy?._id;
    if (!landlordId) {
      return;
    }

    const key = String(landlordId);
    if (!jobsByLandlord.has(key)) {
      jobsByLandlord.set(key, []);
    }

    jobsByLandlord.get(key).push(job);
  });

  updatePendingSectionMeta(pendingUsers.length, search);
  renderPendingUsers(pendingUsers);
  renderStatusUsers(approvedUsers, adminApprovedUsersList, 'approved', jobsByLandlord);
  renderStatusUsers(rejectedUsers, adminRejectedUsersList, 'rejected', jobsByLandlord);
  adminState.approvedUsers = approvedUsers;
  adminState.allJobs = allJobs;

  return {
    pendingUsers,
    approvedUsers,
    rejectedUsers,
    allJobs
  };
}

function showDashboard() {
  adminLoginCard.classList.add('hidden');
  adminDashboard.classList.remove('hidden');
  adminSessionEmail.textContent = localStorage.getItem(ADMIN_EMAIL_KEY) || '';
}

function showLogin() {
  adminDashboard.classList.add('hidden');
  adminLoginCard.classList.remove('hidden');
}

async function handleNoticeDownload(userId) {
  try {
    await adminRequest(`/api/admin/users/${userId}/send-payment-notice`, {
      method: 'POST'
    });
    window.alert('Payment notice email sent successfully.');
  } catch (error) {
    const message = /Cannot POST .*send-payment-notice/i.test(error.message)
      ? 'Send Notice is not active on the running backend yet. Restart the backend server, then try again.'
      : error.message;
    window.alert(message);
  }
}

async function bootstrapAdmin() {
  const token = getAdminToken();

  if (!token) {
    showLogin();
    return;
  }

  try {
    const session = await adminRequest('/api/admin/me');
    localStorage.setItem(ADMIN_EMAIL_KEY, session.admin.email);
    showDashboard();
    await loadOverview();
    await loadApprovalSections();
  } catch (error) {
    clearAdminSession();
    showLogin();
  }
}

adminLoginForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  setLoginMessage('Signing in...');

  try {
    const data = await adminRequest('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({
        email: adminEmailInput.value.trim(),
        password: adminPasswordInput.value
      })
    });

    setAdminSession(data.token, data.admin.email);
    setLoginMessage('');
    showDashboard();
    await loadOverview();
    await loadApprovalSections();
  } catch (error) {
    setLoginMessage(error.message, true);
  }
});

userFilterBtn?.addEventListener('click', async () => {
  try {
    await loadApprovalSections();
  } catch (error) {
    adminUsersList.innerHTML = `<p class="empty-state">${error.message}</p>`;
  }
});

adminRefreshBtn?.addEventListener('click', async () => {
  try {
    await loadOverview();
    await loadApprovalSections();
  } catch (error) {
    adminActivityList.innerHTML = `<p class="empty-state">${error.message}</p>`;
  }
});

adminLogoutBtn?.addEventListener('click', () => {
  clearAdminSession();
  showLogin();
});

document.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-user-id]');
  if (!button) {
    return;
  }

  try {
    await adminRequest(`/api/admin/users/${button.dataset.userId}/approval`, {
      method: 'PATCH',
      body: JSON.stringify({ approvalStatus: button.dataset.status, approvalNotes: '' })
    });

    await loadApprovalSections();
    await loadOverview();
  } catch (error) {
    window.alert(error.message);
  }
});

bootstrapAdmin();
