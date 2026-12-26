import { useRef } from 'react';
import { useCopy, copyText } from '../useCopy';
import { useToast } from '../../components/Toast';
import './CopyCommand.css';

type Shell = 'bash' | 'powershell' | 'claude' | 'codex';
type Feedback = 'idle' | 'copied' | 'selected';

const SHELL_LABEL: Record<Shell, string> = { bash: 'Git Bash', powershell: 'PowerShell', claude: 'Claude Code', codex: 'Codex' };

export function CopyCommand({ command, label, shell }: { command: string; label?: string; shell?: Shell }) {
  const { status, flash } = useCopy();
  const toast = useToast();
  const codeRef = useRef<HTMLElement>(null);
  // Fallback selection keeps its own message; copied/failed map from the shared hook.
  const feedback: Feedback = status === 'copied' ? 'copied' : status === 'failed' ? 'selected' : 'idle';

  const copy = async () => {
    if (await copyText(command)) {
      flash('copied');
      toast?.show('Copiado');
      return;
    }
    // Fallback: select the text so the user can press Ctrl+C.
    const node = codeRef.current;
    const sel = window.getSelection();
    if (node && sel) {
      const range = document.createRange();
      range.selectNodeContents(node);
      sel.removeAllRanges();
      sel.addRange(range);
      flash('failed');
      toast?.show('Selecionado: use Ctrl+C');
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
        {toast ? '' : feedback === 'copied' ? 'Copiado' : feedback === 'selected' ? 'Selecionado: use Ctrl+C' : ''}
      </span>
    </figure>
  );
}
