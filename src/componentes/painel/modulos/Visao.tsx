import Link from 'next/link';
import {
  listarContas,
  financeiroDoMes,
  listarContratos,
  listarTarefas,
  listarPropostas,
  listarConfigsRecargaMidia,
  contatosPrincipaisDasContas,
} from '@/lib/dados/consultas';
import { resumoDaOperacao, atividadeRecente } from '@/lib/dados/operacao';
import { consultarSaldosMidia } from '@/lib/ingestao/saldos';
import { mapaSaldoMaisUrgentePorConta } from '@/lib/dominio/subcontas-midia';
import { diagnosticarRecargaCliente, type UrgenciaRecarga } from '@/lib/dominio/recarga-midia';
import { SeloSituacao, AvisoProcedencia, Progresso } from '../base';
import { Anel, Numero, Bloco, Pendencia, Atalho, LinhaDoTempo } from '../Painel';
import { BotaoMensalidadeRapida } from '../FormContrato';
import { BotaoConfigurarRecarga } from '../FormFichaCliente';
import { CORES_SITUACAO } from '../paleta';
import { dinheiro, dinheiroExato, dinheiroCurto, numero, vezes, diasAte } from '@/lib/formato';
import { hojeBR } from '@/lib/datas';
import type { ContaResumo } from '@/lib/dados/tipos';
import type { Papel } from '@/lib/papeis';

const saudacao = () => {
  const h = Number(
    new Date().toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      hour12: false,
    }),
  );
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
};

function resumoResultadoCliente(c: ContaResumo): { principal: string; sub: string } {
  if (c.receita > 0) {
    return {
      principal: dinheiroCurto(c.receita),
      sub: c.mer !== null ? `MER ${vezes(c.mer)}` : `Mídia ${dinheiroCurto(c.investimento)}`,
    };
  }
  if (c.conversas > 0) {
    const custo = c.investimento > 0 ? c.investimento / c.conversas : null;
    return {
      principal: `${numero(c.conversas)} conversas`,
      sub: custo !== null ? `${dinheiroExato(custo)} / conv.` : `Mídia ${dinheiroCurto(c.investimento)}`,
    };
  }
  if (c.leadsCaptados > 0) {
    const cpl = c.investimento > 0 ? c.investimento / c.leadsCaptados : null;
    return {
      principal: `${numero(c.leadsCaptados)} leads`,
      sub: cpl !== null ? `CPL ${dinheiroExato(cpl)}` : `Mídia ${dinheiroCurto(c.investimento)}`,
    };
  }
  if (c.investimento > 0) {
    return {
      principal: dinheiroCurto(c.investimento),
      sub: c.cliquesLink > 0 ? `${numero(c.cliquesLink)} cliques` : 'Verba aplicada no mês',
    };
  }
  return {
    principal: 'Sem mídia no mês',
    sub: c.ultimoDia ? `Último dado ${c.ultimoDia}` : 'Operação ativa',
  };
}

export async function Visao({ papel, nome }: { papel: Papel; nome?: string | null }) {
  const podeVerFinanceiro = papel === 'administrador' || papel === 'financeiro';

  const [
    { dados: contas, procedencia },
    { dados: fin },
    { dados: contratos },
    { dados: tarefas },
    { dados: propostas },
    resumo,
    eventos,
    saldosMidia,
    configsRecarga,
    contatosPrincipais,
  ] = await Promise.all([
    listarContas(),
    financeiroDoMes(),
    podeVerFinanceiro ? listarContratos() : Promise.resolve({ dados: [], procedencia: 'banco' as const }),
    listarTarefas(),
    listarPropostas(),
    resumoDaOperacao(),
    atividadeRecente(10),
    papel !== 'financeiro' ? consultarSaldosMidia({ notificarNoPainel: true }) : Promise.resolve([]),
    listarConfigsRecargaMidia(),
    contatosPrincipaisDasContas(),
  ]);

  const hojeIso = hojeBR();
  const podeEditarOperacao =
    ['administrador', 'gestor', 'operador', 'comercial'].includes(papel) && procedencia === 'banco';
  const { principalPorConta: saldoPorConta, todosPorConta: saldosPorCliente } =
    mapaSaldoMaisUrgentePorConta(saldosMidia);

  const PESO_URGENCIA_RECARGA: Record<UrgenciaRecarga, number> = {
    pedir_hoje: 0,
    amanha: 1,
    proximos_dias: 2,
    sem_dados: 3,
    em_dia: 4,
    automatico: 5,
  };

  const painelRecargas = contas
    .filter((c) => saldoPorConta.has(c.id) || configsRecarga[c.id] || c.tipo === 'trafego')
    .map((c) => {
      const saldo = saldoPorConta.get(c.id) ?? null;
      const cfg = configsRecarga[c.id] ?? null;
      const contato = contatosPrincipais[c.id] ?? null;
      const diag = diagnosticarRecargaCliente({
        hoje: hojeIso,
        contaNome: c.nome,
        saldo,
        config: cfg,
        contatoFallback: contato,
      });
      return { conta: c, saldo, cfg, contato, diag };
    })
    .sort((a, b) => PESO_URGENCIA_RECARGA[a.diag.urgencia] - PESO_URGENCIA_RECARGA[b.diag.urgencia]);

  const recargasHoje = painelRecargas.filter((r) => r.diag.urgencia === 'pedir_hoje');

  const saldosUrgentes = saldosMidia.filter(
    (s) => s.nivel === 'zerado' || s.nivel === 'critico',
  );

  const emRisco = contas.filter((c) => c.situacao === 'critico' || c.situacao === 'sem_dado');
  const atencao = contas.filter((c) => c.situacao === 'atencao');

  const receita = contas.reduce((s, c) => s + c.receita, 0);
  const investimento = contas.reduce((s, c) => s + c.investimento, 0);
  const conversasCarteira = contas.reduce((s, c) => s + c.conversas + c.leadsCaptados, 0);
  const merCarteira = investimento > 0 && receita > 0 ? Number((receita / investimento).toFixed(2)) : null;

  /* Cálculos financeiros reais da agência no mês (inclui contratos abertos mesmo se a data inicial caiu mais adiante no mês) */
  const contratoPorConta = new Map<string, (typeof contratos)[number]>();
  for (const ct of contratos) {
    if (ct.fim && ct.fim < hojeIso) continue;
    const jaTem = contratoPorConta.get(ct.contaId);
    if (!jaTem || (!ct.futuro && jaTem.futuro)) {
      contratoPorConta.set(ct.contaId, ct);
    }
  }
  const contratosVigentes = [...contratoPorConta.values()];
  const mrrAtivo = Math.max(
    fin.receitaRecorrente,
    contratosVigentes.reduce((s, c) => s + c.feeMensal, 0),
  );
  const clientesSemMensalidade = contas.filter((c) => !contratoPorConta.has(c.id));

  const naoFaturadoAinda = contratosVigentes
    .filter((c) => !c.faturadoNoMes)
    .reduce((s, c) => s + c.feeMensal, 0);

  const ganhoPrevistoMes = fin.faturadoMes + naoFaturadoAinda;
  const faltaEntrarMes = fin.aReceberMes + naoFaturadoAinda;
  const despesaTotalMes = fin.despesaMes + fin.despesaPrevistaMes;
  const lucroRealizadoMes = fin.recebidoLiquidoMes - fin.despesaMes;
  const lucroPrevistoMes = ganhoPrevistoMes - despesaTotalMes;
  const ticketMedio =
    contratosVigentes.length > 0 ? mrrAtivo / contratosVigentes.length : 0;
  const progressoCaixaMes =
    ganhoPrevistoMes > 0 ? Math.min(100, (fin.recebidoMes / ganhoPrevistoMes) * 100) : 0;

  /* Agrupamento da receita mensal por tipo de serviço */
  const porServico = new Map<string, number>();
  for (const ct of contratosVigentes) {
    const chave = ct.plano.trim() || 'Serviço mensal';
    porServico.set(chave, (porServico.get(chave) ?? 0) + ct.feeMensal);
  }
  const rankingServicos = [...porServico.entries()].sort((a, b) => b[1] - a[1]);

  const atrasadas = tarefas.filter(
    (t) => t.status !== 'concluida' && t.status !== 'cancelada' && (diasAte(t.prazo) ?? 1) < 0,
  );

  const vencendo = propostas.filter(
    (p) => p.status === 'enviada' && p.diasParaVencer >= 0 && p.diasParaVencer <= 3,
  );

  const totalAlertasHoje =
    recargasHoje.length +
    emRisco.length +
    atencao.length +
    atrasadas.length +
    vencendo.length +
    resumo.integracoesComErro;

  const configuracaoPronta = resumo.prontos === resumo.total && resumo.total > 0;
  const primeiroNome = nome ? nome.split(' ')[0] : null;
  const podeEditarFinanceiro = podeVerFinanceiro && procedencia === 'banco';

  const destaqueExecutivo =
    podeVerFinanceiro && contas.length > 0 && contratosVigentes.length === 0
      ? {
          selo: 'Ative seus ganhos mensais',
          titulo: `Você tem ${contas.length} clientes cadastrados ainda sem valor mensal definido`,
          detalhe:
            'Clique em "+ Definir mensalidade" nos clientes ao lado (tráfego pago, site mensal, manutenção, social media) para enxergar na hora quanto ganha por mês.',
          href: '/painel/financeiro?aba=contratos',
          cta: 'Configurar mensalidades e serviços',
        }
      : saldosUrgentes.length > 0
        ? {
            selo: 'Prioridade imediata · Mídia',
            titulo: `${saldosUrgentes.length} ${saldosUrgentes.length === 1 ? 'conta precisa' : 'contas precisam'} de recarga hoje`,
            detalhe: `${saldosUrgentes.map((s) => s.contaNome).join(', ')} com saldo abaixo da faixa segura para não travar entrega.`,
            href: `/painel/metricas?conta=${saldosUrgentes[0].contaId}`,
            cta: 'Conferir saldo e avisar cliente',
          }
        : emRisco.length > 0
          ? {
              selo: 'Radar da Carteira',
              titulo: `${emRisco.length} ${emRisco.length === 1 ? 'operação pede' : 'operações pedem'} revisão técnica`,
              detalhe: `Abra a Ficha 360° de ${emRisco[0].nome} para checar sincronização, metas do mês e plano de ação.`,
              href: `/painel/contas?ficha=${emRisco[0].id}`,
              cta: `Abrir Ficha 360° · ${emRisco[0].nome}`,
            }
          : atrasadas.length > 0
            ? {
                selo: 'Ritmo de Entrega',
                titulo: `${atrasadas.length} ${atrasadas.length === 1 ? 'entrega venceu' : 'entregas venceram'} o prazo combinado`,
                detalhe: atrasadas
                  .slice(0, 2)
                  .map((t) => t.titulo)
                  .join(' · '),
                href: '/painel/tarefas',
                cta: 'Organizar quadro de entregas',
              }
            : {
                selo: 'Operação Saudável',
                titulo: `${resumo.lojasAtivas} ${resumo.lojasAtivas === 1 ? 'cliente ativo' : 'clientes ativos'} sob acompanhamento contínuo`,
                detalhe:
                  fin.receitaRecorrente > 0
                    ? `Ganhos recorrentes em ${dinheiro(fin.receitaRecorrente)}/mês (${dinheiroCurto(fin.receitaRecorrente * 12)}/ano projetados).`
                    : 'Saldos, integrações e prazos da agência estão em dia neste momento.',
                href: '/painel/financeiro',
                cta: 'Abrir painel financeiro',
              };

  const contasOrdenadas = [...contas].sort((a, b) => {
    const feeA = contratoPorConta.get(a.id)?.feeMensal ?? 0;
    const feeB = contratoPorConta.get(b.id)?.feeMensal ?? 0;
    if (feeB !== feeA) return feeB - feeA;
    const peso = (s: ContaResumo['situacao']) =>
      s === 'critico' ? 3 : s === 'atencao' ? 2 : s === 'sem_dado' ? 1 : 0;
    if (peso(b.situacao) !== peso(a.situacao)) return peso(b.situacao) - peso(a.situacao);
    return b.investimento + b.receita - (a.investimento + a.receita);
  });

  return (
    <div className="space-y-8">
      <AvisoProcedencia procedencia={procedencia} />

      {/* ---------------------------------------------------------- */}
      {/* Cabeçalho Editorial Dual-Weight                             */}
      {/* ---------------------------------------------------------- */}
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="font-display text-[clamp(1.75rem,3.4vw,2.45rem)] leading-[1.08] tracking-[-0.035em]">
            <span className="block font-medium text-cinza">Panorama da Agência</span>
            <span className="block font-extrabold text-branco">
              {saudacao()}
              {primeiroNome ? `, ${primeiroNome}` : ''}
            </span>
          </h1>
          <p className="mt-2 text-sm text-cinza">
            {resumo.lojas === 0
              ? 'Configure sua primeira conta cliente abaixo para ativar os indicadores em tempo real.'
              : `Acompanhando ${resumo.lojasAtivas} ${resumo.lojasAtivas === 1 ? 'cliente ativo' : 'clientes ativos'}, ${resumo.tarefasAbertas} ${resumo.tarefasAbertas === 1 ? 'entrega aberta' : 'entregas abertas'} e ${resumo.leadsAbertos} ${resumo.leadsAbertos === 1 ? 'oportunidade comercial' : 'oportunidades comerciais'}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {podeVerFinanceiro ? (
            <Link
              href="/painel/financeiro"
              className="inline-flex items-center gap-2 rounded-full border border-fio bg-[var(--p-card,#FFFFFF)] px-4 py-2.5 text-xs font-semibold text-neve shadow-xs transition-colors hover:border-fio-forte hover:text-branco"
            >
              <span aria-hidden>$</span>
              Meus ganhos & Financeiro
            </Link>
          ) : null}
          <Link
            href="/painel/configuracoes"
            className="inline-flex items-center gap-2 rounded-full border border-fio bg-[var(--p-card,#FFFFFF)] px-4 py-2.5 text-xs font-semibold text-neve shadow-xs transition-colors hover:border-fio-forte hover:text-branco"
          >
            <span aria-hidden>↻</span>
            Sincronizar mídia
          </Link>
          <Link
            href="/painel/contas"
            className="botao-3d-azul inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold"
          >
            <span aria-hidden>+</span>
            Carteira & Fichas 360°
          </Link>
        </div>
      </header>

      {/* ---------------------------------------------------------- */}
      {/* Faixa 1 — Quanto você está ganhando por mês (se autorizado) */}
      {/* ---------------------------------------------------------- */}
      {podeVerFinanceiro ? (
        <section aria-label="Ganhos mensais da agência" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Numero
              rotulo="Ganho recorrente / mês"
              valor={dinheiro(mrrAtivo)}
              apoio={
                contratosVigentes.length > 0
                  ? `${contratosVigentes.length} ${contratosVigentes.length === 1 ? 'mensalidade ativa' : 'mensalidades ativas'} · Ticket médio ${dinheiroCurto(ticketMedio)}`
                  : clientesSemMensalidade.length > 0
                    ? `${clientesSemMensalidade.length} clientes ainda sem mensalidade definida`
                    : 'Cadastre os contratos mensais dos clientes'
              }
              cor="var(--p-azul-vivo, #1D4ED8)"
              href="/painel/financeiro?aba=contratos"
            />
            <Numero
              rotulo="Já recebido neste mês"
              valor={dinheiro(fin.recebidoLiquidoMes)}
              apoio={
                ganhoPrevistoMes > 0
                  ? `${progressoCaixaMes.toFixed(0)}% do total previsto de ${dinheiro(ganhoPrevistoMes)}`
                  : 'Pagamentos confirmados no mês'
              }
              cor={CORES_SITUACAO.saudavel}
              href="/painel/financeiro?aba=cobrancas"
            />
            <Numero
              rotulo="Falta entrar no mês"
              valor={dinheiro(faltaEntrarMes)}
              apoio={
                fin.inadimplencia > 0
                  ? `Atenção: ${dinheiro(fin.inadimplencia)} em atraso`
                  : 'Mensalidades e projetos a receber neste mês'
              }
              alerta={fin.inadimplencia > 0}
              cor="#2563EB"
              href="/painel/financeiro?aba=cobrancas"
            />
            <Numero
              rotulo="Lucro líquido do mês"
              valor={dinheiro(fin.recebidoLiquidoMes > 0 || fin.despesaMes > 0 ? lucroRealizadoMes : lucroPrevistoMes)}
              apoio={
                fin.recebidoLiquidoMes > 0 || fin.despesaMes > 0
                  ? `No caixa hoje · Fechamento previsto: ${dinheiro(lucroPrevistoMes)}`
                  : despesaTotalMes > 0
                    ? `Previsto descontando ${dinheiro(despesaTotalMes)} de despesas`
                    : `Projeção anual (ARR): ${dinheiroCurto(fin.receitaRecorrente * 12)}`
              }
              alerta={lucroRealizadoMes < 0}
              cor="#0F2B75"
              href="/painel/financeiro"
            />
          </div>

          {/* Faixa compacta de Operação de Mídia + Clientes */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="cartao flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-cinza">
                  Clientes ativos
                </p>
                <p className="tabular mt-1 font-display text-2xl font-extrabold text-branco">
                  {resumo.lojasAtivas}
                </p>
              </div>
              {clientesSemMensalidade.length > 0 ? (
                <span className="rounded-full border border-magenta/30 bg-magenta/10 px-3 py-1 text-xs font-semibold text-magenta-texto">
                  {clientesSemMensalidade.length} sem valor mensal
                </span>
              ) : (
                <span className="text-xs font-semibold" style={{ color: CORES_SITUACAO.saudavel }}>
                  ● Todos precificados
                </span>
              )}
            </div>

            <div className="cartao flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-cinza">
                  Verba de mídia sob gestão
                </p>
                <p className="tabular mt-1 font-display text-2xl font-extrabold text-branco">
                  {dinheiroCurto(investimento)}
                </p>
              </div>
              <Link href="/painel/metricas" className="text-xs font-semibold text-magenta-texto hover:underline">
                Métricas →
              </Link>
            </div>

            <div className="cartao flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-cinza">
                  {receita > 0 ? 'Receita dos clientes' : 'Conversas & Leads no mês'}
                </p>
                <p className="tabular mt-1 font-display text-2xl font-extrabold text-branco">
                  {receita > 0
                    ? `${dinheiroCurto(receita)}${merCarteira ? ` (${vezes(merCarteira)})` : ''}`
                    : numero(conversasCarteira)}
                </p>
              </div>
              <Link href="/painel/relatorios" className="text-xs font-semibold text-magenta-texto hover:underline">
                Relatórios →
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section aria-label="Indicadores operacionais">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Numero
              rotulo="Clientes ativos"
              valor={resumo.lojasAtivas}
              apoio="Toda a carteira em acompanhamento"
              cor="var(--p-azul-vivo, #1D4ED8)"
              href="/painel/contas"
            />
            <Numero
              rotulo="Verba sob gestão"
              valor={dinheiroCurto(investimento)}
              apoio="Mídia aplicada pelos clientes no mês"
              cor="#2563EB"
              href="/painel/metricas"
            />
            <Numero
              rotulo={receita > 0 ? 'Receita gerada' : 'Conversas & Leads'}
              valor={receita > 0 ? dinheiroCurto(receita) : numero(conversasCarteira)}
              apoio="Resultados captados nas campanhas ativas"
              cor={CORES_SITUACAO.saudavel}
              href="/painel/metricas"
            />
            <Numero
              rotulo="Entregas abertas"
              valor={resumo.tarefasAbertas}
              apoio={
                atrasadas.length > 0
                  ? `${atrasadas.length} com prazo vencido hoje`
                  : 'Todas dentro do prazo combinado'
              }
              alerta={atrasadas.length > 0}
              cor="#0F2B75"
              href="/painel/tarefas"
            />
          </div>
        </section>
      )}

      {/* ---------------------------------------------------------- */}
      {/* Faixa 2 — Bento Grid Assimétrico                            */}
      {/* ---------------------------------------------------------- */}
      <section className="grid gap-5 xl:grid-cols-3">
        {/* Coluna Principal (2/3): Carteira com Mensalidade + Saldos Meta */}
        <div className="space-y-5 xl:col-span-2">
          <div className="cartao p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-fio pb-4">
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.025em] text-branco">
                  Carteira de clientes e mensalidades
                </h2>
                <p className="mt-0.5 text-xs text-cinza">
                  Veja o serviço prestado, quanto cada cliente paga por mês e o resultado operacional.
                </p>
              </div>
              <Link
                href="/painel/contas"
                className="rounded-full border border-fio px-4 py-1.5 text-xs font-semibold text-neve transition-colors hover:border-fio-forte hover:text-branco"
              >
                Ver todos ({contas.length})
              </Link>
            </div>

            {contasOrdenadas.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-neve">Nenhum cliente cadastrado ainda.</p>
                <Link
                  href="/painel/contas"
                  className="botao-3d-azul mt-4 inline-flex rounded-full px-5 py-2.5 text-xs font-semibold"
                >
                  + Cadastrar primeiro cliente
                </Link>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--fio)]">
                {contasOrdenadas.slice(0, 8).map((c) => {
                  const res = resumoResultadoCliente(c);
                  const ct = contratoPorConta.get(c.id);

                  return (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                    >
                      <Link
                        href={`/painel/contas?ficha=${c.id}`}
                        className="group flex min-w-0 flex-1 items-center gap-3.5"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-fio bg-marinho-alto font-display text-sm font-extrabold text-magenta-texto transition-colors group-hover:border-transparent group-hover:bg-[var(--p-azul-vivo,#1D4ED8)] group-hover:text-[#FFFFFF]">
                          {c.nome.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-branco group-hover:underline">
                            {c.nome}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-cinza">
                            {ct ? ct.plano : c.segmento ?? c.plataforma ?? 'Serviço não definido'}
                          </p>
                        </div>
                      </Link>

                      <div className="flex flex-wrap items-center gap-4">
                        {c.metaAtingida !== null ? (
                          <div className="hidden w-24 md:block">
                            <Progresso percentual={c.metaAtingida} />
                          </div>
                        ) : null}

                        {podeVerFinanceiro ? (
                          <div className="min-w-[8.5rem] text-right">
                            {ct ? (
                              <div>
                                <p className="tabular font-display text-sm font-extrabold text-branco">
                                  {dinheiro(ct.feeMensal)}
                                  <span className="text-[0.7rem] font-normal text-cinza">/mês</span>
                                </p>
                                <p className="mt-0.5 text-[0.68rem] text-cinza">
                                  dia {ct.diaVencimento}
                                </p>
                              </div>
                            ) : podeEditarFinanceiro ? (
                              <BotaoMensalidadeRapida
                                contaId={c.id}
                                nomeCliente={c.nome}
                              />
                            ) : (
                              <span className="text-xs text-cinza">Sem fee</span>
                            )}
                          </div>
                        ) : (
                          <div className="tabular min-w-[7rem] text-right">
                            <p className="font-display text-sm font-extrabold text-branco">
                              {res.principal}
                            </p>
                            <p className="mt-0.5 text-[0.72rem] text-cinza">{res.sub}</p>
                          </div>
                        )}

                        <SeloSituacao situacao={c.situacao} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Central de Recargas & Saldos de Anúncios */}
          {painelRecargas.length > 0 ? (
            <div className="cartao p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fio pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold tracking-[-0.025em] text-branco">
                    Central de recargas de anúncios
                  </h2>
                  <p className="mt-0.5 text-xs text-cinza">
                    Quando pedir, com quem falar, como cada cliente paga e o dia ideal para nunca deixar campanha parar.
                  </p>
                </div>
                {recargasHoje.length > 0 ? (
                  <span
                    className="rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      color: CORES_SITUACAO.critico,
                      background: `${CORES_SITUACAO.critico}16`,
                      border: `1px solid ${CORES_SITUACAO.critico}35`,
                    }}
                  >
                    ● {recargasHoje.length} {recargasHoje.length === 1 ? 'pedir hoje' : 'pedir hoje'}
                  </span>
                ) : null}
              </div>

              <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                {painelRecargas.map(({ conta: c, saldo: s, cfg, contato, diag }) => {
                  const cor =
                    diag.urgencia === 'pedir_hoje'
                      ? CORES_SITUACAO.critico
                      : diag.urgencia === 'amanha' || diag.urgencia === 'proximos_dias'
                        ? CORES_SITUACAO.atencao
                        : diag.urgencia === 'em_dia'
                          ? CORES_SITUACAO.saudavel
                          : diag.urgencia === 'automatico'
                            ? '#2563EB'
                            : CORES_SITUACAO.sem_dado;

                  return (
                    <div
                      key={c.id}
                      className="flex flex-col justify-between gap-3.5 rounded-2xl border border-fio bg-marinho-alto/45 p-4"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <Link
                            href={`/painel/contas?ficha=${c.id}`}
                            className="truncate font-display text-sm font-bold text-branco hover:underline"
                          >
                            {c.nome}
                          </Link>
                          <p className="mt-0.5 truncate text-xs text-cinza">
                            {s ? (
                              <>
                                {(saldosPorCliente.get(c.id)?.length ?? 0) > 1
                                  ? `${s.adAccountNome}: `
                                  : 'Saldo: '}
                                <strong className="tabular font-semibold text-neve">
                                  {s.modalidade === 'pre_pago' || s.saldoDisponivel !== null
                                    ? dinheiroExato(s.saldoDisponivel ?? 0)
                                    : 'Pós-pago'}
                                </strong>
                                {(saldosPorCliente.get(c.id)?.length ?? 0) > 1
                                  ? ` (+${(saldosPorCliente.get(c.id)?.length ?? 1) - 1} contas)`
                                  : ''}
                                {diag.dataZeraRotulo ? ` · zera ${diag.dataZeraRotulo}` : ''}
                              </>
                            ) : (
                              'Controle por rotina combinada'
                            )}
                          </p>
                        </div>

                        <span
                          className="shrink-0 rounded-full px-2.5 py-0.5 text-[0.68rem] font-semibold"
                          style={{
                            color: cor,
                            background: `${cor}16`,
                            border: `1px solid ${cor}35`,
                          }}
                        >
                          ● {diag.diaIdealRotulo}
                        </span>
                      </div>

                      <dl className="space-y-1.5 rounded-xl border border-fio bg-[var(--p-card,#FFFFFF)] p-3 text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <dt className="text-cinza">Quem paga:</dt>
                          <dd className="truncate font-semibold text-branco">
                            {diag.responsavelNome
                              ? `${diag.responsavelNome}${diag.responsavelCargo ? ` (${diag.responsavelCargo})` : ''}`
                              : 'Não informado'}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-2">
                          <dt className="text-cinza">Como paga:</dt>
                          <dd className="truncate font-medium text-neve">
                            {diag.metodoCurto}
                            {diag.valorPadrao ? ` · ${dinheiro(diag.valorPadrao)}` : ''}
                          </dd>
                        </div>
                        <p className="pt-1 text-[0.68rem] leading-snug text-cinza">
                          {diag.diaIdealExplicacao}
                        </p>
                      </dl>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {diag.linkWhatsapp ? (
                          <a
                            href={diag.linkWhatsapp}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/35 bg-[#059669]/10 px-3 py-1 text-xs font-semibold text-[#059669] transition-colors hover:bg-[#059669] hover:text-[#FFFFFF]"
                          >
                            Pedir recarga no WhatsApp →
                          </a>
                        ) : (
                          <span className="text-[0.68rem] text-cinza">Sem WhatsApp cadastrado</span>
                        )}

                        {podeEditarOperacao ? (
                          <BotaoConfigurarRecarga
                            contaId={c.id}
                            nomeCliente={c.nome}
                            atual={cfg}
                            contatoSugerido={contato}
                            rotuloBotao={cfg ? 'Editar' : '+ Configurar'}
                          />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Coluna Direita (1/3): Cartão Destaque Azul + Receita por Serviço + Atalhos */}
        <div className="space-y-5">
          <div className="cartao-destaque-azul relative overflow-hidden p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFFFFF]/20 bg-[#FFFFFF]/12 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.02em] text-[#FFFFFF]">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#93C5FD]" />
                {destaqueExecutivo.selo}
              </span>
              <span
                aria-hidden
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFFFFF]/14 text-sm font-bold text-[#FFFFFF]"
              >
                ✦
              </span>
            </div>

            <h2 className="mt-5 font-display text-[1.3rem] font-extrabold leading-[1.22] tracking-[-0.025em] text-[#FFFFFF]">
              {destaqueExecutivo.titulo}
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-[#DBEAFE]">
              {destaqueExecutivo.detalhe}
            </p>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#FFFFFF]/15 pt-4">
              <Link
                href={destaqueExecutivo.href}
                className="inline-flex items-center gap-2 rounded-full bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#0B1730] shadow-sm transition-transform hover:-translate-y-0.5"
              >
                {destaqueExecutivo.cta}
                <span aria-hidden>→</span>
              </Link>
            </div>
          </div>

          {/* Receita por Tipo de Serviço */}
          {podeVerFinanceiro ? (
            <div className="cartao p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-branco">
                  Ganhos por tipo de serviço
                </h3>
                <Link
                  href="/painel/financeiro"
                  className="text-xs font-semibold text-magenta-texto hover:underline"
                >
                  Ver tudo →
                </Link>
              </div>

              {rankingServicos.length === 0 ? (
                <p className="mt-3 text-xs leading-relaxed text-cinza">
                  Defina as mensalidades dos clientes (tráfego pago, site mensal, social media...) para ver quanto cada frente gera por mês.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {rankingServicos.slice(0, 5).map(([srv, val]) => {
                    const pct = mrrAtivo > 0 ? (val / mrrAtivo) * 100 : 0;
                    return (
                      <li key={srv}>
                        <div className="flex items-baseline justify-between gap-3 text-xs">
                          <span className="truncate font-medium text-neve">{srv}</span>
                          <span className="tabular shrink-0 font-bold text-branco">
                            {dinheiro(val)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-marinho-alto">
                          <div
                            className="h-full rounded-full bg-[var(--p-azul-vivo,#1D4ED8)]"
                            style={{ width: `${Math.max(pct, 4)}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}

          <div className="grid gap-3">
            <Atalho
              simbolo="+"
              titulo="Cadastrar cliente"
              descricao="Já com serviço e valor mensal"
              href="/painel/contas"
            />
            <Atalho
              simbolo="$"
              titulo="Lançar pagamento / despesa"
              descricao="PIX direto, site avulso ou custos"
              href="/painel/financeiro?aba=cobrancas"
            />
            <Atalho
              simbolo="§"
              titulo="Gerar proposta sob medida"
              descricao="Tráfego, site mensal ou projeto"
              href="/painel/propostas"
            />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* Faixa 3 — Fila de Ação Hoje + Linha do Tempo                */}
      {/* ---------------------------------------------------------- */}
      <section className="grid gap-5 lg:grid-cols-2">
        <Bloco
          titulo="Precisa de você hoje"
          apoio="Alertas ordenados por urgência para nenhuma campanha ou entrega parar sem aviso."
        >
          {totalAlertasHoje > 0 ? (
            <ul className="space-y-3">
              {recargasHoje.map(({ conta: cr, saldo: sr, diag: dr }) => (
                <Pendencia
                  key={`recarga-${cr.id}`}
                  severidade={sr?.nivel === 'zerado' ? 'critico' : 'atencao'}
                  titulo={`Pedir recarga hoje: ${cr.nome}${sr && sr.saldoDisponivel !== null ? ` (${dinheiroExato(sr.saldoDisponivel)})` : ''}`}
                  detalhe={
                    (dr.responsavelNome ? `Falar com ${dr.responsavelNome} · ` : '') +
                    `${dr.metodoCurto}${dr.valorPadrao ? ` (${dinheiro(dr.valorPadrao)})` : ''}. ${dr.diaIdealExplicacao}`
                  }
                  href={`/painel/contas?ficha=${cr.id}`}
                  acao="Abrir recarga"
                />
              ))}
              {emRisco.map((c) => (
                <Pendencia
                  key={c.id}
                  severidade="critico"
                  titulo={c.nome}
                  detalhe={
                    c.situacao === 'sem_dado'
                      ? 'A sincronização parou. Conferir a integração antes de analisar números.'
                      : `MER em ${vezes(c.mer)}. Revisar campanhas na Ficha 360°.`
                  }
                  href={`/painel/contas?ficha=${c.id}`}
                  acao="Ver ficha"
                />
              ))}
              {resumo.integracoesComErro > 0 ? (
                <Pendencia
                  severidade="critico"
                  titulo={`${resumo.integracoesComErro} ${resumo.integracoesComErro === 1 ? 'integração com problema' : 'integrações com problema'}`}
                  detalhe="Token vencido ou credencial pendente nas plataformas."
                  href="/painel/configuracoes"
                  acao="Conferir"
                />
              ) : null}
              {atrasadas.length > 0 ? (
                <Pendencia
                  severidade="atencao"
                  titulo={`${atrasadas.length} ${atrasadas.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'}`}
                  detalhe={atrasadas
                    .slice(0, 2)
                    .map((t) => t.titulo)
                    .join(' · ')}
                  href="/painel/tarefas"
                  acao="Ver tarefas"
                />
              ) : null}
              {vencendo.map((p) => (
                <Pendencia
                  key={p.id}
                  severidade="atencao"
                  titulo={`Proposta de ${p.cliente} vence em ${p.diasParaVencer} ${p.diasParaVencer === 1 ? 'dia' : 'dias'}`}
                  detalhe="Bom momento para fazer follow-up comercial."
                  href="/painel/propostas"
                  acao="Abrir"
                />
              ))}
              {atencao.map((c) => (
                <Pendencia
                  key={c.id}
                  severidade="atencao"
                  titulo={c.nome}
                  detalhe={
                    c.metaAtingida !== null && c.metaAtingida < 70
                      ? `${c.metaAtingida.toFixed(0)}% da meta do mês alcançada até agora.`
                      : 'Oscilação recente nos resultados dos últimos 7 dias.'
                  }
                  href={`/painel/contas?ficha=${c.id}`}
                  acao="Ver ficha"
                />
              ))}
            </ul>
          ) : (
            <div className="cartao flex items-center gap-4 p-6">
              <span
                aria-hidden
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-bold"
                style={{
                  color: CORES_SITUACAO.saudavel,
                  background: `${CORES_SITUACAO.saudavel}18`,
                }}
              >
                ✓
              </span>
              <div>
                <p className="font-semibold text-branco">Tudo em dia na operação hoje</p>
                <p className="mt-0.5 text-xs leading-relaxed text-cinza">
                  Nenhum saldo crítico, integração travada ou entrega vencida no momento.
                </p>
              </div>
            </div>
          )}
        </Bloco>

        {eventos.length > 0 ? (
          <Bloco
            titulo="Atividade recente da agência"
            apoio="Sincronizações, propostas, interações e marcos registrados pela equipe."
          >
            <div className="cartao p-5 sm:p-6">
              <LinhaDoTempo eventos={eventos} />
            </div>
          </Bloco>
        ) : null}
      </section>

      {/* ---------------------------------------------------------- */}
      {/* Checklist inicial discreto no rodapé (quando já há contas) */}
      {/* ---------------------------------------------------------- */}
      {!configuracaoPronta && procedencia === 'banco' ? (
        <details className="cartao overflow-hidden" open={contas.length === 0}>
          <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
              <Anel feito={resumo.prontos} total={resumo.total} tamanho={54} />
              <div>
                <p className="font-display text-sm font-bold text-branco">
                  Checklist de configuração da plataforma ({resumo.prontos} de {resumo.total})
                </p>
                <p className="text-xs text-cinza">
                  Clique para expandir ou ocultar os passos opcionais restantes.
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-magenta-texto">Ver passos ▾</span>
          </summary>

          <ol className="divide-y divide-[var(--fio)] border-t border-fio">
            {resumo.passos.map((p, i) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:px-6">
                <span
                  aria-hidden
                  className="flex h-6 w-6 flex-none items-center justify-center rounded-full text-xs font-semibold"
                  style={
                    p.pronto
                      ? { color: CORES_SITUACAO.saudavel, background: `${CORES_SITUACAO.saudavel}18` }
                      : { color: 'var(--cinza)', border: '1px solid var(--fio)' }
                  }
                >
                  {p.pronto ? '✓' : String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 grow">
                  <p className={'text-sm font-semibold ' + (p.pronto ? 'text-cinza line-through' : 'text-branco')}>
                    {p.titulo}
                  </p>
                  {!p.pronto ? (
                    <p className="mt-0.5 max-w-[62ch] text-xs leading-relaxed text-cinza">
                      {p.descricao}
                    </p>
                  ) : null}
                </div>
                {!p.pronto && p.href ? (
                  <Link
                    href={p.href}
                    className="botao-3d-azul flex-none rounded-full px-4 py-1.5 text-xs font-semibold"
                  >
                    Abrir
                  </Link>
                ) : null}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </div>
  );
}
