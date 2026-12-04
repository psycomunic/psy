import Link from 'next/link';
import {
  listarContas,
  financeiroDoMes,
  listarFaturas,
  listarContratos,
  listarDespesas,
  serieFinanceira,
  whatsappDeCobranca,
} from '@/lib/dados/consultas';
import { contasParaCobranca } from '@/lib/dados/cobranca';
import { saldoDaAgencia } from '@/lib/cobranca/faturamento';
import { Kpi, AvisoProcedencia, Secao, Tabela, th, td } from '../base';
import { rotuloStatusFatura, type FaturaResumo } from '@/lib/dados/tipos';
import { dinheiro, dinheiroCurto } from '@/lib/formato';
import { hojeBR } from '@/lib/datas';
import { CORES_SITUACAO } from '../paleta';
import { BarrasMes } from '../Graficos';
import { BotaoFaturar } from '../FormCobranca';
import { FormContrato, AcoesContrato, BotaoMensalidadeRapida } from '../FormContrato';
import {
  AcoesDoMes,
  FormCobrancaAvulsa,
  AcoesFatura,
  LembrarWhatsApp,
  CopiarTexto,
  FormDespesa,
  AcoesDespesa,
} from '../FormFinanceiro';

const ABAS = [
  { k: 'visao', r: 'Visão & Ganhos do Mês' },
  { k: 'contratos', r: 'Mensalidades & Serviços' },
  { k: 'cobrancas', r: 'Recebimentos & Avulsos' },
  { k: 'despesas', r: 'Despesas da Agência' },
] as const;

export type AbaFinanceiro = (typeof ABAS)[number]['k'];

export function abaFinanceiro(v: string | undefined): AbaFinanceiro {
  return ABAS.some((a) => a.k === v) ? (v as AbaFinanceiro) : 'visao';
}

const COR_FATURA: Record<string, string> = {
  aberta: CORES_SITUACAO.sem_dado,
  enviada: CORES_SITUACAO.atencao,
  paga: CORES_SITUACAO.saudavel,
  vencida: CORES_SITUACAO.critico,
  cancelada: CORES_SITUACAO.sem_dado,
};

const FORMA_FATURA: Record<string, string> = {
  aberta: '○',
  enviada: '▲',
  paga: '●',
  vencida: '■',
  cancelada: '—',
};

const dataBR = (iso: string) => iso.split('-').reverse().join('/');

function estadoNaTela(f: FaturaResumo) {
  const vencida = f.status !== 'paga' && f.status !== 'cancelada' && f.diasAteVencer < 0;
  return vencida ? 'vencida' : f.status;
}

export async function Financeiro({ aba = 'visao' }: { aba?: AbaFinanceiro }) {
  const [
    { dados: fin, procedencia },
    { dados: contas },
    { dados: faturas },
    { dados: contratos },
    { dados: serie },
    { dados: despesas },
    { dados: zaps },
    paraCobranca,
    asaas,
  ] = await Promise.all([
    financeiroDoMes(),
    listarContas(),
    listarFaturas(),
    listarContratos(),
    serieFinanceira(),
    listarDespesas(),
    whatsappDeCobranca(),
    contasParaCobranca(),
    saldoDaAgencia(),
  ]);

  const podeMexer = procedencia === 'banco';
  const hoje = hojeBR();

  return (
    <>
      <AvisoProcedencia procedencia={procedencia} />

      {asaas.ambiente === 'sandbox' ? (
        <p
          role="status"
          className="mt-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed"
          style={{
            borderColor: 'rgba(217,119,6,0.35)',
            background: 'rgba(217,119,6,0.08)',
            color: CORES_SITUACAO.atencao,
          }}
        >
          <span aria-hidden className="mt-0.5">▲</span>
          <span>
            O Asaas está em <strong className="font-semibold">sandbox</strong>. As cobranças emitidas via Asaas são de teste. Recebimentos lançados como <strong>PIX / Direto no painel</strong> já funcionam normalmente.
          </span>
        </p>
      ) : null}

      <nav
        aria-label="Seções do financeiro"
        className="mt-6 flex flex-wrap gap-2 border-b border-fio pb-4"
      >
        {ABAS.map((a) => (
          <Link
            key={a.k}
            href={`/painel/financeiro?aba=${a.k}`}
            aria-current={aba === a.k ? 'page' : undefined}
            className={
              'rounded-full px-4 py-2 text-sm transition-colors ' +
              (aba === a.k
                ? 'bg-magenta font-semibold text-branco'
                : 'border border-fio text-neve hover:bg-white/5')
            }
          >
            {a.r}
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        {aba === 'visao' ? (
          <VisaoFinanceira
            fin={fin}
            serie={serie}
            faturas={faturas}
            contratos={contratos}
            contas={contas}
            zaps={zaps}
            podeMexer={podeMexer}
            saldo={asaas.saldo}
            hoje={hoje}
          />
        ) : null}

        {aba === 'cobrancas' ? (
          <Cobrancas
            faturas={faturas}
            lojas={paraCobranca}
            zaps={zaps}
            hoje={hoje}
            podeMexer={podeMexer}
          />
        ) : null}

        {aba === 'contratos' ? (
          <Contratos contratos={contratos} contas={contas} podeMexer={podeMexer} />
        ) : null}

        {aba === 'despesas' ? (
          <Despesas
            despesas={despesas}
            fin={fin}
            contas={contas}
            hoje={hoje}
            podeMexer={podeMexer}
          />
        ) : null}
      </div>
    </>
  );
}

/* ================================================================== */
/* Visão & Ganhos do Mês                                              */
/* ================================================================== */

function VisaoFinanceira({
  fin,
  serie,
  faturas,
  contratos,
  contas,
  zaps,
  podeMexer,
  saldo,
  hoje,
}: {
  fin: Awaited<ReturnType<typeof financeiroDoMes>>['dados'];
  serie: Awaited<ReturnType<typeof serieFinanceira>>['dados'];
  faturas: FaturaResumo[];
  contratos: Awaited<ReturnType<typeof listarContratos>>['dados'];
  contas: Awaited<ReturnType<typeof listarContas>>['dados'];
  zaps: Record<string, string>;
  podeMexer: boolean;
  saldo: number | null;
  hoje: string;
}) {
  const competenciaAtual = `${hoje.slice(0, 7)}-01`;
  const contratoPorConta = new Map<string, (typeof contratos)[number]>();
  for (const ct of contratos) {
    if (ct.fim && ct.fim < hoje) continue;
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

  const naoFaturadoAinda = contratosVigentes
    .filter((c) => !c.faturadoNoMes)
    .reduce((s, c) => s + c.feeMensal, 0);

  const ganhoPrevistoMes = fin.faturadoMes + naoFaturadoAinda;
  const faltaReceberMes = fin.aReceberMes + naoFaturadoAinda;
  const despesaTotalMes = fin.despesaMes + fin.despesaPrevistaMes;

  const lucroRealizado = fin.recebidoLiquidoMes - fin.despesaMes;
  const lucroProjetado = ganhoPrevistoMes - despesaTotalMes;

  const margemRealizada =
    fin.recebidoLiquidoMes > 0
      ? ((lucroRealizado / fin.recebidoLiquidoMes) * 100).toFixed(1).replace('.', ',')
      : null;
  const margemProjetada =
    ganhoPrevistoMes > 0
      ? ((lucroProjetado / ganhoPrevistoMes) * 100).toFixed(1).replace('.', ',')
      : null;

  const ticketMedio =
    contratosVigentes.length > 0 ? mrrAtivo / contratosVigentes.length : 0;
  const receitaAnualizada = mrrAtivo * 12;

  /* Avulsos / Projetos emitidos neste mês (faturas sem contrato_id) */
  const avulsosMes = faturas
    .filter(
      (f) =>
        !f.contratoId &&
        f.status !== 'cancelada' &&
        f.vencimento.slice(0, 7) === competenciaAtual.slice(0, 7),
    )
    .reduce((s, f) => s + f.valor, 0);

  /* Status de pagamento de cada cliente no mês atual */
  const faturasDoMesPorConta = new Map<string, FaturaResumo[]>();
  for (const f of faturas) {
    if (f.status === 'cancelada') continue;
    if (f.vencimento.slice(0, 7) !== competenciaAtual.slice(0, 7)) continue;
    const lista = faturasDoMesPorConta.get(f.contaId) ?? [];
    lista.push(f);
    faturasDoMesPorConta.set(f.contaId, lista);
  }

  /* Receita recorrente agrupada por tipo de serviço */
  const porServico = new Map<string, { valor: number; clientes: number }>();
  for (const ct of contratosVigentes) {
    const srv = ct.plano.trim() || 'Serviço recorrente';
    const atual = porServico.get(srv) ?? { valor: 0, clientes: 0 };
    atual.valor += ct.feeMensal;
    atual.clientes += 1;
    porServico.set(srv, atual);
  }
  const rankingServicos = [...porServico.entries()].sort((a, b) => b[1].valor - a[1].valor);

  const atrasadas = faturas
    .filter((f) => estadoNaTela(f) === 'vencida')
    .sort((a, b) => a.diasAteVencer - b.diasAteVencer);

  return (
    <div className="space-y-10">
      {podeMexer ? (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <AcoesDoMes />
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/painel/financeiro?aba=contratos"
              className="rounded-full border border-fio bg-[var(--p-card,#FFFFFF)] px-4 py-2 text-xs font-semibold text-neve transition-colors hover:border-fio-forte hover:text-branco"
            >
              + Nova mensalidade recorrente
            </Link>
            <Link
              href="/painel/financeiro?aba=cobrancas"
              className="rounded-full border border-fio bg-[var(--p-card,#FFFFFF)] px-4 py-2 text-xs font-semibold text-neve transition-colors hover:border-fio-forte hover:text-branco"
            >
              + Lançar serviço avulso / PIX
            </Link>
          </div>
        </div>
      ) : null}

      <Secao
        titulo="Quanto você está ganhando neste mês"
        apoio="Separação clara entre mensalidades fixas (MRR), projetos/avulsos do mês, dinheiro que já caiu na conta e quanto ainda vai entrar."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi
            rotulo="Ganhos recorrentes (MRR)"
            valor={dinheiro(mrrAtivo)}
            apoio={`${contratosVigentes.length} ${contratosVigentes.length === 1 ? 'cliente recorrente' : 'clientes recorrentes'} · ${dinheiroCurto(receitaAnualizada)}/ano`}
          />
          <Kpi
            rotulo="Total previsto no mês"
            valor={dinheiro(ganhoPrevistoMes)}
            apoio={
              avulsosMes > 0
                ? `Mensalidades + ${dinheiro(avulsosMes)} em serviços/sites avulsos`
                : 'Soma das mensalidades e cobranças deste mês'
            }
          />
          <Kpi
            rotulo="Já recebido (no caixa)"
            valor={dinheiro(fin.recebidoLiquidoMes)}
            apoio={
              fin.recebidoLiquidoMes < fin.recebidoMes
                ? `Bruto ${dinheiro(fin.recebidoMes)} (descontada taxa Asaas)`
                : 'Pagamentos confirmados neste mês'
            }
          />
          <Kpi
            rotulo="Falta entrar no mês"
            valor={dinheiro(faltaReceberMes)}
            apoio={
              naoFaturadoAinda > 0
                ? `Inclui ${dinheiro(naoFaturadoAinda)} de mensalidades a vencer`
                : 'Cobranças abertas dentro deste mês'
            }
          />
        </div>
      </Secao>

      <Secao
        titulo="Lucro líquido, ticket médio e saúde do caixa"
        apoio="Quanto realmente sobra limpo para você descontando ferramentas, impostos e despesas da agência."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi
            rotulo="Lucro líquido realizado"
            valor={dinheiro(lucroRealizado)}
            apoio={
              margemRealizada
                ? `Margem atual de ${margemRealizada}% sobre o recebido`
                : 'Recebido líquido menos despesas já pagas'
            }
          />
          <Kpi
            rotulo="Lucro previsto no fechamento"
            valor={dinheiro(lucroProjetado)}
            apoio={
              margemProjetada
                ? `Margem prevista de ${margemProjetada}% quando tudo entrar`
                : 'Total previsto do mês menos todas as despesas'
            }
          />
          <Kpi
            rotulo="Ticket médio por cliente"
            valor={dinheiro(ticketMedio)}
            apoio={
              contratosVigentes.length > 0
                ? `Média das ${contratosVigentes.length} mensalidades ativas`
                : 'Defina as mensalidades abaixo para calcular'
            }
          />
          <Kpi
            rotulo="Despesas & Inadimplência"
            valor={dinheiro(despesaTotalMes)}
            apoio={
              fin.inadimplencia > 0
                ? `Atenção: ${dinheiro(fin.inadimplencia)} vencido sem pagar`
                : saldo !== null
                  ? `Saldo Asaas: ${dinheiro(saldo)}`
                  : `${dinheiro(fin.despesaMes)} pagas · ${dinheiro(fin.despesaPrevistaMes)} a pagar`
            }
            invertido
          />
        </div>
      </Secao>

      {/* Divisão da Receita por Tipo de Serviço */}
      <Secao
        titulo="Ganhos mensais por tipo de serviço"
        apoio="Quanto cada frente da agência (tráfego pago, site por assinatura, social media, manutenção, e-commerce) representa do seu faturamento recorrente."
      >
        {rankingServicos.length === 0 ? (
          <div className="cartao p-6">
            <p className="text-sm text-cinza">
              Nenhuma mensalidade ativa ainda. Use a tabela abaixo para definir em segundos o serviço e o valor mensal de cada cliente!
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {rankingServicos.map(([servico, info]) => {
              const fatia = mrrAtivo > 0 ? (info.valor / mrrAtivo) * 100 : 0;
              return (
                <div key={servico} className="cartao p-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-branco">{servico}</p>
                      <p className="mt-0.5 text-xs text-cinza">
                        {info.clientes} {info.clientes === 1 ? 'cliente' : 'clientes'} ·{' '}
                        {fatia.toFixed(1).replace('.', ',')}% da receita mensal
                      </p>
                    </div>
                    <p className="tabular shrink-0 font-display text-lg font-extrabold text-branco">
                      {dinheiro(info.valor)}
                      <span className="text-xs font-normal text-cinza">/mês</span>
                    </p>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-marinho-alto">
                    <div
                      className="h-full rounded-full bg-[var(--p-azul-vivo,#1D4ED8)]"
                      style={{ width: `${Math.max(fatia, 3)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Secao>

      {/* Mapa Mensal Cliente a Cliente (Concentração Real pelo Fee da Agência!) */}
      <Secao
        titulo="Quadro mensal cliente a cliente"
        apoio="Quanto cada cliente paga para a Psy Comunic, qual serviço está contratado, peso no seu faturamento e situação do pagamento neste mês."
      >
        {contas.length === 0 ? (
          <p className="text-sm text-cinza">Nenhum cliente cadastrado ainda.</p>
        ) : (
          <Tabela>
            <caption className="sr-only">Mensalidades e status de pagamento por cliente</caption>
            <thead>
              <tr>
                <th scope="col" className={th}>Cliente</th>
                <th scope="col" className={th}>Serviço prestado</th>
                <th scope="col" className={th}>Valor mensal</th>
                <th scope="col" className={th}>Peso no mês</th>
                <th scope="col" className={th}>Pagamento neste mês</th>
                {podeMexer ? <th scope="col" className={th}></th> : null}
              </tr>
            </thead>
            <tbody>
              {[...contas]
                .sort((a, b) => {
                  const fa = contratoPorConta.get(a.id)?.feeMensal ?? 0;
                  const fb = contratoPorConta.get(b.id)?.feeMensal ?? 0;
                  return fb - fa || a.nome.localeCompare(b.nome);
                })
                .map((c) => {
                  const ct = contratoPorConta.get(c.id);
                  const fats = faturasDoMesPorConta.get(c.id) ?? [];
                  const pagouMes = fats.some((f) => f.status === 'paga');
                  const vencidaMes = fats.some((f) => estadoNaTela(f) === 'vencida');
                  const fatia =
                    ct && mrrAtivo > 0
                      ? (ct.feeMensal / mrrAtivo) * 100
                      : 0;

                  return (
                    <tr key={c.id}>
                      <th scope="row" className={`${td} font-normal`}>
                        <Link
                          href={`/painel/contas?ficha=${c.id}&aba=contrato`}
                          className="font-semibold text-branco hover:underline"
                        >
                          {c.nome}
                        </Link>
                      </th>
                      <td className={td}>
                        {ct ? (
                          <span className="text-sm text-neve">{ct.plano}</span>
                        ) : (
                          <span className="text-xs text-cinza">Sem serviço mensal definido</span>
                        )}
                      </td>
                      <td className={`${td} tabular whitespace-nowrap font-semibold text-branco`}>
                        {ct ? `${dinheiro(ct.feeMensal)}/mês` : '—'}
                      </td>
                      <td className={`${td} tabular`}>
                        {ct ? `${fatia.toFixed(1).replace('.', ',')}%` : '—'}
                      </td>
                      <td className={td}>
                        {pagouMes ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                            style={{
                              color: CORES_SITUACAO.saudavel,
                              background: `${CORES_SITUACAO.saudavel}16`,
                            }}
                          >
                            ● Pago neste mês
                          </span>
                        ) : vencidaMes ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                            style={{
                              color: CORES_SITUACAO.critico,
                              background: `${CORES_SITUACAO.critico}16`,
                            }}
                          >
                            ■ Em atraso
                          </span>
                        ) : ct ? (
                          <span className="text-xs text-cinza">
                            Vence dia {ct.diaVencimento}
                          </span>
                        ) : (
                          <span className="text-xs text-cinza">—</span>
                        )}
                      </td>
                      {podeMexer ? (
                        <td className={`${td} whitespace-nowrap text-right`}>
                          <BotaoMensalidadeRapida
                            contaId={c.id}
                            nomeCliente={c.nome}
                            servicoAtual={ct?.plano}
                            feeAtual={ct?.feeMensal}
                            diaAtual={ct?.diaVencimento ?? 10}
                          />
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
            </tbody>
          </Tabela>
        )}
      </Secao>

      {serie.length > 0 ? (
        <Secao
          titulo="Evolução dos últimos 12 meses"
          apoio="Comparativo mensal entre o total faturado e o dinheiro efetivamente recebido no caixa."
        >
          <div className="cartao p-6">
            <BarrasMes serie={serie} />
          </div>
        </Secao>
      ) : null}

      {atrasadas.length > 0 ? (
        <Secao
          titulo={`${atrasadas.length} ${atrasadas.length === 1 ? 'cobrança vencida' : 'cobranças vencidas'}`}
          apoio="Da mais antiga para a mais recente, com atalho direto de cobrança no WhatsApp."
        >
          <ul className="space-y-3">
            {atrasadas.map((f) => (
              <li key={f.id} className="cartao flex flex-wrap items-center gap-x-5 gap-y-3 p-5">
                <span aria-hidden className="text-sm" style={{ color: CORES_SITUACAO.critico }}>
                  ■
                </span>
                <div className="min-w-0 grow">
                  <p className="truncate text-sm font-semibold text-branco">{f.conta ?? '—'}</p>
                  <p className="mt-1 text-xs text-cinza">
                    {f.numero} · venceu há {Math.abs(f.diasAteVencer)}{' '}
                    {Math.abs(f.diasAteVencer) === 1 ? 'dia' : 'dias'}
                  </p>
                </div>
                <span className="tabular shrink-0 text-sm font-semibold">{dinheiro(f.valor)}</span>
                {podeMexer ? (
                  <LembrarWhatsApp
                    telefone={zaps[f.contaId] ?? null}
                    loja={f.conta ?? 'sua empresa'}
                    numero={f.numero}
                    vencimento={f.vencimento}
                    valor={dinheiro(f.valor)}
                    link={f.linkPagamento}
                    atrasada
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </Secao>
      ) : null}

      <Secao titulo="Verba de mídia dos clientes (separada do caixa da agência)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Kpi
            rotulo="Mídia investida pelos clientes no mês"
            valor={dinheiro(fin.verbaSobGestao)}
            apoio="Verba de anúncio pertence aos clientes e nunca é somada aos ganhos ou lucro da Psy Comunic."
          />
        </div>
      </Secao>
    </div>
  );
}

/* ================================================================== */
/* Recebimentos & Avulsos                                             */
/* ================================================================== */

function Cobrancas({
  faturas,
  lojas,
  zaps,
  hoje,
  podeMexer,
}: {
  faturas: FaturaResumo[];
  lojas: { id: string; nome: string; temDocumento: boolean }[];
  zaps: Record<string, string>;
  hoje: string;
  podeMexer: boolean;
}) {
  return (
    <>
      {podeMexer ? (
        <div className="mb-8">
          <FormCobrancaAvulsa lojas={lojas} />
        </div>
      ) : null}

      <Secao
        titulo="Histórico de recebimentos e cobranças"
        apoio="Mensalidades faturadas, projetos de site, landing pages e recebimentos diretos via PIX ou Asaas."
      >
        {faturas.length === 0 ? (
          <p className="max-w-[70ch] text-sm leading-relaxed text-cinza">
            Nenhum lançamento ainda. Use o botão acima para registrar um pagamento avulso/PIX ou cadastre as mensalidades na aba &ldquo;Mensalidades &amp; Serviços&rdquo;.
          </p>
        ) : (
          <ul className="space-y-3">
            {faturas.map((f) => {
              const chave = estadoNaTela(f);
              const emAberto = chave !== 'paga' && chave !== 'cancelada';

              return (
                <li key={f.id} className="cartao space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-branco">{f.conta ?? '—'}</p>
                      <p className="mt-1 font-mono text-[0.75rem] uppercase tracking-[0.12em] text-cinza">
                        {f.numero}
                        {f.contratoId ? ' · mensalidade' : ' · serviço / avulso'}
                        {f.parcelas > 1 ? ` · ${f.parcelas}x` : ''}
                      </p>
                      {f.descricao ? (
                        <p className="mt-1.5 text-sm text-neve">{f.descricao}</p>
                      ) : null}
                    </div>

                    <div className="text-right">
                      <p className="tabular text-lg font-semibold">{dinheiro(f.valor)}</p>
                      <p
                        className="mt-1 text-xs font-semibold"
                        style={{ color: COR_FATURA[chave] }}
                      >
                        <span aria-hidden className="mr-1.5">{FORMA_FATURA[chave]}</span>
                        {rotuloStatusFatura[chave as keyof typeof rotuloStatusFatura]}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-cinza">
                    {f.status === 'paga'
                      ? `Recebida${f.pagaEm ? ` em ${dataBR(f.pagaEm)}` : ''}${f.formaPagamento ? ` · ${f.formaPagamento}` : ''}`
                      : f.diasAteVencer < 0
                        ? `Venceu em ${dataBR(f.vencimento)}, há ${Math.abs(f.diasAteVencer)} ${Math.abs(f.diasAteVencer) === 1 ? 'dia' : 'dias'}`
                        : `Vence em ${dataBR(f.vencimento)}, em ${f.diasAteVencer} ${f.diasAteVencer === 1 ? 'dia' : 'dias'}`}
                    {f.valorLiquido !== null && f.valorLiquido < f.valor
                      ? ` · líquido ${dinheiro(f.valorLiquido)}`
                      : ''}
                  </p>

                  {podeMexer ? (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                      {f.linkPagamento ? (
                        <CopiarTexto texto={f.linkPagamento} rotulo="copiar link" />
                      ) : null}
                      {f.pixCopiaCola ? (
                        <CopiarTexto texto={f.pixCopiaCola} rotulo="copiar PIX" />
                      ) : null}
                      {emAberto ? (
                        <LembrarWhatsApp
                          telefone={zaps[f.contaId] ?? null}
                          loja={f.conta ?? 'sua empresa'}
                          numero={f.numero}
                          vencimento={f.vencimento}
                          valor={dinheiro(f.valor)}
                          link={f.linkPagamento}
                          atrasada={f.diasAteVencer < 0}
                        />
                      ) : null}
                      <AcoesFatura
                        faturaId={f.id}
                        paga={f.status === 'paga'}
                        cancelada={f.status === 'cancelada'}
                        hoje={hoje}
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Secao>
    </>
  );
}

/* ================================================================== */
/* Mensalidades & Serviços (Contratos)                                */
/* ================================================================== */

function Contratos({
  contratos,
  contas,
  podeMexer,
}: {
  contratos: Awaited<ReturnType<typeof listarContratos>>['dados'];
  contas: Awaited<ReturnType<typeof listarContas>>['dados'];
  podeMexer: boolean;
}) {
  const comContratoAberto = new Set(contratos.filter((c) => !c.fim).map((c) => c.contaId));
  const lojasParaContrato = contas.map((c) => ({
    id: c.id,
    nome: c.nome,
    comContrato: comContratoAberto.has(c.id),
  }));

  const semContrato = contas.filter((c) => !comContratoAberto.has(c.id));

  return (
    <div className="space-y-8">
      <Secao
        titulo="Mensalidades e serviços recorrentes"
        apoio="Cadastre qualquer modalidade mensal: tráfego pago, site por assinatura, manutenção/hospedagem, social media ou combinação de serviços."
      >
        <div className="space-y-4">
          {podeMexer ? <FormContrato lojas={lojasParaContrato} /> : null}

          {contratos.length === 0 ? (
            <p className="max-w-[70ch] text-sm leading-relaxed text-cinza">
              Nenhuma mensalidade ativa ainda. Cadastre no botão acima ou clique em &ldquo;+ Definir mensalidade&rdquo; nos clientes abaixo.
            </p>
          ) : null}

          {contratos.map((c) => (
            <article key={c.id} className="cartao space-y-4 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <div>
                  <h3 className="font-semibold text-branco">
                    {c.conta ?? '—'}
                    {c.futuro ? (
                      <span className="ml-2.5 rounded-full border border-fio px-2.5 py-1 align-middle font-mono text-[0.75rem] uppercase tracking-[0.12em] text-cinza">
                        agendado
                      </span>
                    ) : null}
                  </h3>
                  <p className="mt-1 font-mono text-[0.75rem] uppercase tracking-[0.12em] text-cinza">
                    {c.plano} · vence dia {c.diaVencimento} · {c.futuro ? 'começa em' : 'desde'}{' '}
                    {dataBR(c.inicio)}
                    {c.fim ? ` · até ${dataBR(c.fim)}` : ''}
                  </p>
                </div>
                <p className="tabular text-lg font-extrabold text-branco">
                  {dinheiro(c.feeMensal)}
                  <span className="ml-1.5 text-xs font-normal text-cinza">por mês</span>
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  {c.futuro ? null : (
                    <BotaoFaturar contratoId={c.id} jaFaturado={c.faturadoNoMes} />
                  )}
                  {podeMexer && !c.fim ? (
                    <BotaoMensalidadeRapida
                      contaId={c.contaId}
                      nomeCliente={c.conta ?? 'Cliente'}
                      servicoAtual={c.plano}
                      feeAtual={c.feeMensal}
                      diaAtual={c.diaVencimento}
                      rotuloBotao="Editar serviço / valor"
                    />
                  ) : null}
                </div>
                {podeMexer ? (
                  <AcoesContrato
                    contratoId={c.id}
                    feeAtual={c.feeMensal}
                    encerrado={Boolean(c.fim)}
                    automatica={c.cobrancaAutomatica}
                    diaVencimento={c.diaVencimento}
                  />
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </Secao>

      {podeMexer && semContrato.length > 0 ? (
        <Secao
          titulo={`Clientes ainda sem mensalidade definida (${semContrato.length})`}
          apoio="Atalho rápido para informar quanto cada um destes clientes paga por mês."
        >
          <ul className="grid gap-3 md:grid-cols-2">
            {semContrato.map((c) => (
              <li
                key={c.id}
                className="cartao flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-branco">{c.nome}</p>
                  <p className="text-xs text-cinza">
                    {c.segmento ?? c.plataforma ?? 'Cliente ativo na carteira'}
                  </p>
                </div>
                <BotaoMensalidadeRapida contaId={c.id} nomeCliente={c.nome} />
              </li>
            ))}
          </ul>
        </Secao>
      ) : null}
    </div>
  );
}

/* ================================================================== */
/* Despesas                                                           */
/* ================================================================== */

function Despesas({
  despesas,
  fin,
  contas,
  hoje,
  podeMexer,
}: {
  despesas: Awaited<ReturnType<typeof listarDespesas>>['dados'];
  fin: Awaited<ReturnType<typeof financeiroDoMes>>['dados'];
  contas: Awaited<ReturnType<typeof listarContas>>['dados'];
  hoje: string;
  podeMexer: boolean;
}) {
  const categorias = [...new Set(despesas.map((d) => d.categoria).filter(Boolean))] as string[];

  const porCategoria = new Map<string, number>();
  for (const d of despesas) {
    if (d.status === 'cancelado') continue;
    const k = d.categoria?.trim() || 'sem categoria';
    porCategoria.set(k, (porCategoria.get(k) ?? 0) + d.valor);
  }
  const ranking = [...porCategoria.entries()].sort((a, b) => b[1] - a[1]);
  const totalCategorias = ranking.reduce((s, [, v]) => s + v, 0) || 1;

  const emAberto = despesas.filter((d) => d.status !== 'pago' && d.status !== 'cancelado');

  return (
    <>
      {podeMexer ? (
        <div className="mb-8">
          <FormDespesa
            lojas={contas.map((c) => ({ id: c.id, nome: c.nome }))}
            categorias={categorias}
          />
        </div>
      ) : null}

      <Secao titulo="Saídas e custos da agência">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Kpi rotulo="Pago no mês" valor={dinheiro(fin.despesaMes)} invertido />
          <Kpi
            rotulo="Ainda a pagar"
            valor={dinheiro(fin.despesaPrevistaMes)}
            apoio={`${emAberto.length} ${emAberto.length === 1 ? 'lançamento em aberto' : 'lançamentos em aberto'}`}
            invertido
          />
          <Kpi
            rotulo="Lucro líquido atual"
            valor={dinheiro(fin.recebidoLiquidoMes - fin.despesaMes)}
            apoio="Recebido líquido menos despesa paga"
          />
        </div>
      </Secao>

      {ranking.length > 0 ? (
        <Secao titulo="Custos por categoria" apoio="Ferramentas, impostos, equipe, mídia própria e estrutura.">
          <ul className="space-y-3.5">
            {ranking.map(([nome, valor]) => (
              <li key={nome}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm text-neve">{nome}</span>
                  <span className="tabular text-sm font-semibold text-branco">
                    {dinheiro(valor)}
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-marinho-alto">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max((100 * valor) / totalCategorias, 1.5)}%`,
                      background: CORES_SITUACAO.atencao,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Secao>
      ) : null}

      <Secao
        titulo="Lançamentos de despesas"
        apoio="Custos da própria Psy Comunic para calcular o seu lucro real."
      >
        {despesas.length === 0 ? (
          <p className="max-w-[70ch] text-sm leading-relaxed text-cinza">
            Nenhuma despesa lançada ainda. Cadastre custos fixos (ferramentas, contador, equipe) acima para ver seu lucro líquido exato.
          </p>
        ) : (
          <Tabela>
            <caption className="sr-only">Despesas da agência</caption>
            <thead>
              <tr>
                <th scope="col" className={th}>Despesa</th>
                <th scope="col" className={th}>Valor</th>
                <th scope="col" className={th}>Vencimento</th>
                <th scope="col" className={th}>Situação</th>
                {podeMexer ? <th scope="col" className={th}>Ações</th> : null}
              </tr>
            </thead>
            <tbody>
              {despesas.map((d) => {
                const atrasada =
                  d.status !== 'pago' && d.status !== 'cancelado' && d.diasAteVencer < 0;
                return (
                  <tr key={d.id}>
                    <th scope="row" className={`${td} font-normal`}>
                      <span className="font-semibold text-branco">{d.descricao}</span>
                      <span className="mt-1 block text-xs text-cinza">
                        {d.categoria ?? 'sem categoria'}
                        {d.conta ? ` · ${d.conta}` : ''}
                      </span>
                    </th>
                    <td className={`${td} tabular`}>{dinheiro(d.valor)}</td>
                    <td className={`${td} tabular whitespace-nowrap`}>{dataBR(d.vencimento)}</td>
                    <td className={td}>
                      <span
                        className="text-sm font-semibold"
                        style={{
                          color:
                            d.status === 'pago'
                              ? CORES_SITUACAO.saudavel
                              : atrasada
                                ? CORES_SITUACAO.critico
                                : CORES_SITUACAO.sem_dado,
                        }}
                      >
                        <span aria-hidden className="mr-1.5">
                          {d.status === 'pago' ? '●' : atrasada ? '■' : '○'}
                        </span>
                        {d.status === 'pago'
                          ? `paga${d.pagoEm ? ` em ${dataBR(d.pagoEm)}` : ''}`
                          : atrasada
                            ? `venceu há ${Math.abs(d.diasAteVencer)} d`
                            : 'a pagar'}
                      </span>
                    </td>
                    {podeMexer ? (
                      <td className={td}>
                        <AcoesDespesa
                          id={d.id}
                          paga={d.status === 'pago'}
                          hoje={hoje}
                          podeExcluir
                        />
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </Tabela>
        )}
      </Secao>
    </>
  );
}
