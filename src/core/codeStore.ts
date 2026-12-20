import type { CodeProject } from './types';

const STORAGE_KEY = 'maxos_code_projects';

export const STARTER_PROJECTS: CodeProject[] = [
  {
    id: 'starter_timer',
    name: 'Ember Timer',
    kind: 'web',
    updatedAt: Date.now(),
    files: [
      {
        path: 'index.html',
        content: `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Ember Timer</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main class="card">
    <h1>Focus Timer</h1>
    <div id="clock">25:00</div>
    <div class="row">
      <button id="toggle">Start</button>
      <button id="reset" class="ghost">Reset</button>
    </div>
  </main>
  <script src="app.js"></script>
</body>
</html>`,
      },
      {
        path: 'style.css',
        content: `body {
  margin: 0; min-height: 100vh; display: grid; place-items: center;
  background: #0B0C0E; color: #F3EFE9; font-family: system-ui, sans-serif;
}
.card {
  background: #15171B; border: 1px solid rgba(243,239,233,0.12);
  border-radius: 20px; padding: 32px 44px; text-align: center;
}
h1 { font-size: 16px; color: #B0AAA2; margin: 0 0 8px; font-weight: 500; }
#clock { font-size: 56px; font-weight: 600; font-variant-numeric: tabular-nums; color: #FF8A3D; margin: 12px 0 24px; }
.row { display: flex; gap: 12px; justify-content: center; }
button {
  background: #FF8A3D; color: #0B0C0E; border: 0; border-radius: 12px;
  padding: 10px 22px; font-weight: 600; cursor: pointer;
}
button.ghost { background: transparent; color: #F3EFE9; border: 1px solid rgba(243,239,233,0.2); }`,
      },
      {
        path: 'app.js',
        content: `let seconds = 25 * 60;
let timer = null;
const clock = document.getElementById('clock');
const toggle = document.getElementById('toggle');
const reset = document.getElementById('reset');

function render() {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  clock.textContent = m + ':' + s;
}

toggle.onclick = () => {
  if (timer) {
    clearInterval(timer); timer = null; toggle.textContent = 'Start';
  } else {
    toggle.textContent = 'Pause';
    timer = setInterval(() => {
      if (seconds > 0) { seconds--; render(); }
      else { clearInterval(timer); timer = null; toggle.textContent = 'Start'; }
    }, 1000);
  }
};

reset.onclick = () => {
  clearInterval(timer); timer = null; seconds = 25 * 60; toggle.textContent = 'Start'; render();
};
render();`,
      },
    ],
  },
];

export function loadCodeProjects(): CodeProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return STARTER_PROJECTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : STARTER_PROJECTS;
  } catch {
    return STARTER_PROJECTS;
  }
}

export function saveCodeProjects(list: CodeProject[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function validProjectPath(path: string): boolean {
  if (!path || path.startsWith('/') || path.includes('..') || path.includes('\\')) return false;
  return /^[a-zA-Z0-9._/-]{1,80}$/.test(path);
}
