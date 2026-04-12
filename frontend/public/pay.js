const TOKEN_KEY = 'gofarmwork_token';
const USER_KEY = 'gofarmwork_user';

const jobTitle = document.getElementById('pay-job-title');
const jobCopy = document.getElementById('pay-job-copy');
const jobSummary = document.getElementById('pay-job-summary');
const payNowBtn = document.getElementById('pay-now-btn');
const payStatus = document.getElementById('pay-status');

let currentJob = null;

function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch (error) {
    return null;
  }
}

async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const token = getToken();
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

function getJobIdFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('jobId') || '';
}

function formatCurrency(amount) {
  return `Rs ${Number(amount || 0).toFixed(0)}`;
}

function getJobFundingTotal(job) {
  return Number(job.landlordAmount || 0) * Number(job.totalWorkersNeeded || 1);
}

async function openRazorpayCheckout(job, order) {
  if (!window.Razorpay) {
    throw new Error('Razorpay Checkout failed to load.');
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
      theme: { color: '#245c34' },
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

function renderJob(job) {
  currentJob = job;
  jobTitle.textContent = job.title || 'Job funding';
  jobCopy.textContent = `${formatCurrency(job.landlordAmount)}/day x ${Number(job.totalWorkersNeeded || 1)} workers = ${formatCurrency(getJobFundingTotal(job))}`;
  jobSummary.innerHTML = `
    <div><span>Location</span><strong>${job.location || '-'}</strong></div>
    <div><span>Payment Status</span><strong>${job.paymentStatus || 'unpaid'}</strong></div>
    <div><span>Per Worker</span><strong>${formatCurrency(job.landlordAmount)}/day</strong></div>
    <div><span>Total Workers</span><strong>${Number(job.totalWorkersNeeded || 1)}</strong></div>
    <div><span>Male</span><strong>${Number(job.maleWorkersNeeded || 0)}</strong></div>
    <div><span>Female</span><strong>${Number(job.femaleWorkersNeeded || 0)}</strong></div>
    <div><span>Total Amount</span><strong>${formatCurrency(getJobFundingTotal(job))}</strong></div>
  `;
}

async function loadPaymentPage() {
  const jobId = getJobIdFromQuery();
  if (!jobId) {
    jobTitle.textContent = 'Job not selected';
    jobCopy.textContent = 'Open this page from the notice email Pay Now link.';
    payNowBtn.disabled = true;
    return;
  }

  try {
    const jobs = await apiRequest('/api/jobs', { method: 'GET', headers: {} });
    const job = jobs.find((item) => String(item._id) === String(jobId));
    if (!job) {
      throw new Error('Job not found.');
    }

    renderJob(job);
  } catch (error) {
    jobTitle.textContent = 'Unable to load payment page';
    jobCopy.textContent = error.message;
    payNowBtn.disabled = true;
  }
}

payNowBtn?.addEventListener('click', async () => {
  const user = getStoredUser();
  if (!currentJob) {
    return;
  }

  if (!getToken() || !user || user.userType !== 'hire') {
    payStatus.textContent = 'Please log in as the landlord account before paying this job notice.';
    payStatus.style.color = '#c2410c';
    return;
  }

  try {
    payStatus.textContent = 'Opening payment...';
    payStatus.style.color = '#24543a';
    const order = await apiRequest('/api/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ jobId: currentJob._id })
    });
    await openRazorpayCheckout(currentJob, order);
    payStatus.textContent = 'Payment completed successfully.';
  } catch (error) {
    payStatus.textContent = error.message;
    payStatus.style.color = '#c2410c';
  }
});

loadPaymentPage();
