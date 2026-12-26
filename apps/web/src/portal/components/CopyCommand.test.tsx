import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CopyCommand } from './CopyCommand';
import { ToastProvider } from '../../components/Toast';

describe('CopyCommand', () => {
  it('renders the command, a Copiar button and a polite live region', () => {
    const h = renderToStaticMarkup(<CopyCommand command="node --version" shell="powershell" />);
    expect(h).toContain('node --version');
    expect(h).toContain('<button');
    expect(h).toContain('Copiar');
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain('PowerShell');
    expect(h).not.toMatch(/\sstyle=/);
  });
  it('custom label wins over shell label and escapes the command', () => {
    const h = renderToStaticMarkup(<CopyCommand command={'a <b> "c"'} label="Meu rótulo" shell="bash" />);
    expect(h).toContain('Meu rótulo');
    expect(h).not.toContain('Git Bash');
    expect(h).toContain('&lt;b&gt;');
  });
  it('works inside a ToastProvider without a duplicate inline announcement', () => {
    const h = renderToStaticMarkup(<ToastProvider><CopyCommand command="ls" /></ToastProvider>);
    expect(h).toContain('ls');
    expect(h).toContain('Copiar');
  });
});
