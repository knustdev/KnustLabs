import { getSession } from '../../lib/auth';
import { AssistantChat } from '../assistant/AssistantChat';
import { PageHeader } from '../components/PageHeader';
import './Assistant.css';

export function Assistant() {
  return (
    <>
      <PageHeader title="Assistente IA" description="Ajuda para configurar e usar o produto.">
        <p className="as-badge">Em preparação: o serviço do assistente ainda está sendo conectado.</p>
      </PageHeader>
      <AssistantChat token={getSession()?.token ?? null} />
    </>
  );
}
