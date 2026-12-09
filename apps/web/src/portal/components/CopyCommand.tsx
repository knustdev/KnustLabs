import { useEffect, useRef, useState } from 'react';
import './CopyCommand.css';

type Shell = 'bash' | 'powershell' | 'claude' | 'codex';
type Feedback = 'idle' | 'copied' | 'selected';

const SHELL_LABEL: Record<Shell, string> = { bash: 'Git Bash', powershell: 'PowerShell', claude: 'Claude Code', codex: 'Codex' };

export function CopyCommand({ command, label, shell }: { command: string; label?: string; shell?: Shell }) {
  const [feedback, setFeedback] = useState<Feedback>('idle');
  const codeRef = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = (next: Feedback) => {
    setFeedback(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFeedback('idle'), 2000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      flash('copied');
    } catch {
      // Fallback: select the text so the user can press Ctrl+C.
      const node = codeRef.current;
      const sel = window.getSelection();
      if (node && sel) {
        const range = document.createRange();
        range.selectNodeContents(node);
        sel.removeAllRanges();
        sel.addRange(range);
        flash('selected');
      }
    }
  };

  const caption = label ?? (shell ? SHELL_LABEL[shell] : undefined);
  return (
    <figure className="kp-copy">
      {caption ? <figcaption className="kp-copy-label">{caption}</figcaption> : null}
      <div className="kp-copy-body">
        <pre className="kp-copy-pre"><code ref={codeRef}>{command}</code></pre>
        <button type="button" className="kp-copy-btn ix-press" onClick={copy} aria-label={`Copiar comando: ${command}`}>
          Copiar
        </button>
      </div>
      <span className="kp-copy-status" role="status" aria-live="polite">
        {feedback === 'copied' ? 'Copiado' : feedback === 'selected' ? 'Selecionado: use Ctrl+C' : ''}
      </span>
    </figure>
  );
}
