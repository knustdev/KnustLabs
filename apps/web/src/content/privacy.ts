// Texto fornecido pelo dono. Sem CPF nem endereço: o repositório é público.
// Uma lista dentro de `body` vira <ul>; uma string vira <p>.
export type PrivacySection = { title: string; body: (string | string[])[] };

export const PRIVACY_EMAIL = 'knust.dev@gmail.com';

export const PRIVACY: { title: string; updated: string; sections: PrivacySection[] } = {
  title: 'Política de privacidade',
  updated: 'Última atualização: 28 de dezembro de 2026',
  sections: [
    {
      title: '1. Quem somos',
      body: [
        'A Knust Labs é uma empresa de tecnologia que desenvolve softwares, automações, integrações e soluções baseadas em inteligência artificial.',
        'Esta Política de Privacidade explica como os dados pessoais são coletados, utilizados, armazenados e protegidos durante a utilização dos canais digitais e formulários de contato da Knust Labs.',
        'Controlador dos dados: Knust Labs. Responsável: Ryan Andrade Knust.',
        `Contato para assuntos de privacidade: ${PRIVACY_EMAIL}.`,
      ],
    },
    {
      title: '2. Quais dados coletamos',
      body: [
        'Quando você utiliza nosso formulário de contato ou solicita uma proposta, podemos coletar:',
        ['Nome.', 'Endereço de e-mail.', 'Nome da empresa.', 'Segmento de atuação.', 'Serviço de interesse.', 'Descrição da necessidade ou problema.', 'Sistemas utilizados pela empresa.', 'Prazo desejado.', 'Informações de orçamento, quando fornecidas.', 'Informações adicionais enviadas voluntariamente.', 'Origem do acesso (serviço e página de onde o formulário foi aberto).', 'Data e versão do consentimento.'],
        'Também poderão ser tratados dados técnicos necessários à segurança e ao funcionamento do formulário, como endereço IP, registros de requisições e informações relacionadas à prevenção de abusos.',
        'Não solicitamos intencionalmente dados pessoais sensíveis por meio do formulário comercial.',
      ],
    },
    {
      title: '3. Conta e pagamento do Knust AI Setup',
      body: [
        'Para comprar e acessar o Knust AI Setup, tratamos também:',
        ['Dados de acesso à conta: e-mail, senha (tratada pelo serviço de autenticação) e links de acesso enviados por e-mail.', 'Dados de pagamento informados na página de pagamento hospedada pelo Stripe, como telefone e, quando informados ou necessários, nome e endereço. Os dados do cartão não passam pelos nossos formulários.', 'Registros de compra e assinatura, identificadores do Stripe e o vínculo com a sua conta.'],
      ],
    },
    {
      title: '4. Para que utilizamos os dados',
      body: [
        'Os dados poderão ser utilizados para:',
        ['Receber e analisar solicitações comerciais.', 'Compreender as necessidades apresentadas.', 'Entrar em contato com o solicitante.', 'Elaborar propostas comerciais.', 'Avaliar a viabilidade técnica de projetos.', 'Manter registros do atendimento.', 'Criar e manter a conta, processar pagamentos e entregar o produto contratado.', 'Prevenir fraudes, abusos e envios automatizados indevidos.', 'Cumprir obrigações legais e regulatórias.'],
        'Os dados não serão utilizados para finalidades incompatíveis com aquelas informadas nesta Política.',
      ],
    },
    {
      title: '5. Bases legais',
      body: [
        'O tratamento poderá ocorrer conforme as bases legais aplicáveis da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), incluindo:',
        ['Consentimento do titular, quando aplicável.', 'Procedimentos preliminares relacionados a contrato, a pedido do titular.', 'Cumprimento de obrigação legal ou regulatória.', 'Exercício regular de direitos.', 'Legítimo interesse, quando aplicável e respeitados os direitos e as expectativas legítimas do titular.'],
        'A base legal será avaliada de acordo com cada finalidade de tratamento.',
      ],
    },
    {
      title: '6. Compartilhamento e fornecedores',
      body: [
        'Para operar seus serviços, a Knust Labs poderá utilizar fornecedores tecnológicos responsáveis por infraestrutura, armazenamento, processamento e comunicação:',
        ['Vercel: hospedagem do site e da API.', 'Supabase: banco de dados, armazenamento das solicitações comerciais e autenticação de contas.', 'Resend: envio de comunicações e notificações relacionadas ao atendimento comercial.', 'Stripe: processamento de pagamentos.'],
        'Esses fornecedores poderão tratar dados conforme suas funções e os contratos ou condições aplicáveis.',
        'A Knust Labs não comercializa dados pessoais dos solicitantes.',
        'Eventuais compartilhamentos adicionais ocorrerão quando necessários à prestação dos serviços, ao cumprimento de obrigações legais ou ao exercício regular de direitos.',
      ],
    },
    {
      title: '7. Armazenamento e retenção',
      body: [
        'As informações recebidas pelo formulário comercial serão mantidas na nossa base pelo período de até 12 meses após a última interação comercial válida relacionada à solicitação. Após esse período, os dados serão eliminados.',
        'Cópias em e-mails de notificação, registros de fornecedores e backups podem seguir prazos próprios.',
        'Poderão ser conservadas informações específicas por período adicional quando houver obrigação legal, necessidade de exercício regular de direitos ou outra hipótese legítima prevista na legislação.',
        'Os dados relacionados a contas de usuários e transações comerciais poderão ser conservados enquanto forem necessários para a prestação dos serviços, manutenção da conta, cumprimento de obrigações legais e regulatórias ou exercício regular de direitos. Os prazos de retenção desses dados são distintos do prazo de 12 meses aplicável às solicitações comerciais recebidas pelo formulário de contato.',
        'Registros técnicos de segurança poderão seguir prazos próprios, proporcionais às suas finalidades.',
      ],
    },
    {
      title: '8. Segurança da informação',
      body: [
        'A Knust Labs adota medidas técnicas e administrativas destinadas a proteger os dados pessoais contra acessos não autorizados, perda, alteração, divulgação indevida e outras formas de tratamento inadequado.',
        'As medidas de segurança são avaliadas conforme a natureza dos dados, os riscos envolvidos e a infraestrutura utilizada.',
        'O acesso às informações deverá ser limitado a pessoas e sistemas autorizados, conforme suas respectivas necessidades operacionais.',
      ],
    },
    {
      title: '9. Transferência internacional',
      body: [
        'Alguns fornecedores de infraestrutura e tecnologia poderão processar informações em servidores localizados fora do Brasil.',
        'Quando houver transferência internacional de dados pessoais, a Knust Labs deverá observar os requisitos aplicáveis da LGPD e da regulamentação da Autoridade Nacional de Proteção de Dados.',
        'As condições e os mecanismos aplicáveis serão informados conforme os fornecedores e a infraestrutura efetivamente utilizados.',
      ],
    },
    {
      title: '10. Direitos dos titulares',
      body: [
        'Nos termos da LGPD, o titular poderá solicitar, observadas as condições legais:',
        ['Confirmação da existência de tratamento.', 'Acesso aos dados pessoais.', 'Correção de informações incompletas, inexatas ou desatualizadas.', 'Anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desconformidade.', 'Portabilidade, quando aplicável.', 'Eliminação dos dados tratados com consentimento, ressalvadas as hipóteses legais de conservação.', 'Informação sobre compartilhamentos.', 'Revogação do consentimento.', 'Informações sobre a possibilidade de não consentir e suas consequências, quando aplicável.'],
        'As solicitações poderão ser realizadas pelo canal de privacidade indicado nesta Política.',
      ],
    },
    {
      title: '11. Cookies e tecnologias semelhantes',
      body: [
        'O site poderá utilizar cookies e tecnologias semelhantes necessários ao funcionamento e à segurança da plataforma. Hoje usamos o armazenamento do navegador em duas categorias:',
        ['Essencial: manter a sessão de login enquanto a aba está aberta.', 'Preferências: pausa das animações, ajustes e listas da área do cliente, ponto em que você parou nos vídeos, a sua escolha no aviso de cookies e, somente enquanto a aba está aberta, se a abertura de /setup já foi vista e a posição de rolagem das páginas.'],
        'Não usamos ferramentas de análise, publicidade ou rastreamento.',
        'No aviso de cookies você pode aceitar ou recusar itens opcionais, que hoje não existem. Se criarmos itens opcionais, perguntaremos de novo. A escolha pode ser mudada a qualquer momento em "Preferências de cookies", no rodapé das páginas públicas do site.',
        'Caso sejam implementadas ferramentas adicionais de análise, publicidade ou rastreamento, suas finalidades e condições de utilização deverão ser informadas ao titular, com os mecanismos de escolha e consentimento aplicáveis.',
      ],
    },
    {
      title: '12. Contato comercial iniciado pela Knust Labs',
      body: [
        'A Knust Labs também pode procurar empresas para apresentar serviços de tecnologia relacionados à atividade delas.',
        'Para isso, usamos o nome da empresa, cidade, segmento, site e canais comerciais publicados pela própria empresa. As fontes são os sites das empresas e fontes públicas.',
        'A base legal é o legítimo interesse (LGPD, art. 7º, IX). O contato é feito por e-mail ou pelo formulário do site da empresa, com revisão humana de cada mensagem.',
        'Os dados são mantidos por até 12 meses após o último contato. Quem pede para não ser contatado entra numa lista de bloqueio, mantida somente com o dado necessário para respeitar o pedido.',
        `Você pode saber a origem dos dados, acessá-los, corrigi-los, pedir a exclusão ou se opor ao contato pelo e-mail ${PRIVACY_EMAIL}, ou respondendo à mensagem. Também é possível procurar a ANPD.`,
      ],
    },
    {
      title: '13. Atualizações desta Política',
      body: [
        'Esta Política poderá ser atualizada para refletir mudanças operacionais, tecnológicas ou legais.',
        'A versão vigente será disponibilizada nesta página, acompanhada da respectiva data de atualização.',
      ],
    },
    {
      title: '14. Contato',
      body: [
        'Para dúvidas, solicitações ou questões relacionadas à privacidade e à proteção de dados pessoais, entre em contato:',
        `Knust Labs. E-mail: ${PRIVACY_EMAIL}.`,
        'As solicitações serão analisadas conforme os requisitos e prazos aplicáveis da legislação.',
      ],
    },
  ],
};
