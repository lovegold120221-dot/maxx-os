import { useMemo, useState, type FormEvent } from 'react';
import JSZip from 'jszip';
import { Download, Eye, FileCode2, Play, Sparkles, Trash2 } from 'lucide-react';
import { loadCodeProjects, saveCodeProjects, validProjectPath } from '../core/codeStore';
import type { CodeProject } from '../core/types';

function buildPreviewDoc(project: CodeProject): string {
  const html = project.files.find((f) => f.path === 'index.html')?.content ?? '<p>index.html is missing.</p>';
  const css = project.files.filter((f) => f.path.endsWith('.css')).map((f) => f.content).join('\n');
  const js = project.files.filter((f) => f.path.endsWith('.js')).map((f) => f.content).join('\n');

  let doc = html
    .replace(/<link[^>]+href=["'][^"']+\.css["'][^>]*>/gi, '')
    .replace(/<script[^>]+src=["'][^"']+\.js["'][^>]*><\/script>/gi, '');

  if (css) doc = doc.replace('</head>', `<style>${css}</style></head>`);
  if (js) doc = doc.replace('</body>', `<script>${js}</script></body>`);
  return doc;
}

export function CodeScreen({
  initialPrompt,
  onConsumeInitialPrompt,
  onClose,
}: {
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
  onClose: () => void;
}) {
  const [projects, setProjects] = useState<CodeProject[]>(loadCodeProjects);
  const [selectedId, setSelectedId] = useState<string>(projects[0]?.id ?? '');
  const [filePath, setFilePath] = useState<string>(projects[0]?.files[0]?.path ?? 'index.html');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [preview, setPreview] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const project = projects.find((p) => p.id === selectedId) ?? projects[0] ?? null;
  const file = project?.files.find((f) => f.path === filePath) ?? project?.files[0] ?? null;

  const previewHtml = useMemo(() => (project ? buildPreviewDoc(project) : ''), [project]);

  const persist = (next: CodeProject[]) => {
    setProjects(next);
    saveCodeProjects(next);
  };

  const generateProject = async (text: string) => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setStatus('Building project…');
    try {
      const res = await fetch('/api/code/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate project.');
      const nextProj: CodeProject = {
        id: data.id || `proj_${Date.now()}`,
        name: data.name || 'Generated App',
        kind: 'web',
        files: (data.files ?? []).filter((f: { path: string }) => validProjectPath(f.path)),
        updatedAt: Date.now(),
      };
      if (nextProj.files.length === 0) throw new Error('No valid files returned.');
      persist([nextProj, ...projects]);
      setSelectedId(nextProj.id);
      setFilePath(nextProj.files[0].path);
      setPreview(true);
      setStatus(`Created ${nextProj.name}.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setBusy(false);
    }
  };

  if (initialPrompt) {
    const p = initialPrompt;
    onConsumeInitialPrompt?.();
    void generateProject(p);
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    setPrompt('');
    void generateProject(text);
  };

  const handleSaveEdit = () => {
    if (!project || !file) return;
    const next = projects.map((p) =>
      p.id === project.id
        ? {
            ...p,
            updatedAt: Date.now(),
            files: p.files.map((f) => (f.path === file.path ? { ...f, content: draft } : f)),
          }
        : p
    );
    persist(next);
    setEditing(false);
    setStatus(`Saved ${file.path}.`);
  };

  const handleExportZip = async () => {
    if (!project) return;
    const zip = new JSZip();
    project.files.forEach((f) => {
      if (validProjectPath(f.path)) zip.file(f.path, f.content);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`Exported ${project.name}.zip.`);
  };

  const handleDelete = () => {
    if (!project) return;
    const next = projects.filter((p) => p.id !== project.id);
    persist(next);
    setSelectedId(next[0]?.id ?? '');
    setFilePath(next[0]?.files[0]?.path ?? '');
    setPreview(false);
    setStatus(`Deleted ${project.name}.`);
  };

  return (
    <div className="h-screen flex flex-col bg-[#0B0C0E] text-[#F3EFE9]">
      <header className="flex items-center gap-3 px-4 py-2.5 bg-[#15171B] border-b border-[#F3EFE9]/10 min-w-0">
        <span className="font-semibold text-[15px] min-w-0 truncate">Max Studio · Code</span>
        <div className="flex-1" />
        {project && (
          <button
            type="button"
            onClick={() => {
              setPreview((v) => !v);
              setEditing(false);
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1C1F24] text-[13px] text-[#FF8A3D] cursor-pointer"
          >
            {preview ? <FileCode2 className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {preview ? 'Files' : 'Preview'}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 px-3 py-1.5 rounded-xl text-[13px] text-[#B0AAA2] hover:bg-[#1C1F24] cursor-pointer"
        >
          Close
        </button>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 px-4 py-2 bg-[#0B0C0E] border-b border-[#F3EFE9]/10 min-w-0"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask Max to build a web app…"
          className="flex-1 min-w-0 rounded-xl bg-[#15171B] border border-[#F3EFE9]/15 px-3.5 py-2 text-[14px] text-[#F3EFE9] placeholder:text-[#8C867F] focus:outline-none focus:border-[#FF8A3D]"
        />
        <button
          type="submit"
          disabled={busy || !prompt.trim()}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF8A3D] text-[#0B0C0E] text-[13px] font-semibold disabled:opacity-40 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {busy ? 'Building…' : 'Build'}
        </button>
      </form>

      {projects.length > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 bg-[#15171B]/60 border-b border-[#F3EFE9]/10 overflow-x-auto">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedId(p.id);
                setFilePath(p.files[0]?.path ?? '');
                setEditing(false);
                setPreview(false);
              }}
              className={`px-3 py-1 rounded-lg text-[13px] whitespace-nowrap cursor-pointer ${
                p.id === project?.id
                  ? 'bg-[#FF8A3D]/20 text-[#FF8A3D] font-medium'
                  : 'text-[#B0AAA2] hover:text-[#F3EFE9]'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {project && !preview && (
        <div className="flex items-center gap-2 px-4 py-2 border-b border-[#F3EFE9]/10 overflow-x-auto">
          <div className="flex items-center gap-1">
            {project.files.map((f) => (
              <button
                key={f.path}
                type="button"
                disabled={editing}
                onClick={() => setFilePath(f.path)}
                className={`px-3 py-1 rounded-lg text-[12px] font-mono-code cursor-pointer ${
                  f.path === file?.path ? 'bg-[#1C1F24] text-[#F3EFE9]' : 'text-[#8C867F] hover:text-[#F3EFE9]'
                }`}
              >
                {f.path}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => setPreview(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] text-[#FF8A3D] hover:bg-[#1C1F24] rounded-lg cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Run
          </button>
          {file && (
            <button
              type="button"
              onClick={() => {
                if (editing) handleSaveEdit();
                else {
                  setDraft(file.content);
                  setEditing(true);
                }
              }}
              className="px-2.5 py-1 text-[12px] text-[#F3EFE9] hover:bg-[#1C1F24] rounded-lg cursor-pointer"
            >
              {editing ? 'Save' : 'Edit'}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleExportZip()}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] text-[#F3EFE9] hover:bg-[#1C1F24] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export zip
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] text-[#FF8A8A] hover:bg-[#1C1F24] rounded-lg cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      )}

      {status && (
        <div className="px-4 py-1.5 text-[12px] text-[#FFC48A] bg-[#15171B] border-b border-[#F3EFE9]/10 break-words [overflow-wrap:anywhere]">
          {status}
        </div>
      )}

      <div className="flex-1 min-h-0">
        {!project ? (
          <div className="p-8 text-[14px] text-[#B0AAA2]">
            No code projects yet. Describe an app above for Max to build.
          </div>
        ) : preview ? (
          <iframe
            srcDoc={previewHtml}
            title="Offline Code Preview"
            sandbox="allow-scripts"
            className="w-full h-full border-0 bg-[#0B0C0E]"
          />
        ) : editing && file ? (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full h-full bg-[#0B0C0E] text-[#F3EFE9] font-mono-code text-[13px] p-4 border-0 focus:outline-none resize-none"
          />
        ) : (
          <div className="h-full overflow-auto p-4 font-mono-code text-[13px] leading-6">
            {(file?.content ?? '').split('\n').map((line, i) => (
              <div key={i} className="flex gap-4 hover:bg-[#15171B]">
                <span className="w-8 shrink-0 text-right text-[#8C867F] select-none tabular-nums">
                  {i + 1}
                </span>
                <pre className="m-0 whitespace-pre text-[#F3EFE9]">{line || ' '}</pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
