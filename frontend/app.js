/**
 * ═══════════════════════════════════════════════════════════════════
 * FRONTEND APPLICATION — API INTERACTIONS & UI LOGIC
 * ═══════════════════════════════════════════════════════════════════
 * Handles: file upload (drag-and-drop + click), chat messaging,
 * source listing, citation badge rendering, and health checks.
 * All communication with the backend is via fetch() to REST endpoints.
 * ═══════════════════════════════════════════════════════════════════
 */

/*
FR: Interface frontend minimale. Gère upload de fichiers, envoi de
requêtes au backend, affichage des sources et rendu des citations.
*/

const API = 'http://localhost:3000';

// ── DOM References ───────────────────────────────────────────────

const $ = (id) => document.getElementById(id);

const statusDot      = $('status-dot');
const statusText     = $('status-text');
const sourceList     = $('source-list');
const sourcesEmpty   = $('sources-empty');
const sourceCount    = $('source-count');
const chatMessages   = $('chat-messages');
const welcomeMessage = $('welcome-message');
const chatForm       = $('chat-form');
const questionInput  = $('question-input');
const sendBtn        = $('send-btn');
const dropZone       = $('drop-zone');
const fileInput      = $('file-input');
const uploadProgress = $('upload-progress');
const progressFilename = $('progress-filename');
const progressPercent  = $('progress-percent');
const progressBarFill  = $('progress-bar-fill');
const progressStatus   = $('progress-status');
const uploadHistory    = $('upload-history');

// ── Health Check ─────────────────────────────────────────────────

async function checkHealth() {
  try {
    const res = await fetch(`${API}/api/health`);
    if (res.ok) {
      statusDot.classList.add('connected');
      statusText.textContent = 'Connected';
    } else {
      throw new Error('Not OK');
    }
  } catch {
    statusDot.classList.remove('connected');
    statusText.textContent = 'Disconnected';
  }
}

// Check on load, then every 30 seconds
checkHealth();
setInterval(checkHealth, 30000);

// ── Sources List ─────────────────────────────────────────────────

async function loadSources() {
  try {
    const res = await fetch(`${API}/api/sources`);
    const data = await res.json();
    const sources = data.sources || [];

    sourceCount.textContent = sources.length;

    if (sources.length === 0) {
      sourcesEmpty.style.display = 'flex';
      // Remove any existing source items
      sourceList.querySelectorAll('.source-item').forEach(el => el.remove());
      return;
    }

    sourcesEmpty.style.display = 'none';

    // Clear old items and rebuild
    sourceList.querySelectorAll('.source-item').forEach(el => el.remove());

    sources.forEach(src => {
      const icon = getFileIcon(src.type);
      const item = document.createElement('div');
      item.className = 'source-item';
      item.innerHTML = `
        <span class="source-icon">${icon}</span>
        <div class="source-info">
          <div class="source-name" title="${src.originalName}">${src.originalName}</div>
          <div class="source-meta">${src.sizeFormatted} · ${src.type.toUpperCase()}</div>
        </div>
      `;
      sourceList.appendChild(item);
    });
  } catch (err) {
    console.error('Failed to load sources:', err);
  }
}

function getFileIcon(type) {
  switch (type) {
    case 'pdf':  return '📕';
    case 'docx': return '📘';
    case 'txt':  return '📄';
    default:     return '📁';
  }
}

// Load sources on page load
loadSources();

// ── File Upload ──────────────────────────────────────────────────

// Click to browse
dropZone.addEventListener('click', () => fileInput.click());

// Drag and drop
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const files = e.dataTransfer.files;
  if (files.length > 0) uploadFile(files[0]);
});

// File input change
fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) {
    uploadFile(fileInput.files[0]);
    fileInput.value = ''; // Reset for re-upload of same file
  }
});

async function uploadFile(file) {
  // Validate file type
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['pdf', 'docx', 'txt'].includes(ext)) {
    addUploadResult(file.name, false, 'Unsupported file type');
    return;
  }

  // Show progress
  uploadProgress.style.display = 'block';
  progressFilename.textContent = file.name;
  progressPercent.textContent = '0%';
  progressBarFill.style.width = '0%';
  progressStatus.textContent = 'Uploading...';

  const formData = new FormData();
  formData.append('file', file);

  try {
    // Simulate progress (fetch doesn't support upload progress natively)
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress = Math.min(progress + Math.random() * 15, 90);
      progressBarFill.style.width = progress + '%';
      progressPercent.textContent = Math.round(progress) + '%';
    }, 300);

    progressStatus.textContent = 'Uploading & processing...';

    const res = await fetch(`${API}/api/upload`, {
      method: 'POST',
      body: formData,
    });

    clearInterval(progressInterval);

    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Upload failed');
    }

    // Complete progress
    progressBarFill.style.width = '100%';
    progressPercent.textContent = '100%';
    progressStatus.textContent = `✅ ${data.chunksCreated} chunks created`;

    addUploadResult(file.name, true, `${data.chunksCreated} chunks`);

    // Refresh sources list
    await loadSources();

    // Hide progress after a delay
    setTimeout(() => {
      uploadProgress.style.display = 'none';
    }, 2500);

  } catch (err) {
    progressBarFill.style.width = '0%';
    progressStatus.textContent = `❌ ${err.message}`;
    addUploadResult(file.name, false, err.message);

    setTimeout(() => {
      uploadProgress.style.display = 'none';
    }, 4000);
  }
}

function addUploadResult(filename, success, detail) {
  const item = document.createElement('div');
  item.className = `upload-history-item ${success ? 'success' : 'error'}`;
  item.textContent = `${success ? '✅' : '❌'} ${filename} — ${detail}`;
  uploadHistory.prepend(item);
}

// ── Chat ─────────────────────────────────────────────────────────

// Auto-resize textarea
questionInput.addEventListener('input', () => {
  questionInput.style.height = 'auto';
  questionInput.style.height = Math.min(questionInput.scrollHeight, 120) + 'px';
});

// Enter to send, Shift+Enter for newline
questionInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    chatForm.dispatchEvent(new Event('submit'));
  }
});

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const question = questionInput.value.trim();
  if (!question) return;

  // Hide welcome message on first question
  if (welcomeMessage) {
    welcomeMessage.style.display = 'none';
  }

  // Add user message
  addMessage('user', question);

  // Clear input
  questionInput.value = '';
  questionInput.style.height = 'auto';

  // Show loading
  const loadingEl = addLoading();
  sendBtn.disabled = true;

  try {
    const res = await fetch(`${API}/api/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });

    const data = await res.json();

    // Remove loading
    loadingEl.remove();

    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Query failed');
    }

    // Add assistant message with citations
    addMessage('assistant', data.answer, data.sources);

  } catch (err) {
    loadingEl.remove();
    addMessage('assistant', `⚠️ Error: ${err.message}. Make sure Ollama and ChromaDB are running.`);
  } finally {
    sendBtn.disabled = false;
    questionInput.focus();
  }
});

function addMessage(role, content, sources) {
  const wrapper = document.createElement('div');
  wrapper.className = `message message-${role}`;

  const bubble = document.createElement('div');
  bubble.className = 'message-content';

  if (role === 'assistant') {
    // Parse citation badges: [Source: filename, Chunk #N]
    bubble.innerHTML = formatAnswer(content);
  } else {
    bubble.textContent = content;
  }

  wrapper.appendChild(bubble);

  // Add source chips for assistant messages
  if (role === 'assistant' && sources && sources.length > 0) {
    const sourcesPanel = document.createElement('div');
    sourcesPanel.className = 'message-sources';

    const title = document.createElement('div');
    title.className = 'message-sources-title';
    title.textContent = 'Retrieved Sources';
    sourcesPanel.appendChild(title);

    // Deduplicate sources by filename
    const seen = new Set();
    sources.forEach(src => {
      const key = `${src.source}#${src.chunkIndex}`;
      if (seen.has(key)) return;
      seen.add(key);

      const chip = document.createElement('span');
      chip.className = 'source-chip';
      chip.textContent = `${getFileIcon(src.type)} ${src.source} · Chunk #${src.chunkIndex}`;
      sourcesPanel.appendChild(chip);
    });

    wrapper.appendChild(sourcesPanel);
  }

  chatMessages.appendChild(wrapper);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addLoading() {
  const el = document.createElement('div');
  el.className = 'message message-assistant';
  el.innerHTML = `
    <div class="loading-dots">
      <span></span><span></span><span></span>
    </div>
  `;
  chatMessages.appendChild(el);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return el;
}

/**
 * Format the answer text, converting [Source: ...] citations into styled badges
 * and preserving paragraph structure.
 */
function formatAnswer(text) {
  // Escape HTML
  let safe = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Convert [Source: filename, Chunk #N] into citation badges
  safe = safe.replace(
    /\[Source:\s*([^,\]]+),\s*Chunk\s*#(\d+)\]/g,
    '<span class="citation-badge">📎 $1 · #$2</span>'
  );

  // Convert newlines to <br> for proper display
  safe = safe.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');

  return `<p>${safe}</p>`;
}
