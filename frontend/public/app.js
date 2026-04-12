const authScreen = document.getElementById('auth-screen');
const splashScreen = document.getElementById('splash-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const registerForm = document.getElementById('register-form');
const loginForm = document.getElementById('login-form');
const jobForm = document.getElementById('job-form');
const responseBox = document.getElementById('response-box');
const tokenState = document.getElementById('token-state');
const apiStatus = document.getElementById('api-status');
const dbStatus = document.getElementById('db-status');
const logoutBtn = document.getElementById('logout-btn');
const tabs = document.querySelectorAll('.tab');
const rolePills = document.querySelectorAll('.role-pill');
const loginRole = document.getElementById('login-role');
const dashboardTitle = document.getElementById('dashboard-title');
const welcomeHeading = document.getElementById('welcome-heading');
const welcomeCopy = document.getElementById('welcome-copy');
const accountBadge = document.getElementById('account-badge');
const accountName = document.getElementById('account-name');
const profileData = document.getElementById('profile-data');
const sessionMessage = document.getElementById('session-message');
const jobsList = document.getElementById('jobs-list');
const jobsPanel = document.getElementById('jobs-panel');
const jobsPanelTitle = document.getElementById('jobs-panel-title');
const jobsPanelCopy = document.getElementById('jobs-panel-copy');
const landlordPanel = document.getElementById('landlord-panel');
const searchInput = document.getElementById('search-input');
const splashQuotes = document.getElementById('splash-quotes');
const dashboardQuotes = document.getElementById('dashboard-quotes');
const profileBtn = document.getElementById('profile-btn');
const settingsBtn = document.getElementById('settings-btn');
const accountMenu = document.querySelector('.account-menu');
const directoryLink = document.getElementById('directory-link');
const categoryButtons = document.querySelectorAll('[data-category]');
const statJobCount = document.getElementById('stat-job-count');
const statWorkerView = document.getElementById('stat-worker-view');
const statAmountLabel = document.getElementById('stat-amount-label');
const statAmountCopy = document.getElementById('stat-amount-copy');
const registerUserType = registerForm.querySelector('select[name="userType"]');
const loginFaceSection = document.getElementById('login-face-section');
const registerFaceSection = document.getElementById('register-face-section');
const settingsFaceSection = document.getElementById('settings-face-section');
const settingsLinkedAccountShell = document.getElementById('settings-linked-account-shell');
const modalBackdrop = document.getElementById('modal-backdrop');
const profileModal = document.getElementById('profile-modal');
const settingsModal = document.getElementById('settings-modal');
const settingsForm = document.getElementById('settings-form');
const settingsNameInput = document.getElementById('settings-name');
const settingsPhoneInput = document.getElementById('settings-phone');
const settingsEmailInput = document.getElementById('settings-email');
const settingsUsernameInput = document.getElementById('settings-username');
const settingsLinkedAccountInput = document.getElementById('settings-linked-account');
const modalCloseButtons = document.querySelectorAll('[data-close-modal]');
const profileAvatar = document.getElementById('profile-avatar');
const profileAvatarFallback = document.getElementById('profile-avatar-fallback');
const profileModalName = document.getElementById('profile-modal-name');
const profileModalUsername = document.getElementById('profile-modal-username');
const profileModalEmail = document.getElementById('profile-modal-email');
const profileModalPhone = document.getElementById('profile-modal-phone');
const profileModalRole = document.getElementById('profile-modal-role');
const profileModalStatus = document.getElementById('profile-modal-status');
const jobTitleInput = jobForm?.querySelector('input[name="title"]');
const jobCategoryInput = jobForm?.querySelector('input[name="category"]');

const TOKEN_KEY = 'gofarmwork_token';
const USER_KEY = 'gofarmwork_user';
const SELECTED_WORKER_KEY = 'gofarmwork_selected_worker';

const quoteItems = [
  'Work with trust, grow with pride',
  'Nearby farm jobs for every season',
  'Landlords and workers in one simple place',
  'Daily wages, plantation work, livestock, and more'
];

const categoryJobTitles = {
  Flowers: 'Flower field worker',
  Fruits: 'Fruit harvesting helper',
  "Cotton's": 'Cotton field worker',
  "Veggies'": 'Vegetable farm helper',
  Coconut: 'Coconut harvesting helper',
  'Bettle Net': 'Betel leaf plantation worker',
  Coffee: 'Coffee estate worker',
  Tea: 'Tea plantation worker',
  Rubber: 'Rubber tapping worker',
  'Machinary works': 'Farm machinery operator',
  'Live stocks': 'Livestock farm helper'
};

let currentCategory = '';

const cameraState = {
  login: { stream: null, photo: '' },
  register: { stream: null, photo: '' },
  settings: { stream: null, photo: '' }
};

const cameraElements = {
  login: {
    section: loginFaceSection,
    video: document.getElementById('login-camera-video'),
    preview: document.getElementById('login-camera-preview'),
    canvas: document.getElementById('login-camera-canvas'),
    start: document.getElementById('login-start-camera'),
    capture: document.getElementById('login-capture-photo'),
    retake: document.getElementById('login-retake-photo')
  },
  register: {
    section: registerFaceSection,
    video: document.getElementById('register-camera-video'),
    preview: document.getElementById('register-camera-preview'),
    canvas: document.getElementById('register-camera-canvas'),
    start: document.getElementById('register-start-camera'),
    capture: document.getElementById('register-capture-photo'),
    retake: document.getElementById('register-retake-photo')
  },
  settings: {
    section: settingsFaceSection,
    video: document.getElementById('settings-camera-video'),
    preview: document.getElementById('settings-camera-preview'),
    canvas: document.getElementById('settings-camera-canvas'),
    start: document.getElementById('settings-start-camera'),
    capture: document.getElementById('settings-capture-photo'),
    retake: document.getElementById('settings-retake-photo')
  }
};

function setMessage(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  responseBox.textContent = text;
  if (sessionMessage) {
    sessionMessage.textContent = text;
  }
}

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getStoredUser() {
  const rawUser = localStorage.getItem(USER_KEY);
  if (!rawUser) return null;

  try {
    return JSON.parse(rawUser);
  } catch (error) {
    localStorage.removeItem(USER_KEY);
    return null;
  }
}

function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function populateMarquee(target) {
  target.innerHTML = '';
  [...quoteItems, ...quoteItems].forEach((quote) => {
    const item = document.createElement('span');
    item.textContent = quote;
    target.appendChild(item);
  });
}

function updateTokenState(user) {
  tokenState.textContent = getToken() && user ? `${user.username || user.email} logged in` : 'Not logged in';
}

function resetJobFilters() {
  currentCategory = '';
  if (searchInput) {
    searchInput.value = '';
  }
}

function renderDashboard(user) {
  const isLandlord = user?.userType === 'hire';
  dashboardTitle.textContent = isLandlord ? 'Landlord Page' : 'Worker Page';
  welcomeHeading.textContent = isLandlord ? 'Add work with wages and manage local hiring' : 'Landlords available with jobs';
  welcomeCopy.textContent = isLandlord
    ? 'Post farm jobs, set wages, and reach workers nearby with a simple listing flow.'
    : 'Search farm categories, explore nearby opportunities, and find landlords who have available jobs.';
  accountBadge.textContent = isLandlord ? 'Landlord' : 'Worker';
  accountName.textContent = user?.name || 'Guest';
  profileData.textContent = user ? `${user.name} | ${user.username} | ${user.phone || 'No phone'}` : '-';
  jobsPanelTitle.textContent = isLandlord ? 'Your posted jobs' : 'Landlords available with jobs';
  jobsPanelCopy.textContent = isLandlord
    ? 'Review the jobs you have posted, including payment and publishing status.'
    : 'Explore available farm jobs posted by landlords.';
  if (directoryLink) {
    directoryLink.textContent = isLandlord ? 'Workers' : 'Landlords';
    directoryLink.href = isLandlord ? '/workers.html?mode=workers' : '/workers.html';
  }
  if (statAmountLabel) {
    statAmountLabel.textContent = isLandlord ? 'Landlord pay view' : 'Worker pay view';
  }
  if (statAmountCopy) {
    statAmountCopy.textContent = isLandlord ? 'daily amount entered by you' : 'daily wage shown to workers';
  }
  landlordPanel.classList.toggle('hidden', !isLandlord);
  searchInput.placeholder = isLandlord
    ? 'Search your posted jobs by title, category, location, or status'
    : 'Search crops, work types, wages, or nearby jobs';
  updateTokenState(user);
}

function prefillJobForm(category) {
  if (!jobForm || !jobTitleInput || !jobCategoryInput) {
    return;
  }

  const normalizedCategory = String(category || '').trim();
  if (!normalizedCategory) {
    return;
  }

  jobCategoryInput.value = normalizedCategory;

  const suggestedTitle = categoryJobTitles[normalizedCategory] || `${normalizedCategory} work helper`;
  if (!jobTitleInput.value.trim()) {
    jobTitleInput.value = suggestedTitle;
  }

  landlordPanel.classList.remove('hidden');
  jobTitleInput.focus();
  jobForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateStats(jobs = []) {
  const isLandlord = getStoredUser()?.userType === 'hire';
  if (statJobCount) {
    statJobCount.textContent = String(jobs.length);
  }

  const visibleAmounts = jobs
    .map((job) => Number(
      isLandlord
        ? job.landlordAmount || 0
        : job.workerAmount || Number(String(job.budget || '').replace(/[^0-9.]/g, '')) || 0
    ))
    .filter((amount) => Number.isFinite(amount) && amount > 0);

  if (statWorkerView) {
    const avgVisibleAmount = visibleAmounts.length
      ? Math.round(visibleAmounts.reduce((sum, amount) => sum + amount, 0) / visibleAmounts.length)
      : 0;
    statWorkerView.textContent = `Rs ${avgVisibleAmount}`;
  }
}

function showScreen(name) {
  authScreen.classList.toggle('hidden', name !== 'auth');
  splashScreen.classList.toggle('hidden', name !== 'splash');
  dashboardScreen.classList.toggle('hidden', name !== 'dashboard');
}

function stopCamera(mode) {
  const state = cameraState[mode];
  const elements = cameraElements[mode];
  if (!state || !elements) return;

  if (state.stream) {
    state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
  }

  if (elements.video) {
    elements.video.srcObject = null;
  }
}

async function startCamera(mode) {
  const state = cameraState[mode];
  const elements = cameraElements[mode];
  if (!state || !elements || !navigator.mediaDevices?.getUserMedia) {
    setMessage('Camera access is not available in this browser.');
    return;
  }

  stopCamera(mode);

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user' },
      audio: false
    });

    state.stream = stream;
    elements.video.srcObject = stream;
    elements.video.classList.remove('hidden');
    elements.preview.classList.add('hidden');
  } catch (error) {
    setMessage('Unable to access the camera. Please allow camera permission and try again.');
  }
}

function resetCameraPhoto(mode, keepPreview = false) {
  const state = cameraState[mode];
  const elements = cameraElements[mode];
  if (!state || !elements) return;

  state.photo = '';
  elements.preview.src = '';
  elements.preview.classList.toggle('hidden', !keepPreview);
  elements.retake.classList.add('hidden');
  elements.video.classList.remove('hidden');
}

function captureCameraPhoto(mode) {
  const state = cameraState[mode];
  const elements = cameraElements[mode];
  if (!state?.stream || !elements?.video || !elements.canvas) {
    setMessage('Start the camera before capturing a face photo.');
    return;
  }

  const { video, canvas, preview, retake } = elements;
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;

  const context = canvas.getContext('2d');
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  state.photo = canvas.toDataURL('image/jpeg', 0.9);
  preview.src = state.photo;
  preview.classList.remove('hidden');
  video.classList.add('hidden');
  retake.classList.remove('hidden');
}

function stopAllCameras() {
  stopCamera('login');
  stopCamera('register');
  stopCamera('settings');
}

function toggleWorkerCameraSections() {
  const loginIsWorker = loginRole.value === 'work';
  const registerIsWorker = registerUserType.value === 'work';
  const currentUser = getStoredUser();
  const settingsIsWorker = currentUser?.userType === 'work';

  loginFaceSection.classList.toggle('hidden', !loginIsWorker);
  registerFaceSection.classList.toggle('hidden', !registerIsWorker);

  if (!loginIsWorker) {
    resetCameraPhoto('login');
    stopCamera('login');
  }

  if (!registerIsWorker) {
    resetCameraPhoto('register');
    stopCamera('register');
  }

  if (settingsFaceSection) {
    settingsFaceSection.classList.toggle('hidden', !settingsIsWorker);
  }

  if (settingsLinkedAccountShell) {
    settingsLinkedAccountShell.classList.toggle('hidden', !settingsIsWorker);
  }
}

function populateProfileModal(user) {
  const initials = (user?.name || 'GF')
    .split(' ')
    .map((part) => part[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  profileModalName.textContent = user?.name || '-';
  profileModalUsername.textContent = user?.username || '-';
  profileModalEmail.textContent = user?.email || '-';
  profileModalPhone.textContent = user?.phone || '-';
  profileModalRole.textContent = user?.userType === 'hire' ? 'Landlord' : 'Worker';
  profileModalStatus.textContent = user?.verified ? 'Verified' : 'Active';
  profileAvatarFallback.textContent = initials || 'GF';

  if (user?.avatar) {
    profileAvatar.src = user.avatar;
    profileAvatar.classList.remove('hidden');
    profileAvatarFallback.classList.add('hidden');
  } else {
    profileAvatar.src = '';
    profileAvatar.classList.add('hidden');
    profileAvatarFallback.classList.remove('hidden');
  }
}

function populateSettingsForm(user) {
  settingsNameInput.value = user?.name || '';
  settingsPhoneInput.value = user?.phone || '';
  settingsEmailInput.value = user?.email || '';
  settingsUsernameInput.value = user?.username || '';
  if (settingsLinkedAccountInput) {
    settingsLinkedAccountInput.value = user?.razorpayLinkedAccountId || '';
  }

  resetCameraPhoto('settings');
  stopCamera('settings');
  toggleWorkerCameraSections();
}

function openModal(modal) {
  if (accountMenu) {
    accountMenu.open = false;
    syncAccountMenuState();
  }
  modalBackdrop.classList.remove('hidden');
  profileModal.classList.add('hidden');
  settingsModal.classList.add('hidden');
  modal.classList.remove('hidden');
}

function closeModals() {
  modalBackdrop.classList.add('hidden');
  profileModal.classList.add('hidden');
  settingsModal.classList.add('hidden');
  stopCamera('settings');
}

function syncAccountMenuState() {
  if (!dashboardScreen || !accountMenu) {
    return;
  }

  dashboardScreen.classList.toggle('account-menu-open', accountMenu.open);
}

async function apiRequest(url, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : await response.text();

  if (!response.ok) {
    const message = data?.msg || data?.errors?.map((item) => item.msg).join(', ') || 'Request failed';
    throw new Error(message);
  }

  return data;
}

async function refreshHealth() {
  try {
    const health = await apiRequest('/health', { method: 'GET', headers: {} });
    apiStatus.textContent = health.status;
    dbStatus.textContent = health.database;
  } catch (error) {
    apiStatus.textContent = 'offline';
    dbStatus.textContent = 'unknown';
    setMessage(error.message);
  }
}

function createJobCard(job) {
  const user = getStoredUser();
  const isLandlord = user?.userType === 'hire';
  const userId = user?._id || user?.id || '';
  const fallbackBudgetAmount = Number(String(job.budget || '').replace(/[^0-9.]/g, '')) || 0;
  const workerAmount = job.workerAmount || fallbackBudgetAmount;
  const landlordAmount = job.landlordAmount || workerAmount;
  const budgetLabel = isLandlord ? `Rs ${landlordAmount}/day` : (job.budget || `Rs ${workerAmount}/day`);
  const payLine = isLandlord
    ? `Your posted amount is Rs ${landlordAmount}/day`
    : `You receive Rs ${workerAmount}/day`;
  const hasApplied = !isLandlord && Array.isArray(job.applicants)
    ? job.applicants.some((applicantId) => String(applicantId) === String(userId))
    : false;
  const actionMarkup = !isLandlord
    ? `<div class="job-actions">
        <button class="${hasApplied ? 'secondary-link' : 'primary-btn'} job-apply-btn" type="button" data-job-apply="${job._id}" ${hasApplied ? 'disabled' : ''}>
          ${hasApplied ? 'Applied' : 'Apply for job'}
        </button>
      </div>`
    : '';
  const assignedMarkup = isLandlord && job.assignedWorker
    ? `<div class="job-assigned">
        <strong>Accepted worker</strong>
        <span>${job.assignedWorker.name || job.assignedWorker.username}</span>
        <small>${job.assignedWorker.phone || job.assignedWorker.username || ''}</small>
      </div>`
    : '';
  const applicantMarkup = isLandlord && !job.assignedWorker
    ? `<div class="job-applicants">
        <strong>Applicants</strong>
        ${
          Array.isArray(job.applicants) && job.applicants.length
            ? job.applicants.map((applicant) => `
                <div class="job-applicant-row">
                  <div class="job-applicant-copy">
                    <span>${applicant.name || applicant.username}</span>
                    <small>${applicant.phone || applicant.username || ''}</small>
                  </div>
                  <div class="job-applicant-actions">
                    <button
                      class="secondary-link job-view-btn"
                      type="button"
                      data-worker-view="${applicant._id}"
                      data-worker-name="${applicant.name || ''}"
                      data-worker-username="${applicant.username || ''}"
                      data-worker-phone="${applicant.phone || ''}"
                      data-worker-email="${applicant.email || ''}"
                      data-worker-avatar="${applicant.avatar || ''}"
                    >
                      View profile
                    </button>
                    <button class="primary-btn job-accept-btn" type="button" data-job-accept="${job._id}" data-worker-id="${applicant._id}">
                      Accept worker
                    </button>
                  </div>
                </div>
              `).join('')
            : '<p>No workers have applied yet.</p>'
        }
      </div>`
    : '';
  const workerNeedMarkup = `
      <div class="job-meta">
        <span>Total needed: ${job.totalWorkersNeeded || 0}</span>
        <span>Male: ${job.maleWorkersNeeded || 0}</span>
        <span>Female: ${job.femaleWorkersNeeded || 0}</span>
      </div>
    `;

  return `
    <article class="job-card">
      <div class="job-topline">
        <span class="job-category">${job.category}</span>
        <span class="job-budget">${budgetLabel}</span>
      </div>
      <h4>${job.title}</h4>
      <p>${job.description}</p>
      <p>${payLine}</p>
      ${workerNeedMarkup}
      <div class="job-meta">
        <span>${job.location}</span>
        <span>${job.jobType}</span>
        <span>${job.experience}</span>
        <span>${job.assignedWorker ? 'assigned' : (job.paymentStatus || 'unpaid')}</span>
      </div>
      ${assignedMarkup}
      ${applicantMarkup}
      ${actionMarkup}
    </article>
  `;
}

function renderEmptyJobs(message) {
  updateStats([]);
  jobsList.innerHTML = `
    <article class="job-card empty-job-card">
      <h4>No jobs available</h4>
      <p>${message}</p>
    </article>
  `;
}

function persistSelectedWorker(worker) {
  if (!worker) {
    return;
  }

  localStorage.setItem(SELECTED_WORKER_KEY, JSON.stringify(worker));
}

function buildJobsUrl(searchTerm = '', category = '') {
  const params = new URLSearchParams();
  const normalizedSearch = String(searchTerm || '').trim();
  const normalizedCategory = String(category || '').trim();

  if (normalizedSearch) {
    params.set('search', normalizedSearch);
  }

  if (normalizedCategory) {
    params.set('category', normalizedCategory);
  }

  return params.toString() ? `/api/jobs?${params.toString()}` : '/api/jobs';
}

async function loadJobs(searchTerm = '', category = currentCategory) {
  currentCategory = String(category || '').trim();

  try {
    const jobs = await apiRequest(buildJobsUrl(searchTerm, currentCategory), { method: 'GET', headers: {} });
    if (!jobs.length) {
      renderEmptyJobs(currentCategory ? `No landlord-funded jobs found in ${currentCategory}.` : 'No landlord-funded jobs have been posted yet.');
      setMessage(currentCategory ? `No jobs found in ${currentCategory}.` : 'No jobs have been posted yet.');
      return;
    }

jobsList.innerHTML = jobs.map(createJobCard).join('');
    updateStats(jobs);
    setMessage(`Showing ${jobs.length} job${jobs.length === 1 ? '' : 's'}${currentCategory ? ` in ${currentCategory}` : ''}.`);
  } catch (error) {
    renderEmptyJobs('Unable to load jobs right now. Please try again.');
    setMessage(error.message);
  }
}

async function restoreSession() {
  const token = getToken();
  const storedUser = getStoredUser();

  if (!token || !storedUser) {
    resetJobFilters();
    showScreen('auth');
    updateTokenState(null);
    return;
  }

  try {
    const user = await apiRequest('/api/auth/me', { method: 'GET' });
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    resetJobFilters();
    renderDashboard(user);
    showScreen('dashboard');
    loadJobs();
  } catch (error) {
    clearSession();
    showScreen('auth');
    setMessage('Session expired. Please login again.');
  }
}

async function handleSuccessfulAuth(data) {
  saveSession(data.token, data.user);
  resetJobFilters();
  renderDashboard(data.user);
  showScreen('splash');
  setMessage(`Welcome ${data.user.name}. Loading your page...`);
  await new Promise((resolve) => window.setTimeout(resolve, 2200));
  showScreen('dashboard');
  loadJobs();
}

async function openRazorpayCheckout(job, order) {
  if (!window.Razorpay) {
    throw new Error('Razorpay Checkout failed to load. Check your internet connection and try again.');
  }

  return new Promise((resolve, reject) => {
    const options = {
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'GO FARM WORK',
      description: `${job.title} funding`,
      order_id: order.orderId,
      handler: async function(response) {
        try {
          await apiRequest('/api/payments/verify', {
            method: 'POST',
            body: JSON.stringify({
              jobId: job._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });
          resolve(response);
        } catch (error) {
          reject(error);
        }
      },
      prefill: {
        name: order.landlord?.name || '',
        email: order.landlord?.email || '',
        contact: order.landlord?.contact || ''
      },
      notes: {
        jobId: String(job._id),
        workerAmount: String(job.workerAmount || ''),
        platformFee: String(job.platformFee || '')
      },
      theme: {
        color: '#245c34'
      },
      modal: {
        ondismiss: function() {
          reject(new Error('Payment was cancelled.'));
        }
      }
    };

    const razorpay = new window.Razorpay(options);
    razorpay.on('payment.failed', function(response) {
      reject(new Error(response.error?.description || 'Payment failed.'));
    });
    razorpay.open();
  });
}

jobsList?.addEventListener('click', async (event) => {
  const viewButton = event.target.closest('[data-worker-view]');
  if (viewButton) {
    const workerId = viewButton.dataset.workerView;
    if (!workerId) {
      return;
    }

    persistSelectedWorker({
      _id: workerId,
      name: viewButton.dataset.workerName || '',
      username: viewButton.dataset.workerUsername || '',
      phone: viewButton.dataset.workerPhone || '',
      email: viewButton.dataset.workerEmail || '',
      avatar: viewButton.dataset.workerAvatar || '',
      userType: 'work'
    });
    window.location.href = `/workers.html?workerId=${encodeURIComponent(workerId)}`;
    return;
  }

  const applyButton = event.target.closest('[data-job-apply]');
  if (applyButton) {
    const jobId = applyButton.dataset.jobApply;
    if (!jobId) {
      return;
    }

    applyButton.disabled = true;
    const originalText = applyButton.textContent;
    applyButton.textContent = 'Applying...';

    try {
      const result = await apiRequest(`/api/jobs/${jobId}/apply`, {
        method: 'POST',
        body: JSON.stringify({})
      });
      setMessage(result.msg || 'Applied for the job successfully.');
      await loadJobs(searchInput.value, currentCategory);
    } catch (error) {
      applyButton.disabled = false;
      applyButton.textContent = originalText;
      setMessage(error.message);
    }

    return;
  }

  const acceptButton = event.target.closest('[data-job-accept]');
  if (!acceptButton) {
    return;
  }

  const jobId = acceptButton.dataset.jobAccept;
  const workerId = acceptButton.dataset.workerId;
  if (!jobId || !workerId) {
    return;
  }

  acceptButton.disabled = true;
  const originalText = acceptButton.textContent;
  acceptButton.textContent = 'Accepting...';

  try {
    const result = await apiRequest(`/api/jobs/${jobId}/accept`, {
      method: 'POST',
      body: JSON.stringify({ workerId })
    });
    if (result?.job?.assignedWorker) {
      persistSelectedWorker(result.job.assignedWorker);
    }
    setMessage(result.msg || 'Worker accepted successfully.');
    await loadJobs(searchInput.value, currentCategory);
  } catch (error) {
    acceptButton.disabled = false;
    acceptButton.textContent = originalText;
    setMessage(error.message);
  }
});

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((item) => item.classList.remove('is-active'));
    tab.classList.add('is-active');

    const isRegister = tab.dataset.tab === 'register';
    registerForm.classList.toggle('hidden', !isRegister);
    loginForm.classList.toggle('hidden', isRegister);
    stopAllCameras();
    toggleWorkerCameraSections();
    setMessage(isRegister ? 'Create a worker or landlord account.' : 'Login with your username or email.');
  });
});

rolePills.forEach((pill) => {
  pill.addEventListener('click', () => {
    rolePills.forEach((item) => item.classList.remove('is-active'));
    pill.classList.add('is-active');
    loginRole.value = pill.dataset.role;
    resetCameraPhoto('login');
    stopCamera('login');
    toggleWorkerCameraSections();
  });
});

registerUserType.addEventListener('change', () => {
  resetCameraPhoto('register');
  stopCamera('register');
  toggleWorkerCameraSections();
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(registerForm).entries());

  if (payload.password !== payload.confirmPassword) {
    setMessage('Password and confirm password must match.');
    return;
  }

  delete payload.confirmPassword;

  if (payload.userType === 'work') {
    if (!cameraState.register.photo) {
      setMessage('Capture a live face photo to create a worker account.');
      return;
    }
    payload.avatar = cameraState.register.photo;
  }

  try {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    registerForm.reset();
    resetCameraPhoto('register');
    stopCamera('register');
    toggleWorkerCameraSections();
    await handleSuccessfulAuth(data);
  } catch (error) {
    setMessage(error.message);
  }
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(loginForm).entries());

  if (loginRole.value === 'work' && !cameraState.login.photo) {
    setMessage('Capture a live face photo before worker login.');
    return;
  }

  try {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: payload.identifier,
        password: payload.password,
        facePhoto: loginRole.value === 'work' ? cameraState.login.photo : ''
      })
    });

    if (data.user.userType !== loginRole.value) {
      setMessage(`This account is registered as a ${data.user.userType === 'hire' ? 'Landlord' : 'Worker'}. Please choose the correct role.`);
      return;
    }

    loginForm.reset();
    resetCameraPhoto('login');
    stopCamera('login');
    await handleSuccessfulAuth(data);
  } catch (error) {
    setMessage(error.message);
  }
});

if (jobForm) {
  jobForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!getToken()) {
      setMessage('Log in first to post work.');
      return;
    }

    const payload = Object.fromEntries(new FormData(jobForm).entries());
    const totalWorkersNeeded = Number(payload.totalWorkersNeeded || 0);
    const maleWorkersNeeded = Number(payload.maleWorkersNeeded || 0);
    const femaleWorkersNeeded = Number(payload.femaleWorkersNeeded || 0);

    if (maleWorkersNeeded + femaleWorkersNeeded > totalWorkersNeeded) {
      setMessage('Male and female worker counts cannot be more than total workers needed.');
      return;
    }

    try {
      const job = await apiRequest('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          totalWorkersNeeded,
          maleWorkersNeeded,
          femaleWorkersNeeded
        })
      });

      await loadJobs(searchInput.value, currentCategory);

      const order = await apiRequest('/api/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ jobId: job._id })
      });

      const totalFundingAmount = Number(job.landlordAmount || 0) * Number(job.totalWorkersNeeded || 1);

      setMessage(
        `Opening Razorpay. Landlord pays Rs ${job.landlordAmount}/day x ${job.totalWorkersNeeded || 1} workers = Rs ${totalFundingAmount}.`
      );
      await openRazorpayCheckout(job, order);
      setMessage('Payment verified and job published successfully.');
      jobForm.reset();
      loadJobs(searchInput.value, currentCategory);
    } catch (error) {
      await loadJobs(searchInput.value, currentCategory);
      setMessage(error.message);
    }
  });
}

searchInput.addEventListener('input', () => {
  loadJobs(searchInput.value, currentCategory);
});

categoryButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentCategory = button.dataset.category || '';
    searchInput.value = currentCategory;
    if (getStoredUser()?.userType === 'hire') {
      prefillJobForm(currentCategory);
      setMessage(`Category selected: ${currentCategory}. The work title and category were added to the form.`);
    }
    loadJobs(searchInput.value, currentCategory);
  });
});

profileBtn.addEventListener('click', async () => {
  if (!getToken()) {
    setMessage('Please login to view your profile.');
    return;
  }

  try {
    const user = await apiRequest('/api/auth/me', { method: 'GET' });
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    renderDashboard(user);
    populateProfileModal(user);
    openModal(profileModal);
    setMessage(`Profile opened for ${user.name}.`);
  } catch (error) {
    setMessage(error.message);
  }
});

settingsBtn.addEventListener('click', async () => {
  const user = getStoredUser();

  if (!getToken() || !user) {
    setMessage('Please login to update settings.');
    return;
  }

  populateSettingsForm(user);
  openModal(settingsModal);
  setMessage('Settings opened.');
});

settingsForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const user = getStoredUser();
  if (!user) {
    setMessage('Please login to update settings.');
    return;
  }

  const payload = {
    name: settingsNameInput.value.trim(),
    phone: settingsPhoneInput.value.trim(),
    email: settingsEmailInput.value.trim(),
    username: settingsUsernameInput.value.trim()
  };

  if (user.userType === 'work') {
    payload.razorpayLinkedAccountId = (settingsLinkedAccountInput?.value || '').trim();
    payload.payoutEnabled = Boolean(payload.razorpayLinkedAccountId);
    if (cameraState.settings.photo) {
      payload.avatar = cameraState.settings.photo;
    }
  }

  try {
    const updatedUser = await apiRequest('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });

    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    renderDashboard(updatedUser);
    populateProfileModal(updatedUser);
    closeModals();
    setMessage('Settings updated successfully.');
  } catch (error) {
    setMessage(error.message);
  }
});

logoutBtn.addEventListener('click', () => {
  clearSession();
  resetJobFilters();
  updateTokenState(null);
  if (accountMenu) {
    accountMenu.open = false;
    syncAccountMenuState();
  }
  showScreen('auth');
  setMessage('Session cleared.');
});

if (accountMenu) {
  accountMenu.addEventListener('toggle', syncAccountMenuState);

  document.addEventListener('click', (event) => {
    if (!accountMenu.open) {
      return;
    }

    if (!accountMenu.contains(event.target)) {
      accountMenu.open = false;
      syncAccountMenuState();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && accountMenu.open) {
      accountMenu.open = false;
      syncAccountMenuState();
    }
  });
}

Object.entries(cameraElements).forEach(([mode, elements]) => {
  elements.start?.addEventListener('click', () => startCamera(mode));
  elements.capture?.addEventListener('click', () => captureCameraPhoto(mode));
  elements.retake?.addEventListener('click', () => {
    resetCameraPhoto(mode);
    startCamera(mode);
  });
});

modalCloseButtons.forEach((button) => {
  button.addEventListener('click', closeModals);
});

modalBackdrop?.addEventListener('click', (event) => {
  if (event.target === modalBackdrop) {
    closeModals();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) {
    closeModals();
  }
});

toggleWorkerCameraSections();

populateMarquee(splashQuotes);
populateMarquee(dashboardQuotes);
refreshHealth();
restoreSession();
