/**
 * Code Editor Controller
 * Manages line-number gutter, byte/line counters, drag-and-drop file upload, and jump-to-line.
 */

const ALLOWED_EXTENSIONS = /\.(html|htm|js|mjs|css|txt|jsx|tsx)$/i;

export function createEditorController({ textarea, gutter, container, fileInput, lineCountEl, sizeCountEl, onError, onFileLoaded }) {
  function syncGutter() {
    const lineCount = Math.max(1, textarea.value.split('\n').length);
    const numbers = [];
    for (let i = 1; i <= lineCount; i += 1) {
      numbers.push(i);
    }
    gutter.textContent = numbers.join('\n');
    lineCountEl.textContent = String(lineCount);

    const bytes = new TextEncoder().encode(textarea.value).length;
    sizeCountEl.textContent = bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
  }

  function syncScroll() {
    gutter.scrollTop = textarea.scrollTop;
  }

  function readUploadedFile(file) {
    if (!file) return;
    if (!ALLOWED_EXTENSIONS.test(file.name)) {
      onError('FILE_TYPE');
      return;
    }
    if (file.size > 512 * 1024) {
      onError('INPUT_TOO_LARGE');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      textarea.value = String(reader.result || '');
      syncGutter();
      onFileLoaded(file.name);
    };
    reader.onerror = () => onError('GENERIC');
    reader.readAsText(file, 'utf-8');
  }

  textarea.addEventListener('input', syncGutter);
  textarea.addEventListener('scroll', syncScroll);

  // Support Tab key indentation inside editor
  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = `${textarea.value.slice(0, start)}  ${textarea.value.slice(end)}`;
      textarea.selectionStart = textarea.selectionEnd = start + 2;
      syncGutter();
    }
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    readUploadedFile(file);
    fileInput.value = '';
  });

  // Drag & Drop support
  container.addEventListener('dragover', (e) => {
    e.preventDefault();
    container.classList.add('drag-over');
  });

  container.addEventListener('dragleave', () => {
    container.classList.remove('drag-over');
  });

  container.addEventListener('drop', (e) => {
    e.preventDefault();
    container.classList.remove('drag-over');
    const file = e.dataTransfer?.files?.[0];
    readUploadedFile(file);
  });

  syncGutter();

  return {
    getValue: () => textarea.value,
    setValue: (code) => {
      textarea.value = code;
      syncGutter();
    },
    clear: () => {
      textarea.value = '';
      syncGutter();
    },
    jumpToLine: (lineNum) => {
      const lines = textarea.value.split('\n');
      const clamped = Math.max(1, Math.min(lineNum, lines.length));
      let charIndex = 0;
      for (let i = 0; i < clamped - 1; i += 1) {
        charIndex += lines[i].length + 1;
      }
      textarea.focus();
      textarea.setSelectionRange(charIndex, charIndex + (lines[clamped - 1]?.length || 0));
      const approxLineHeight = 20;
      textarea.scrollTop = Math.max(0, (clamped - 4) * approxLineHeight);
      syncScroll();
    }
  };
}
