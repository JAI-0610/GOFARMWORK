const SELECTED_WORKER_KEY = 'gofarmwork_selected_worker';

const avatar = document.getElementById('worker-profile-avatar');
const avatarFallback = document.getElementById('worker-profile-avatar-fallback');
const profileName = document.getElementById('worker-profile-name');
const profileSubtitle = document.getElementById('worker-profile-subtitle');
const profileRole = document.getElementById('worker-profile-role');
const profileStatus = document.getElementById('worker-profile-status');
const profileNameCard = document.getElementById('worker-profile-name-card');
const profileUsername = document.getElementById('worker-profile-username');
const profilePhone = document.getElementById('worker-profile-phone');
const profileEmail = document.getElementById('worker-profile-email');
const workerProfileSection = document.getElementById('worker-profile-section');
const landlordDirectorySection = document.getElementById('landlord-directory-section');
const landlordDirectoryList = document.getElementById('landlord-directory-list');
const directoryPageLink = document.getElementById('directory-page-link');
const directoryEyebrow = document.getElementById('directory-eyebrow');
const directoryHeading = document.getElementById('directory-heading');
const directoryCopy = document.getElementById('directory-copy');
const directorySectionHeading = document.getElementById('directory-section-heading');
const directorySectionCopy = document.getElementById('directory-section-copy');
const directoryPointOneTitle = document.getElementById('directory-point-one-title');
const directoryPointOneCopy = document.getElementById('directory-point-one-copy');
const directoryPointTwoTitle = document.getElementById('directory-point-two-title');
const directoryPointTwoCopy = document.getElementById('directory-point-two-copy');
const directoryPointThreeTitle = document.getElementById('directory-point-three-title');
const directoryPointThreeCopy = document.getElementById('directory-point-three-copy');
const TOKEN_KEY = 'gofarmwork_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getStoredWorker() {
  const raw = localStorage.getItem(SELECTED_WORKER_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    localStorage.removeItem(SELECTED_WORKER_KEY);
    return null;
  }
}

function renderWorkerProfile(worker) {
  if (!worker) {
    return;
  }

  const initials = (worker.name || worker.username || 'WK')
    .split(' ')
    .map((part) => part[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  profileName.textContent = worker.name || worker.username || 'Selected worker';
  profileSubtitle.textContent = 'Worker details opened from the landlord dashboard.';
  profileRole.textContent = 'Worker';
  profileStatus.textContent = 'Profile ready';
  profileNameCard.textContent = worker.name || '-';
  profileUsername.textContent = worker.username || '-';
  profilePhone.textContent = worker.phone || '-';
  profileEmail.textContent = worker.email || '-';
  avatarFallback.textContent = initials || 'WK';

  if (worker.avatar) {
    avatar.src = worker.avatar;
    avatar.classList.remove('hidden');
    avatarFallback.classList.add('hidden');
  } else {
    avatar.src = '';
    avatar.classList.add('hidden');
    avatarFallback.classList.remove('hidden');
  }
}

function getModeFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('mode') || '';
}

function renderDirectoryHero(mode) {
  const isWorkerMode = mode === 'workers';

  if (directoryPageLink) {
    directoryPageLink.textContent = isWorkerMode ? 'Workers' : 'Landlords';
    directoryPageLink.href = isWorkerMode ? '/workers.html?mode=workers' : '/workers.html';
  }

  if (!directoryEyebrow) {
    return;
  }

  if (isWorkerMode) {
    directoryEyebrow.textContent = 'Workers Details';
    directoryHeading.textContent = 'See workers, their applied jobs, and contact details in one clear page.';
    directoryCopy.textContent = 'Landlords can review worker details from real job activity and quickly understand who is available for their posted work.';
    directorySectionHeading.textContent = 'Workers linked to your jobs';
    directorySectionCopy.textContent = 'This list uses your real posted jobs and shows assigned workers and applicants.';
    directoryPointOneTitle.textContent = 'Worker details';
    directoryPointOneCopy.textContent = 'See worker name, username, contact details, and profile status.';
    directoryPointTwoTitle.textContent = 'Applied jobs';
    directoryPointTwoCopy.textContent = 'Check which job each worker applied for or was assigned to.';
    directoryPointThreeTitle.textContent = 'Hiring flow';
    directoryPointThreeCopy.textContent = 'Open the worker profile and continue your hiring process with real data.';
  } else {
    directoryEyebrow.textContent = 'Landlords With Jobs';
    directoryHeading.textContent = 'See landlords, their active jobs, worker needs, and payment details in one page.';
    directoryCopy.textContent = 'Workers can use this page to browse real landlords with live jobs and understand what kind of work, pay, and worker counts are required.';
    directorySectionHeading.textContent = 'Landlords available with jobs';
    directorySectionCopy.textContent = 'This list uses real jobs from the platform and groups them by landlord.';
    directoryPointOneTitle.textContent = 'Landlord details';
    directoryPointOneCopy.textContent = 'See who posted the job and where the work is available.';
    directoryPointTwoTitle.textContent = 'Worker requirement';
    directoryPointTwoCopy.textContent = 'Check total workers needed, including male and female counts.';
    directoryPointThreeTitle.textContent = 'Job clarity';
    directoryPointThreeCopy.textContent = 'Understand wages, work type, and experience before you apply.';
  }
}

function getDisplayedDailyAmount(job) {
  const preferredAmount = Number(job?.landlordAmount);
  const fallbackAmount = Number(job?.workerAmount);

  if (Number.isFinite(preferredAmount) && preferredAmount > 0) {
    return preferredAmount;
  }

  if (Number.isFinite(fallbackAmount) && fallbackAmount > 0) {
    return fallbackAmount;
  }

  return 0;
}

function createLandlordDirectoryMarkup(jobs) {
  const landlordMap = new Map();

  jobs.forEach((job) => {
    const landlord = job.postedBy || {};
    const key = String(landlord._id || landlord.username || landlord.name || job._id);

    if (!landlordMap.has(key)) {
      landlordMap.set(key, {
        landlord,
        jobs: []
      });
    }

    landlordMap.get(key).jobs.push(job);
  });

  return Array.from(landlordMap.values())
    .map(({ landlord, jobs: landlordJobs }) => {
      const landlordName = landlord.name || landlord.username || 'Landlord';
      const totalOpenings = landlordJobs.reduce((sum, job) => sum + Number(job.totalWorkersNeeded || 0), 0);

      const jobMarkup = landlordJobs
        .map((job) => `
          <article class="job-card">
            <div class="job-topline">
              <span class="job-category">${job.category}</span>
              <span class="job-budget">Rs ${getDisplayedDailyAmount(job)}/day</span>
            </div>
            <h4>${job.title}</h4>
            <p>${job.description}</p>
            <div class="job-meta">
              <span>${job.location}</span>
              <span>${job.jobType}</span>
              <span>${job.experience}</span>
              <span>${job.paymentStatus || 'unpaid'}</span>
            </div>
            <div class="job-meta">
              <span>Total needed: ${job.totalWorkersNeeded || 0}</span>
              <span>Male: ${job.maleWorkersNeeded || 0}</span>
              <span>Female: ${job.femaleWorkersNeeded || 0}</span>
            </div>
          </article>
        `)
        .join('');

      return `
        <section class="page-card page-section">
          <div class="section-head">
            <div>
              <p class="eyebrow">Landlord</p>
              <h3>${landlordName}</h3>
              <p class="section-copy">${landlordJobs.length} job${landlordJobs.length === 1 ? '' : 's'} posted • ${totalOpenings} total worker openings</p>
            </div>
          </div>
          <div class="mini-grid">
            <div>
              <span>Username</span>
              <strong>${landlord.username || '-'}</strong>
            </div>
            <div>
              <span>Role</span>
              <strong>Landlord</strong>
            </div>
          </div>
          <div class="jobs-list">
            ${jobMarkup}
          </div>
        </section>
      `;
    })
    .join('');
}

async function loadLandlordDirectory() {
  if (!landlordDirectoryList) {
    return;
  }

  try {
    const jobs = await apiRequest('/api/jobs', { method: 'GET', headers: {} });
    const landlordJobs = jobs.filter((job) => job?.postedBy?.userType === 'hire');

    if (!landlordJobs.length) {
      landlordDirectoryList.innerHTML = `
        <article class="job-card empty-job-card">
          <h4>No landlords with jobs yet</h4>
          <p>Once landlords post live jobs, they will appear here with full details.</p>
        </article>
      `;
      return;
    }

    landlordDirectoryList.innerHTML = createLandlordDirectoryMarkup(landlordJobs);
  } catch (error) {
    console.error('Unable to load landlord directory:', error);
    landlordDirectoryList.innerHTML = `
      <article class="job-card empty-job-card">
        <h4>Unable to load landlord details</h4>
        <p>${error.message}</p>
      </article>
    `;
  }
}

function createWorkerDirectoryMarkup(jobs) {
  const workerMap = new Map();

  jobs.forEach((job) => {
    const collectedWorkers = [];

    if (job.assignedWorker) {
      collectedWorkers.push({ worker: job.assignedWorker, relationship: 'Assigned worker' });
    }

    if (Array.isArray(job.applicants)) {
      job.applicants.forEach((applicant) => {
        if (!job.assignedWorker || String(applicant._id) !== String(job.assignedWorker._id)) {
          collectedWorkers.push({ worker: applicant, relationship: 'Applicant' });
        }
      });
    }

    collectedWorkers.forEach(({ worker, relationship }) => {
      const key = String(worker._id || worker.username || worker.email || `${job._id}-${relationship}`);

      if (!workerMap.has(key)) {
        workerMap.set(key, {
          worker,
          items: []
        });
      }

      workerMap.get(key).items.push({ job, relationship });
    });
  });

  return Array.from(workerMap.values())
    .map(({ worker, items }) => {
      const workerName = worker.name || worker.username || 'Worker';
      const jobMarkup = items
        .map(({ job, relationship }) => `
          <article class="job-card">
            <div class="job-topline">
              <span class="job-category">${relationship}</span>
              <span class="job-budget">Rs ${getDisplayedDailyAmount(job)}/day</span>
            </div>
            <h4>${job.title}</h4>
            <p>${job.description}</p>
            <div class="job-meta">
              <span>${job.location}</span>
              <span>${job.jobType}</span>
              <span>${job.experience}</span>
              <span>${job.paymentStatus || 'unpaid'}</span>
            </div>
          </article>
        `)
        .join('');

      return `
        <section class="page-card page-section">
          <div class="section-head">
            <div>
              <p class="eyebrow">Worker</p>
              <h3>${workerName}</h3>
              <p class="section-copy">${items.length} related job${items.length === 1 ? '' : 's'} • ${worker.phone || worker.email || worker.username || '-'}</p>
            </div>
            <a class="secondary-link" href="/workers.html?workerId=${encodeURIComponent(worker._id)}">Open profile</a>
          </div>
          <div class="mini-grid">
            <div>
              <span>Username</span>
              <strong>${worker.username || '-'}</strong>
            </div>
            <div>
              <span>Phone</span>
              <strong>${worker.phone || '-'}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>${worker.email || '-'}</strong>
            </div>
            <div>
              <span>Role</span>
              <strong>Worker</strong>
            </div>
          </div>
          <div class="jobs-list">
            ${jobMarkup}
          </div>
        </section>
      `;
    })
    .join('');
}

async function loadWorkerDirectory() {
  if (!landlordDirectoryList) {
    return;
  }

  try {
    const jobs = await apiRequest('/api/jobs', { method: 'GET', headers: {} });
    const jobsWithWorkers = jobs.filter((job) => job?.assignedWorker || (Array.isArray(job?.applicants) && job.applicants.length));

    if (!jobsWithWorkers.length) {
      landlordDirectoryList.innerHTML = `
        <article class="job-card empty-job-card">
          <h4>No worker details available yet</h4>
          <p>Once workers apply to your jobs or get assigned, they will appear here.</p>
        </article>
      `;
      return;
    }

    landlordDirectoryList.innerHTML = createWorkerDirectoryMarkup(jobsWithWorkers);
  } catch (error) {
    console.error('Unable to load worker directory:', error);
    landlordDirectoryList.innerHTML = `
      <article class="job-card empty-job-card">
        <h4>Unable to load worker details</h4>
        <p>${error.message}</p>
      </article>
    `;
  }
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
    throw new Error(data?.msg || 'Request failed');
  }

  return data;
}

function getWorkerIdFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('workerId') || '';
}

async function findWorkerFromJobs(workerId) {
  if (!workerId) {
    return null;
  }

  const jobs = await apiRequest('/api/jobs', { method: 'GET', headers: {} });

  for (const job of jobs) {
    if (job?.assignedWorker && String(job.assignedWorker._id) === String(workerId)) {
      return job.assignedWorker;
    }

    const applicant = Array.isArray(job?.applicants)
      ? job.applicants.find((item) => String(item._id) === String(workerId))
      : null;

    if (applicant) {
      return applicant;
    }
  }

  return null;
}

async function loadWorkerProfile() {
  const storedWorker = getStoredWorker();
  const workerId = getWorkerIdFromQuery();
  const mode = getModeFromQuery();

  renderDirectoryHero(mode);

  if (!workerId) {
    if (workerProfileSection) {
      workerProfileSection.classList.add('hidden');
    }
    if (landlordDirectorySection) {
      landlordDirectorySection.classList.remove('hidden');
    }
    if (mode === 'workers') {
      await loadWorkerDirectory();
    } else {
      await loadLandlordDirectory();
    }
    return;
  }

  if (workerProfileSection) {
    workerProfileSection.classList.remove('hidden');
  }
  if (landlordDirectorySection) {
    landlordDirectorySection.classList.add('hidden');
  }

  if (storedWorker && (!workerId || String(storedWorker._id) === String(workerId))) {
    renderWorkerProfile(storedWorker);
    return;
  }

  if (!workerId) {
    renderWorkerProfile(storedWorker);
    return;
  }

  try {
    const worker = await findWorkerFromJobs(workerId);
    if (worker) {
      localStorage.setItem(SELECTED_WORKER_KEY, JSON.stringify(worker));
      renderWorkerProfile(worker);
    }
  } catch (error) {
    console.error('Unable to load selected worker profile:', error);
    renderWorkerProfile(storedWorker);
  }
}

loadWorkerProfile();
