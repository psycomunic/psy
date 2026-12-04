/**
 * Formato dos dados da plataforma.
 *
 * Estes tipos espelham as views de supabase/migrations/0004. Mudou a
 * view, muda aqui, e o TypeScript aponta toda tela que quebrou.
 */

export type Situacao = 'saudavel' | 'atencao' | 'critico' | 'sem_dado';

export const rotuloSituacao: Record<Situacao, string> = {
  saudavel: 'Saudável',
  atencao: 'Atenção',
  critico: 'Crítico',
  sem_dado: 'Sem dado',
};

/** Uma conta cliente com o resumo do mês e o sinal de risco. */
export const TIPOS_CONTA = ['ecommerce', 'trafego', 'outro'] as const;
export type TipoConta = (typeof TIPOS_CONTA)[number];

export const rotuloTipoConta: Record<TipoConta, string> = {
  ecommerce: 'Loja online / E-commerce',
  trafego: 'Tráfego pago / Negócio local',
  outro: 'Site / Social / Outro serviço',
};

export type ContaResumo = {
  id: string;
  nome: string;
  tipo: TipoConta;
  perfilMetrica:
    | 'automatico'
    | 'whatsapp'
    | 'leads'
    | 'ecommerce'
    | 'vendas_midia'
    | 'branding'
    | 'personalizado';
  kpisVisiveis: string[] | null;
  segmento: string | null;
  plataforma: string | null;
  situacao: Situacao;
  receita: number;
  receitaAtribuida: number;
  investimento: number;
  conversas: number;
  leadsCaptados: number;
  comprasAtribuidas: number;
  alcance: number;
  cliquesLink: number;
  mer: number | null;
  metaAtingida: number | null;
  receitaMeta: number | null;
  verbaMeta: number | null;
  resultadoMeta: number | null;
  custoResultadoTeto: number | null;
  receitaDiaNecessaria: number | null;
  variacaoReceita: number | null;
  ultimoDia: string | null;
  responsavel: string | null;
};

/** Um dia da série histórica de uma conta. */
export type DiaKpi = {
  dia: string;
  sessoes: number;
  pedidosCaptados: number;
  pedidosAprovados: number;
  novosClientes: number;
  receita: number;
  receitaAtribuida: number;
  investimento: number;
  impressoes: number;
  alcance: number;
  cliques: number;
  cliquesLink: number;
  visitasPagina: number;
  conversas: number;
  leadsCaptados: number;
  comprasAtribuidas: number;
  carrinhos: number;
  checkouts: number;
  engajamentos: number;
  visualizacoesVideo: number;
  mer: number | null;
  ticketMedio: number | null;
  cac: number | null;
  taxaConversao: number | null;
  taxaAprovacao: number | null;
};

/** Desempenho por canal de aquisição. */
export type CanalKpi = {
  canal: string;
  receita: number;
  receitaAtribuida: number;
  investimento: number;
  pedidos: number;
  conversas: number;
  leadsCaptados: number;
  comprasAtribuidas: number;
  impressoes: number;
  alcance: number;
  cliques: number;
  cliquesLink: number;
  roas: number | null;
  roasDeclarado: number | null;
  cpc: number | null;
  ctr: number | null;
};

/** Desempenho acumulado por campanha dentro de um período. */
export type CampanhaResumo = {
  campanhaId: string;
  campanhaNome: string;
  provedor: string;
  canal: string;
  objetivo:
    | 'mensagens'
    | 'leads'
    | 'vendas'
    | 'trafego'
    | 'alcance'
    | 'engajamento'
    | 'video'
    | 'outro';
  statusCampanha: string | null;
  investimento: number;
  impressoes: number;
  alcance: number;
  cliques: number;
  cliquesLink: number;
  visitasPagina: number;
  conversas: number;
  leadsCaptados: number;
  comprasAtribuidas: number;
  receitaAtribuida: number;
  carrinhos: number;
  checkouts: number;
  engajamentos: number;
  visualizacoesVideo: number;
  ctr: number | null;
  cpc: number | null;
  cpm: number | null;
};

/** Marco no diário de bordo da conta. */
export type Marco = {
  id: string;
  dia: string;
  tipo: string;
  titulo: string;
  detalhe: string | null;
};

/** Painel financeiro da agência. */
export type FinanceiroMes = {
  receitaRecorrente: number;
  contratosAtivos: number;
  /** Emitido para a competência do mês. Não é o mesmo que recebido. */
  faturadoMes: number;
  recebidoMes: number;
  /** O mesmo recebimento, menos a taxa do gateway. */
  recebidoLiquidoMes: number;
  aReceberMes: number;
  inadimplencia: number;
  faturasVencidas: number;
  despesaMes: number;
  despesaPrevistaMes: number;
  verbaSobGestao: number;
};

/** Um mês da série de 12. */
export type MesFinanceiro = {
  mes: string;
  faturado: number;
  recebido: number;
  despesa: number;
};

export type Despesa = {
  id: string;
  descricao: string;
  categoria: string | null;
  valor: number;
  vencimento: string;
  pagoEm: string | null;
  status: 'previsto' | 'pago' | 'atrasado' | 'cancelado';
  conta: string | null;
  /** Dias até vencer. Negativo já venceu. */
  diasAteVencer: number;
};

export const ESTAGIOS = [
  'novo',
  'pronto',
  'contato',
  'diagnostico',
  'proposta',
  'negociacao',
  'ganho',
  'perdido',
] as const;
export type Estagio = (typeof ESTAGIOS)[number];

export const rotuloEstagio: Record<Estagio, string> = {
  /* "Novo" é a caixa de entrada da pesquisa, e "Pronto" é a fila de
     quem já passou pelo filtro. Os dois juntos numa coluna só
     obrigavam a abrir card por card para saber qual era qual. */
  novo: 'Novo',
  pronto: 'Pronto para abordar',
  contato: 'Contato feito',
  diagnostico: 'Diagnóstico',
  proposta: 'Proposta enviada',
  negociacao: 'Negociação',
  ganho: 'Ganho',
  perdido: 'Perdido',
};

export const COBRANCAS = ['mensal', 'projeto'] as const;
export type Cobranca = (typeof COBRANCAS)[number];

export const rotuloCobranca: Record<Cobranca, string> = {
  mensal: 'Mensalidade',
  projeto: 'Pagamento único',
};

/** Como o valor aparece ao lado do número. "/mês" muda tudo. */
export const unidadeCobranca: Record<Cobranca, string> = {
  mensal: '/mês',
  projeto: ' uma vez',
};

/**
 * Sugestões de trabalho avulso, para o campo de serviço.
 *
 * Sugestão, e não lista fechada: é `datalist`, então o que não estiver
 * aqui se digita. Virar enum obrigaria uma migração a cada serviço
 * novo que a Psy Comunic resolver vender.
 */
export const SERVICOS_CONTRATO_RECORRENTE = [
  'Gestão de Tráfego Pago',
  'Tráfego Pago (Meta Ads / WhatsApp)',
  'Tráfego Pago (Google Ads)',
  'Tráfego Pago (Meta + Google Ads)',
  'Site por Assinatura (Mensal)',
  'Tráfego Pago + Site Mensal',
  'Manutenção e Hospedagem de Site',
  'Social Media e Conteúdo',
  'Criativos de Performance',
  'Google Meu Negócio e SEO Local',
  'Automação de WhatsApp e CRM',
  'Gestão de E-commerce Completa',
  'Gestão de Marketplaces',
  'Assessoria / Consultoria Mensal',
] as const;

export const SERVICOS_AVULSOS = [
  'Gestão de Tráfego Pago',
  'Tráfego Pago (Meta Ads / WhatsApp)',
  'Tráfego Pago (Google Ads)',
  'Site por Assinatura (Mensal)',
  'Tráfego Pago + Site',
  'Criação de site',
  'Landing page',
  'Loja virtual',
  'Repaginação da loja',
  'Manutenção e hospedagem de site',
  'Social Media e criação de conteúdo',
  'Criativos para anúncios',
  'Google Meu Negócio e SEO',
  'Automação de WhatsApp e integração',
  'Identidade visual',
] as const;

export type Lead = {
  id: string;
  nome: string;
  empresa: string | null;
  email: string | null;
  telefone: string | null;
  estagio: Estagio;
  origem: string | null;
  /**
   * Como este lead paga.
   *
   * `mensal` recomeça todo mês. `projeto` cobra uma vez e termina, que
   * é o caso de site, landing page, identidade visual e SEO. O funil
   * fecha os dois em totais separados, e eles nunca se somam.
   */
  cobranca: Cobranca;
  /** O que está sendo vendido, quando é trabalho avulso. */
  servico: string | null;
  /** Valor estimado. Mensal ou do projeto inteiro, conforme `cobranca`.
      NÃO confundir com a verba de mídia. */
  valorFee: number | null;
  valorVerba: number | null;
  probabilidade: number | null;
  responsavel: string | null;
  responsavelId: string | null;
  proximoPasso: string | null;
  proximoPassoEm: string | null;
  /** Dias no estágio atual. Mantido pelo BANCO, por gatilho. */
  diasNoEstagio: number;
  /** Dias desde a entrada do lead. Calculado na camada de dados, e
      nunca no render: Date.now() durante render e chamada impura. */
  diasDesdeEntrada: number;
  motivoPerda: string | null;
  /** Preenchido quando o lead virou cliente. */
  contaId: string | null;
  criadoEm: string;
};

/** Resumo de um estágio do funil. */
export type EstagioFunil = {
  estagio: Estagio;
  quantidade: number;
  /*
    Dois dinheiros, e nunca um só.

    Era `valorTotal` e `valorPonderado`, somando mensalidade com obra
    de entrega única. O nome estava certo e o conteúdo errado, que é a
    pior combinação possível: a tela parecia saudável.
  */
  valorMensal: number;
  valorProjeto: number;
  ponderadoMensal: number;
  ponderadoProjeto: number;
  diasMedios: number | null;
  parados: number;
};

export const ESCOPOS_CONTA = [
  'Tráfego Meta Ads',
  'Google Ads',
  'Site por assinatura (mensal)',
  'Manutenção e hospedagem de site',
  'Landing page / Site',
  'Loja virtual / E-commerce',
  'Criativos de performance',
  'Social media e conteúdo',
  'CRM e automação WhatsApp',
  'SEO / Google Meu Negócio',
  'Marketplaces',
  'Assessoria comercial',
] as const;

export const ITENS_CHECKLIST_ONBOARDING = [
  { chave: 'acessos', rotulo: 'Acessos de BM, conta de anúncios e Instagram liberados' },
  { chave: 'rastreamento', rotulo: 'Pixel, API de Conversões ou eventos de WhatsApp validados' },
  { chave: 'fontes', rotulo: 'Fontes de dados vinculadas e sincronizando no painel' },
  { chave: 'briefing', rotulo: 'Briefing estratégico, público e oferta principal preenchidos' },
  { chave: 'metas', rotulo: 'Metas do mês (verba, volume e teto de custo) definidas' },
  { chave: 'campanhas', rotulo: 'Estrutura de campanhas e criativos no ar' },
] as const;

export type LinksUteisConta = {
  drive?: string;
  comercial?: string;
  gerenciador?: string;
  extra?: string;
};

export const METODOS_RECARGA_MIDIA = [
  'pix_agencia_gera',
  'pix_cliente_direto',
  'pix_para_agencia',
  'boleto_meta',
  'cartao_cliente',
  'cartao_agencia',
] as const;
export type MetodoRecargaMidia = (typeof METODOS_RECARGA_MIDIA)[number];

export const rotuloMetodoRecarga: Record<MetodoRecargaMidia, string> = {
  pix_agencia_gera: 'PIX na Meta (agência gera código e envia)',
  pix_cliente_direto: 'PIX na Meta (cliente entra e paga direto)',
  pix_para_agencia: 'PIX p/ agência (agência recarrega na conta)',
  boleto_meta: 'Boleto bancário Meta (1 a 3 dias úteis)',
  cartao_cliente: 'Cartão de crédito do cliente (automático)',
  cartao_agencia: 'Cartão da agência (reembolso combinado)',
};

export const FREQUENCIAS_RECARGA_MIDIA = [
  'conforme_saldo',
  'semanal',
  'quinzenal',
  'mensal',
] as const;
export type FrequenciaRecargaMidia = (typeof FREQUENCIAS_RECARGA_MIDIA)[number];

export const rotuloFrequenciaRecarga: Record<FrequenciaRecargaMidia, string> = {
  conforme_saldo: 'Quando o saldo baixar (automático)',
  semanal: 'Toda semana (dia fixo)',
  quinzenal: 'Quinzenal (dias 1 e 15)',
  mensal: 'Uma vez por mês (dia fixo)',
};

export type ConfigRecargaMidia = {
  responsavelNome: string | null;
  responsavelWhatsapp: string | null;
  responsavelCargo: string | null;
  metodoPagamento: MetodoRecargaMidia;
  frequencia: FrequenciaRecargaMidia;
  /** Em `semanal`: 1 (segunda) a 6 (sábado). Em `mensal`: 1 a 28. */
  diaPreferido: number | null;
  valorPadrao: number | null;
  /** Quantos dias ANTES de zerar devemos pedir a recarga para nunca pausar. */
  antecedenciaDias: number;
  observacoes: string | null;
};

export type MetaMesConta = {
  receitaMeta: number | null;
  verbaMeta: number | null;
  resultadoMeta: number | null;
  custoResultadoTeto: number | null;
};

export type ResumoCarteiraOperacional = {
  tarefasAbertas: number;
  tarefasAtrasadas: number;
  projetosAtivos: number;
  projetosComAlteracao: number;
  projetosComCliente: number;
};

/** Ficha completa de uma loja. */
export type ContaFicha = {
  id: string;
  nome: string;
  tipo: TipoConta;
  perfilMetrica: ContaResumo['perfilMetrica'];
  kpisVisiveis: string[] | null;
  razaoSocial: string | null;
  documento: string | null;
  plataforma: string | null;
  site: string | null;
  instagram: string | null;
  segmento: string | null;
  situacao: 'prospect' | 'onboarding' | 'ativa' | 'pausada' | 'encerrada';
  dataInicio: string | null;
  observacoes: string | null;
  responsavel: string | null;
  responsavelId: string | null;
  escopo: string[];
  objetivoPrincipal: string | null;
  publicoAlvo: string | null;
  ofertaPrincipal: string | null;
  diferenciais: string | null;
  linksUteis: LinksUteisConta;
  recargaMidia?: ConfigRecargaMidia | null;
  checklistOnboarding: Record<string, boolean>;
  /** Nota de 0 a 100 e o porquê. */
  pontuacao: number | null;
  tarefasAtrasadas: number;
  inadimplencia: number;
  diasSemRegistro: number | null;
};

export const rotuloSituacaoConta: Record<ContaFicha['situacao'], string> = {
  prospect: 'Prospect',
  onboarding: 'Onboarding',
  ativa: 'Ativa',
  pausada: 'Pausada',
  encerrada: 'Encerrada',
};

export type Interacao = {
  id: string;
  tipo: string;
  resumo: string;
  autor: string | null;
  em: string;
};

export type ContratoResumo = {
  id: string;
  plano: string;
  feeMensal: number;
  diaVencimento: number;
  inicio: string;
  fim: string | null;
  /** Ligada: quem emite a fatura do mês é o Asaas. */
  cobrancaAutomatica: boolean;
};

export const PRIORIDADES = ['baixa', 'media', 'alta', 'urgente'] as const;
export type Prioridade = (typeof PRIORIDADES)[number];

export const rotuloPrioridade: Record<Prioridade, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  urgente: 'Urgente',
};

export const RECORRENCIAS = ['nenhuma', 'diaria', 'semanal', 'quinzenal', 'mensal'] as const;
export type Recorrencia = (typeof RECORRENCIAS)[number];

export const rotuloRecorrencia: Record<Recorrencia, string> = {
  nenhuma: 'Não se repete',
  diaria: 'Todo dia',
  semanal: 'Toda semana',
  quinzenal: 'A cada 15 dias',
  mensal: 'Todo mês',
};

export type Tarefa = {
  id: string;
  titulo: string;
  detalhe: string | null;
  conta: string | null;
  contaId: string | null;
  status: 'aberta' | 'fazendo' | 'concluida' | 'cancelada';
  responsavel: string | null;
  responsavelId: string | null;
  prazo: string | null;
  prioridade: Prioridade;
  recorrencia: Recorrencia;
  lembrarDias: number;
  concluidaEm: string | null;
  /** Dias até o prazo. Negativo já passou. Null sem prazo. */
  diasAtePrazo: number | null;
};

export type Notificacao = {
  id: number;
  tipo: 'tarefa_vence' | 'tarefa_atrasada' | 'fatura_vencida' | 'lead_novo' | 'aviso';
  titulo: string;
  corpo: string | null;
  link: string | null;
  lidaEm: string | null;
  criadaEm: string;
};

export type PessoaEquipe = {
  id: string;
  nome: string;
  email: string;
  papel: string;
  ativo: boolean;
  /* As lojas que a pessoa enxerga, e não a contagem. Um número obriga a
     abrir outra tela para descobrir QUAIS são, e essa é sempre a
     pergunta seguinte. */
  contas: { id: string; nome: string }[];
};

/** Uma linha da trilha de auditoria. */
export type RegistroAuditoria = {
  id: number;
  autor: string | null;
  autorPapel: string | null;
  acao: string;
  tabela: string;
  registroId: string | null;
  em: string;
  /* Só os campos que mudaram, já comparados. Despejar `antes` e `depois`
     inteiros na tela seria jogar duas linhas de banco na cara de quem só
     quer saber o que mudou. */
  mudancas: { campo: string; de: unknown; para: unknown }[];
};

export type Contato = {
  id: string;
  contaId: string;
  nome: string;
  cargo: string | null;
  email: string | null;
  telefone: string | null;
  whatsapp: string | null;
  principal: boolean;
};

/**
 * Toda consulta devolve os dados junto com a PROCEDÊNCIA deles.
 *
 * Sem este campo, a tela não tem como saber se está mostrando o
 * faturamento real de um cliente ou um número de exemplo. E tela que não
 * sabe é tela que mente com confiança: alguém toma decisão de verba em
 * cima de dado inventado.
 */
export type Procedencia = 'banco' | 'demonstracao';

export type Resposta<T> = {
  dados: T;
  procedencia: Procedencia;
};

/* ------------------------------------------------------------------ */
/* Ingestão                                                            */
/* ------------------------------------------------------------------ */

export const ESTADOS_INTEGRACAO = [
  'ok',
  'atrasada',
  'com_erro',
  'nunca_rodou',
  'sem_credencial',
  'desligada',
] as const;
export type EstadoIntegracao = (typeof ESTADOS_INTEGRACAO)[number];

export const rotuloEstadoIntegracao: Record<EstadoIntegracao, string> = {
  ok: 'Em dia',
  atrasada: 'Atrasada',
  com_erro: 'Com erro',
  nunca_rodou: 'Nunca rodou',
  sem_credencial: 'Sem credencial',
  desligada: 'Desligada',
};

/** Uma conexão com fonte de dado, sem o segredo: ele nunca sai do banco. */
export type IntegracaoStatus = {
  id: string;
  provedor: string;
  identificador: string | null;
  ativa: boolean;
  janelaDias: number;
  temCredencial: boolean;
  ultimaSync: string | null;
  ultimaSyncOk: string | null;
  ultimoErro: string | null;
  estado: EstadoIntegracao;
};

/** Uma tentativa de sincronização, do log. */
export type Sincronizacao = {
  id: number;
  provedor: string;
  origem: string;
  status: 'rodando' | 'sucesso' | 'erro';
  diaDe: string | null;
  diaAte: string | null;
  linhasLidas: number;
  linhasGravadas: number;
  erro: string | null;
  comecouEm: string;
  terminouEm: string | null;
};

/**
 * Há quanto tempo o dado da loja não chega.
 *
 * `diasSemDado30` é o que separa "vendeu menos" de "não chegou dado".
 * Sem essa distinção, buraco na série parece queda, e a agência liga
 * para o cliente quando devia ligar para o suporte da API.
 */
export type Frescor = {
  ultimoDia: string | null;
  atrasoDias: number | null;
  diasComDado30: number;
  diasSemDado30: number;
};

/** Uma proposta gerada, para a lista do painel. */
export type PropostaResumo = {
  id: string;
  slug: string;
  cliente: string;
  contato: string;
  status: 'rascunho' | 'enviada' | 'em_analise' | 'aceita' | 'recusada' | 'expirada';
  plano: string | null;
  /** Serviços avulsos, quando a proposta não é um pacote. */
  servicos: { id: string; fee: number }[];
  emitidaEm: string;
  validadeDias: number;
  /** Dias que faltam para vencer. Negativo já venceu. */
  diasParaVencer: number;
  autor: string | null;
  /* Os campos que a edição precisa devolver ao formulário. Vêm da
     mesma consulta da lista: buscar de novo por id seria ir ao banco
     atrás do que já está na memória. */
  resumo: string;
  diagnostico: string[];
  proximosPassos: string[];
  /* Sobe a cada edição. Vai no link copiado, para o WhatsApp remontar
     a prévia em vez de servir a antiga do cache dele. */
  versao: number;
  /* E-mail do lead de origem, quando existe. Serve só para o campo de
     envio nascer preenchido: a proposta não guarda e-mail próprio, e
     copiar o do lead para dentro dela criaria o segundo endereço que um
     dia divergiria do primeiro. */
  emailDoLead: string | null;
};

export const rotuloStatusProposta: Record<PropostaResumo['status'], string> = {
  rascunho: 'Rascunho',
  enviada: 'Enviada',
  em_analise: 'Em análise',
  aceita: 'Aceita',
  recusada: 'Recusada',
  expirada: 'Expirada',
};

/* ------------------------------------------------------------------ */
/* Cobrança                                                            */
/* ------------------------------------------------------------------ */

export type FaturaResumo = {
  id: string;
  numero: string;
  conta: string | null;
  contaId: string;
  contratoId: string | null;
  status: 'aberta' | 'enviada' | 'paga' | 'vencida' | 'cancelada';
  valor: number;
  /** O que sobra depois da taxa do Asaas. Null antes da emissão. */
  valorLiquido: number | null;
  /** O que o cliente lê na cobrança. Null nas faturas de contrato. */
  descricao: string | null;
  parcelas: number;
  competencia: string;
  vencimento: string;
  pagaEm: string | null;
  /** Presente quando a cobrança já existe no Asaas. */
  asaasId: string | null;
  linkPagamento: string | null;
  /** Código PIX copia e cola, quando o Asaas devolveu. */
  pixCopiaCola: string | null;
  formaPagamento: string | null;
  /** Dias até vencer. Negativo já venceu. */
  diasAteVencer: number;
};

export const rotuloStatusFatura: Record<FaturaResumo['status'], string> = {
  aberta: 'Aberta',
  enviada: 'Enviada',
  paga: 'Paga',
  vencida: 'Vencida',
  cancelada: 'Cancelada',
};

export type ContratoAtivo = {
  id: string;
  conta: string | null;
  contaId: string;
  plano: string;
  feeMensal: number;
  inicio: string;
  fim: string | null;
  diaVencimento: number;
  /** Ligada: quem emite a fatura do mês é o Asaas. */
  cobrancaAutomatica: boolean;
  /** Começa depois de hoje: existe, mas ainda não fatura. */
  futuro: boolean;
  /** A fatura do mês corrente já existe? */
  faturadoNoMes: boolean;
};

/* ------------------------------------------------------------------ */
/* Prospecção ativa                                                    */
/* ------------------------------------------------------------------ */

/*
  A, B, C, e NÃO `Prioridade`.

  `PRIORIDADES` já existe neste arquivo, valendo baixa/média/alta/urgente
  para tarefa. Duas listas com o mesmo nome e significados diferentes é
  como alguém acaba escrevendo `prioridade: 'alta'` numa marca da lista
  de prospecção sem o compilador reclamar.
*/
export const PRIORIDADES_PROSPECCAO = ['A', 'B', 'C'] as const;
export type PrioridadeProspeccao = (typeof PRIORIDADES_PROSPECCAO)[number];

/** O que cada letra quer dizer, para a tela não pedir decoreba. */
export const explicaPrioridadeProspeccao: Record<PrioridadeProspeccao, string> = {
  A: 'Aborda primeiro',
  B: 'Aborda depois dos A',
  C: 'Só se sobrar tempo',
};

/**
 * Uma linha da lista de prospecção, com o essencial do lead junto.
 *
 * A pesquisa e o funil moram em tabelas diferentes de propósito (ver
 * a migração 0025). Aqui eles voltam juntos porque a tela precisa das
 * duas coisas na mesma linha: o gancho para escrever, e o estágio para
 * saber se já foi abordado.
 */
export type Prospecto = {
  id: string;
  leadId: string;
  /** Código da lista de origem, tipo L007. É por ele que a carga sabe
      que já rodou. */
  codigo: string | null;
  instagram: string | null;
  instagramUrl: string | null;
  /** O @ do PERFIL PESSOAL do dono, preenchido à mão. O nome dele mora
      em `nomeContato`, que vem de `lead.nome`: é a mesma pessoa, e não
      podia ficar guardada em dois lugares. */
  instagramDono: string | null;
  /** Só os 14 dígitos. É por ele que se acha a razão social. */
  cnpj: string | null;
  cidade: string | null;
  uf: string | null;
  regiao: string | null;
  segmento: string | null;
  modeloVenda: string | null;
  fabricacaoPropria: string | null;
  situacaoSite: string | null;
  /** Aproximado, do dia do levantamento. Serve para ordenar. */
  seguidores: number | null;
  prioridade: PrioridadeProspeccao | null;
  oportunidade: string | null;
  gancho: string | null;
  mensagemAbertura: string | null;
  /** A SEGUNDA mensagem: uma pergunta só, para a pessoa responder.
      Não confundir com `perguntas`, que é a qualificação de quando a
      conversa já existe. */
  perguntaSeguinte: string | null;
  perguntas: string | null;
  canal: string | null;
  notas: string | null;

  /* Do lead, e não da pesquisa. */
  empresa: string | null;
  /** `lead.nome`. Nasce com o @ da marca e vira o nome do dono quando
      alguém descobre quem é. */
  nomeContato: string;
  /** WhatsApp do lead, quando já se sabe. É o que liga o botão no
      card: sem ele, o botão não existe, em vez de abrir uma conversa
      com número vazio. */
  telefone: string | null;
  estagio: Estagio;
  proximoPasso: string | null;
  /** Em 'novo' ou em 'pronto': ninguém mandou a primeira mensagem
      ainda, esteja o lead em pesquisa ou já na fila. */
  aguardandoAbordagem: boolean;
};

/* ------------------------------------------------------------------ */
/* Projetos                                                            */
/* ------------------------------------------------------------------ */

export const TIPOS_PROJETO = [
  'site', 'lp', 'ecommerce', 'sistema', 'logo', 'identidade', 'outro',
] as const;
export type TipoProjeto = (typeof TIPOS_PROJETO)[number];

export const rotuloTipoProjeto: Record<TipoProjeto, string> = {
  site: 'Site',
  lp: 'Landing page',
  ecommerce: 'E-commerce',
  sistema: 'Sistema',
  logo: 'Logo',
  identidade: 'Identidade visual',
  outro: 'Outro',
};

export const SITUACOES_PROJETO = [
  'briefing', 'andamento', 'alteracao', 'aguardando_cliente', 'entregue', 'pausado',
] as const;
export type SituacaoProjeto = (typeof SITUACOES_PROJETO)[number];

export const rotuloSituacaoProjeto: Record<SituacaoProjeto, string> = {
  briefing: 'Briefing',
  andamento: 'Em andamento',
  alteracao: 'Em alteração',
  aguardando_cliente: 'Aguardando cliente',
  entregue: 'Entregue',
  pausado: 'Pausado',
};

/**
 * O que cada situação quer dizer, em uma linha.
 *
 * `alteracao` e `aguardando_cliente` param o projeto do mesmo jeito, e
 * a diferença é de quem é a vez. Sem a explicação ao lado, as duas
 * viram sinônimo na cabeça de quem preenche, e aí a lista deixa de
 * responder "o que eu tenho para fazer hoje".
 */
export const explicaSituacaoProjeto: Record<SituacaoProjeto, string> = {
  briefing: 'Combinado, ainda não começou',
  andamento: 'Está sendo feito agora',
  alteracao: 'Voltou com ajuste pedido. A vez é sua',
  aguardando_cliente: 'Parado esperando material, acesso ou resposta',
  entregue: 'Fechado',
  pausado: 'Parado por decisão, e não por espera',
};

/** As situações que significam "ainda tenho isto na mão". */
export const SITUACOES_ABERTAS: SituacaoProjeto[] = [
  'briefing', 'andamento', 'alteracao', 'aguardando_cliente',
];

export type Projeto = {
  id: string;
  nome: string;
  tipo: TipoProjeto;
  situacao: SituacaoProjeto;
  /** O nome da conta quando existe, senão o texto livre. */
  cliente: string | null;
  contaId: string | null;
  responsavel: string | null;
  responsavelId: string | null;
  prazo: string | null;
  link: string | null;
  observacoes: string | null;
  entregueEm: string | null;
  /** Dias na situação atual. Mantido pelo BANCO, por gatilho. */
  diasNaSituacao: number;
  /** Negativo já passou. Null quando não há prazo. */
  diasAteOPrazo: number | null;
  criadoEm: string;
};

/* ------------------------------------------------------------------ */
/* Postagens                                                           */
/* ------------------------------------------------------------------ */

export const PERFIS_SOCIAIS = ['reysonmkt', 'psycomunic'] as const;
export type PerfilSocial = (typeof PERFIS_SOCIAIS)[number];

/** O @ como ele aparece no Instagram, que é como a pessoa reconhece. */
export const rotuloPerfilSocial: Record<PerfilSocial, string> = {
  reysonmkt: '@reysonmkt',
  psycomunic: '@psycomunic',
};

/** Quem fala em cada um. É o que decide o tom da legenda. */
export const quemFalaNoPerfil: Record<PerfilSocial, string> = {
  reysonmkt: 'Angelo, em primeira pessoa',
  psycomunic: 'A Psy Comunic, como empresa',
};

export const FORMATOS_POST = ['feed', 'carrossel', 'reels', 'story'] as const;
export type FormatoPost = (typeof FORMATOS_POST)[number];

export const rotuloFormatoPost: Record<FormatoPost, string> = {
  feed: 'Feed',
  carrossel: 'Carrossel',
  reels: 'Reels',
  story: 'Story',
};

export const SITUACOES_POST = [
  'ideia', 'roteiro', 'gravar', 'editar', 'pronto', 'agendado', 'publicado',
] as const;
export type SituacaoPost = (typeof SITUACOES_POST)[number];

export const rotuloSituacaoPost: Record<SituacaoPost, string> = {
  ideia: 'Ideia',
  roteiro: 'Roteiro',
  gravar: 'Gravar',
  editar: 'Editar',
  pronto: 'Pronto',
  agendado: 'Agendado',
  publicado: 'Publicado',
};

/**
 * O que falta em cada situação.
 *
 * A lista existe para responder "o que eu faço hoje", e a resposta é o
 * próximo passo, não o nome do estado. Sem isto, "Editar" e "Pronto"
 * viram rótulos que só quem criou entende.
 */
export const faltaNaSituacao: Record<SituacaoPost, string> = {
  ideia: 'Falta decidir o que é',
  roteiro: 'Falta escrever o roteiro',
  gravar: 'Falta gravar ou fotografar',
  editar: 'Falta editar o material',
  pronto: 'Pronto, falta marcar a data',
  agendado: 'Agendado, é só esperar',
  publicado: 'No ar',
};

/** As situações que ainda dão trabalho. `agendado` já saiu da mão. */
export const SITUACOES_POST_ABERTAS: SituacaoPost[] = [
  'ideia', 'roteiro', 'gravar', 'editar', 'pronto',
];

export type ArquivoDaPostagem = {
  id: string;
  nome: string;
  caminho: string;
  tipo: string | null;
  tamanho: number | null;
  /** Assinado na hora da consulta, vale uma hora. Null se falhou. */
  url: string | null;
  /** Para a tela decidir entre miniatura e ícone de arquivo. */
  imagem: boolean;
  video: boolean;
};

export type Postagem = {
  id: string;
  perfil: PerfilSocial;
  formato: FormatoPost;
  tema: string;
  legenda: string | null;
  data: string | null;
  hora: string | null;
  situacao: SituacaoPost;
  responsavel: string | null;
  responsavelId: string | null;
  observacoes: string | null;
  link: string | null;
  publicadoEm: string | null;
  arquivos: ArquivoDaPostagem[];
  criadoEm: string;
};

/* ------------------------------------------------------------------ */
/* Criativos de mídia                                                  */
/* ------------------------------------------------------------------ */

export type StatusCriativo = 'ativo' | 'em_analise' | 'erro' | 'pausado';

export type NivelSaldoMidia = 'zerado' | 'critico' | 'atencao' | 'saudavel' | 'pos_pago';

export type SaldoContaMidia = {
  contaId: string;
  contaNome: string;
  adAccountId: string;
  adAccountNome: string;
  ativaNaMeta: boolean;
  modalidade: 'pre_pago' | 'pos_pago';
  saldoDisponivel: number | null; // preenchido em contas pré-pagas (PIX/Boleto) ou com teto
  faturaAberta: number | null;    // preenchido em contas pós-pagas (cartão)
  textoFontePagamento: string | null;
  gastoMedioDiario: number;
  diasRestantes: number | null;
  nivel: NivelSaldoMidia;
  resumo: string;
  verificadoEm: string;
};

export type CriativoResumo = {
  id: string;
  nome: string;
  campanhaId: string;
  campanhaNome: string;
  conjuntoNome: string | null;
  objetivo:
    | 'mensagens'
    | 'leads'
    | 'vendas'
    | 'trafego'
    | 'alcance'
    | 'engajamento'
    | 'video'
    | 'outro';
  status: StatusCriativo;
  statusDetalhe: string;
  formato: 'video' | 'imagem' | 'post';
  miniaturaUrl: string | null;
  imagemUrl: string | null;
  titulo: string | null;
  corpo: string | null;
  investimento: number;
  impressoes: number;
  alcance: number;
  cliquesLink: number;
  ctr: number | null;
  visitasPagina: number;
  conversas: number;
  leadsCaptados: number;
  comprasAtribuidas: number;
  receitaAtribuida: number;
  engajamentos: number;
  visualizacoesVideo: number;
};

/* ------------------------------------------------------------------ */
/* Relatórios                                                          */
/* ------------------------------------------------------------------ */

export const BLOCOS_RELATORIO = [
  'kpis',
  'funil',
  'serie',
  'campanhas',
  'criativos',
  'canais',
  'marcos',
  'comercial',
] as const;
export type BlocoRelatorio = (typeof BLOCOS_RELATORIO)[number];

export const rotuloBlocoRelatorio: Record<BlocoRelatorio, string> = {
  kpis: 'Indicadores principais (KPIs)',
  funil: 'Funil de conversão',
  serie: 'Gráfico diário de evolução',
  campanhas: 'Desempenho por campanha',
  criativos: 'Miniaturas dos criativos em veiculação',
  canais: 'Comparativo por canal',
  marcos: 'Diário de bordo no período',
  comercial: 'Fechamento comercial informado pelo cliente',
};

export type StatusRelatorio = 'rascunho' | 'publicado' | 'arquivado';

export const rotuloStatusRelatorio: Record<StatusRelatorio, string> = {
  rascunho: 'Rascunho',
  publicado: 'Publicado',
  arquivado: 'Arquivado',
};

export type ResultadoComercialRelatorio = {
  vendasFechadas: number | null;
  receitaFechada: number | null;
  rotuloVenda?: string | null;
  observacao?: string | null;
};

export type SnapshotRelatorio = {
  geradoEm: string;
  kpisVisiveis?: string[] | null;
  cartoes: {
    chave: string;
    rotulo: string;
    valor: string;
    apoio?: string;
    variacao: number | null;
    invertido?: boolean;
  }[];
  funil: {
    titulo: string;
    apoio: string;
    etapas: { rotulo: string; valor: string; apoio: string }[];
    alerta?: { destaque: string; corpo: string } | null;
  };
  serie: DiaKpi[];
  campanhas: CampanhaResumo[];
  criativos?: CriativoResumo[];
  canais: CanalKpi[];
  marcos: Marco[];
  investimentoTotal: number;
};

export type RelatorioResumo = {
  id: string;
  contaId: string;
  cliente: string;
  segmento: string | null;
  slug: string;
  titulo: string;
  contato: string | null;
  periodoDe: string;
  periodoAte: string;
  perfilMetrica: Exclude<ContaResumo['perfilMetrica'], 'automatico'>;
  status: StatusRelatorio;
  versao: number;
  resumoExecutivo: string;
  acoesExecutadas: string[];
  proximosPassos: string[];
  blocosVisiveis: BlocoRelatorio[];
  resultadoComercial: ResultadoComercialRelatorio | null;
  snapshot: SnapshotRelatorio;
  publicadoEm: string | null;
  enviadoEm: string | null;
  criadoEm: string;
  autor: string | null;
  emailContato: string | null;
  whatsappContato: string | null;
};

export type RelatorioPublico = {
  slug: string;
  cliente: string;
  segmento: string | null;
  titulo: string;
  contato: string | null;
  periodoDe: string;
  periodoAte: string;
  perfilMetrica: Exclude<ContaResumo['perfilMetrica'], 'automatico'>;
  versao: number;
  resumoExecutivo: string;
  acoesExecutadas: string[];
  proximosPassos: string[];
  blocosVisiveis: BlocoRelatorio[];
  resultadoComercial: ResultadoComercialRelatorio | null;
  snapshot: SnapshotRelatorio;
  publicadoEm: string | null;
  criadoEm: string;
};
