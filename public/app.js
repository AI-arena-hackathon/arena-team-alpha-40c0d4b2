const API_BASE = '';

let currentResult = null;
let currentJournals = [];

document.addEventListener('DOMContentLoaded', () => {
  const inputText = document.getElementById('input-text');
  const checkBtn = document.getElementById('check-btn');
  const disciplineSelect = document.getElementById('discipline');
  const journalSelect = document.getElementById('journal-select');
  const exportBtn = document.getElementById('export-btn');
  const copyBtn = document.getElementById('copy-btn');
  const humanReviewBtn = document.getElementById('human-review-btn');
  const wordCountEl = document.getElementById('word-count');

  inputText.addEventListener('input', () => {
    const words = inputText.value.trim().split(/\s+/).filter(w => w.length > 0).length;
    wordCountEl.textContent = words;
  });

  checkBtn.addEventListener('click', async () => {
    const text = inputText.value.trim();
    if (!text) {
      alert('Please enter an abstract to check.');
      return;
    }

    const discipline = disciplineSelect.value || undefined;
    checkBtn.disabled = true;
    checkBtn.textContent = 'Checking...';

    try {
      const response = await fetch(`${API_BASE}/api/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, discipline })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Check failed');
      }

      currentResult = await response.json();
      displayResults(currentResult);
      loadJournals(discipline);
    } catch (error) {
      console.error('Check error:', error);
      alert('Error checking abstract: ' + error.message);
    } finally {
      checkBtn.disabled = false;
      checkBtn.textContent = 'Check Abstract';
    }
  });

  async function loadJournals(discipline) {
    try {
      const url = discipline ? `${API_BASE}/api/journals?discipline=${encodeURIComponent(discipline)}` : `${API_BASE}/api/journals`;
      const response = await fetch(url);
      currentJournals = await response.json();
      populateJournalSelect(currentJournals);
    } catch (error) {
      console.error('Failed to load journals:', error);
    }
  }

  function populateJournalSelect(journals) {
    journalSelect.innerHTML = '<option value="">Select a journal...</option>';
    journals.forEach(j => {
      const opt = document.createElement('option');
      opt.value = j.id;
      opt.textContent = `${j.name} (${j.discipline}) - ${j.maxWords} words max`;
      journalSelect.appendChild(opt);
    });
  }

  function displayResults(result) {
    document.getElementById('results-section').style.display = 'block';
    document.getElementById('corrected-section').style.display = 'block';

    document.getElementById('compliance-score').textContent = result.complianceScore;
    document.getElementById('issue-count').textContent = result.issues.length;
    document.getElementById('suggestion-count').textContent = result.suggestions.length;

    displayIssues(result.issues);
    displaySuggestions(result.suggestions);
    document.getElementById('corrected-text').value = result.correctedText;

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
  }

  function displayIssues(issues) {
    const container = document.getElementById('issues-list');
    if (issues.length === 0) {
      container.innerHTML = '<p class="no-issues">No issues found. Great job!</p>';
      return;
    }

    container.innerHTML = issues.map((issue, idx) => `
      <div class="issue-card severity-${issue.severity}">
        <div class="issue-header">
          <span class="issue-type">${issue.type}</span>
          <span class="issue-severity ${issue.severity}">${issue.severity}</span>
        </div>
        <div class="issue-message">${issue.message}</div>
        <div class="issue-location">Position: ${issue.location.start}-${issue.location.end}</div>
        ${issue.suggestedFix ? `<div class="issue-fix">Suggested: <strong>${escapeHtml(issue.suggestedFix)}</strong></div>` : ''}
      </div>
    `).join('');
  }

  function displaySuggestions(suggestions) {
    const container = document.getElementById('suggestions-list');
    if (suggestions.length === 0) {
      container.innerHTML = '<p class="no-issues">No suggestions.</p>';
      return;
    }

    container.innerHTML = suggestions.map((suggestion, idx) => `
      <div class="suggestion-card type-${suggestion.type}">
        <div class="suggestion-type">${suggestion.type.toUpperCase()}</div>
        <div class="suggestion-text">${escapeHtml(suggestion.text)}</div>
        <div class="suggestion-reason">${escapeHtml(suggestion.reason)}</div>
        <div class="suggestion-actions">
          ${suggestion.type === 'accept' ? `<button class="accept-btn" data-idx="${idx}">Accept</button>` : ''}
          ${suggestion.type === 'review' ? `<button class="review-btn" data-idx="${idx}">Review</button>` : ''}
          <button class="ignore-btn" data-idx="${idx}">Ignore</button>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.accept-btn').forEach(btn => {
      btn.addEventListener('click', () => applySuggestion(parseInt(btn.dataset.idx), 'accept'));
    });
    container.querySelectorAll('.review-btn').forEach(btn => {
      btn.addEventListener('click', () => applySuggestion(parseInt(btn.dataset.idx), 'review'));
    });
    container.querySelectorAll('.ignore-btn').forEach(btn => {
      btn.addEventListener('click', () => applySuggestion(parseInt(btn.dataset.idx), 'ignore'));
    });
  }

  function applySuggestion(idx, action) {
    if (!currentResult) return;
    const suggestion = currentResult.suggestions[idx];
    if (!suggestion) return;

    if (action === 'accept' || action === 'review') {
      const correctedTextArea = document.getElementById('corrected-text');
      let text = correctedTextArea.value;
      text = text.replace(new RegExp(escapeRegExp(suggestion.text), 'g'), suggestion.text);
      correctedTextArea.value = text;
    }
  }

  exportBtn.addEventListener('click', async () => {
    const journalId = journalSelect.value;
    if (!journalId || !currentResult) {
      alert('Please select a journal and run a check first.');
      return;
    }

    exportBtn.disabled = true;
    exportBtn.textContent = 'Exporting...';

    try {
      const response = await fetch(`${API_BASE}/api/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ result: currentResult, journalId })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Export failed');
      }

      const exportResult = await response.json();
      document.getElementById('export-text').textContent = exportResult.formattedText;
      document.getElementById('compliance-report').textContent = JSON.stringify(exportResult.complianceReport, null, 2);
      switchTab('export');
    } catch (error) {
      console.error('Export error:', error);
      alert('Error exporting: ' + error.message);
    } finally {
      exportBtn.disabled = false;
      exportBtn.textContent = 'Export to Journal Format';
    }
  });

  copyBtn.addEventListener('click', () => {
    const text = document.getElementById('corrected-text').value;
    navigator.clipboard.writeText(text).then(() => {
      copyBtn.textContent = 'Copied!';
      setTimeout(() => copyBtn.textContent = 'Copy to Clipboard', 2000);
    });
  });

  humanReviewBtn.addEventListener('click', async () => {
    if (!currentResult) return;
    humanReviewBtn.disabled = true;
    humanReviewBtn.textContent = 'Requesting...';

    try {
      const response = await fetch(`${API_BASE}/api/human-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ result: currentResult, userId: 'web-user' })
      });

      if (!response.ok) throw new Error('Human review request failed');
      alert('Human review requested. A specialist will contact you.');
    } catch (error) {
      console.error('Human review error:', error);
      alert('Error requesting human review: ' + error.message);
    } finally {
      humanReviewBtn.disabled = false;
      humanReviewBtn.textContent = 'Request Human Review';
    }
  });

  function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === `${tabName}-tab`);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
});