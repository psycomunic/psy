'use client';

import { useActionState, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  vincularFonte,
  desvincularFonte,
  sincronizarAgora,
  gerenciarSubcontaFonte,
  descobrirContasMetaDisponiveis,
  type ContaMetaDescoberta,
} from '@/app/painel/acoes-integracao';
import type { Resultado } from '@/app/painel/acoes';
import {
  aceitaMultiplasSubcontas,
  formatarCodigoExibicao,
  type SubcontaMidia,
} from '@/lib/dominio/subcontas-midia';
import type { SaldoContaMidia } from '@/lib/dados/tipos';
import { dinheiroExato } from '@/lib/formato';
import { CORES_SITUACAO } from './paleta';

const campo =
  'w-full rounded-xl border border-fio bg-white/[0.03] px-4 py-3 text-sm text-branco ' +
  'outline-none transition-colors placeholder:text-cinza/60 focus:border-magenta focus:bg-white/[0.05]';
const rotuloCss = 'block font-mono text-[0.75rem] uppercase tracking-[0.14em] text-cinza';

const FONTES = [
  {
    v: 'meta_ads',
    r: 'Meta Ads (1 ou várias contas / vendedores)',
    exemplo: 'act_1676619283 ou só os números',
    onde: 'Gerenciador de Anúncios > ID da conta. Você pode cadastrar várias contas de vendedores para o mesmo cliente.',
  },
  {
    v: 'google_ads',
    r: 'Google Ads (1 ou várias subcontas)',
    exemplo: '123-456-7890',
    onde: 'Google Ads > o ID da conta do cliente, no topo direito.',
  },
  {
    v: 'ga4',
    r: 'Google Analytics 4',
    exemplo: '456789012',
    onde: 'GA4 > Administrador > Detalhes da propriedade > ID da propriedade.',
  },
  {
    v: 'hospedi',
    r: 'Hospedi (Reservas e Receita)',
    exemplo: 'Chalés Encantos da Natureza',
    onde: 'Nome da hospedagem na Hospedi, e-mail do cliente ou "propria" (se o login for exclusivo deste chalé).',
  },
] as const;

function Aviso({ r }: { r: Resultado | null }) {
  if (!r) return null;
  return (
    <p
      role="status"
      className={
        'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ' +
        (r.ok
          ? 'border-[#4ADE80]/40 bg-[#4ADE80]/10 text-[#4ADE80]'
          : 'border-magenta/40 bg-magenta/10 text-magenta-texto')
      }
    >
      <span aria-hidden className="mt-0.5">{r.ok ? '●' : '■'}</span>
      {r.mensagem}
    </p>
  );
}

export function FormFonte({
  contaId,
  credenciaisMeta = [],
}: {
  contaId: string;
  credenciaisMeta?: { id: string; rotulo: string }[];
}) {
  const router = useRouter();
  const [estado, acao, pendente] = useActionState<Resultado | null, FormData>(
    async (ant, fd) => {
      const res = await vincularFonte(ant, fd);
      if (res.ok) router.refresh();
      return res;
    },
    null,
  );
  const [fonte, setFonte] = useState<(typeof FONTES)[number]>(FONTES[0]);
  const [modoEntrada, setModoEntrada] = useState<'individual' | 'lote' | 'descobrir'>('individual');
  const [credencialId, setCredencialId] = useState<string>('');

  /* Estado da busca automática de contas no token da BM */
  const [buscandoMeta, iniciarBusca] = useTransition();
  const [descobertas, setDescobertas] = useState<ContaMetaDescoberta[]>([]);
  const [credsCarregadas, setCredsCarregadas] = useState<{ id: string; rotulo: string }[]>(
    credenciaisMeta,
  );
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [filtroBusca, setFiltroBusca] = useState('');
  const [selecionadas, setSelecionadas] = useState<Record<string, string>>({});

  const ehMulticonta = aceitaMultiplasSubcontas(fonte.v);

  function carregarDaMeta() {
    setErroBusca(null);
    iniciarBusca(async () => {
      const res = await descobrirContasMetaDisponiveis();
      if (!res.ok) {
        setErroBusca(res.mensagem ?? 'Não foi possível consultar as contas da Meta.');
        return;
      }
      setDescobertas(res.contas);
      if (res.credenciais.length > 0) setCredsCarregadas(res.credenciais);
      if (res.contas.length === 0) {
        setErroBusca(
          'Nenhuma conta retornou diretamente em /me/adaccounts neste token. Em tokens de Usuário do Sistema da BM, use a aba "Colar várias de uma vez" com os códigos das contas dos vendedores.',
        );
      }
    });
  }

  function alternarDescoberta(c: ContaMetaDescoberta) {
    setSelecionadas((atual) => {
      const copia = { ...atual };
      if (c.id in copia) {
        delete copia[c.id];
      } else {
        copia[c.id] = c.nome;
      }
      return copia;
    });
  }

  const loteGeradoDasSelecionadas = Object.entries(selecionadas)
    .map(([id, nome]) => `${nome} - act_${id}`)
    .join('\n');

  const descobertasFiltradas = descobertas.filter((c) => {
    const q = filtroBusca.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nome.toLowerCase().includes(q) ||
      c.id.includes(q) ||
      (c.bmNome?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <form action={acao} className="cartao space-y-5 p-6">
      <input type="hidden" name="conta_id" value={contaId} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold tracking-[-0.02em]">
            Vincular conta(s) de anúncio
          </h3>
          <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-cinza">
            Para clientes com várias contas de vendedores (como MY IPHONE), adicione quantas contas precisar: o painel soma o total diário automaticamente e separa as campanhas e os saldos por vendedor.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div>
          <label htmlFor="f-provedor" className={rotuloCss}>
            Fonte
          </label>
          <select
            id="f-provedor"
            name="provedor"
            value={fonte.v}
            onChange={(e) => {
              const nova = FONTES.find((f) => f.v === e.target.value) ?? FONTES[0];
              setFonte(nova);
              if (!aceitaMultiplasSubcontas(nova.v)) setModoEntrada('individual');
            }}
            className={`mt-2 ${campo}`}
          >
            {FONTES.map((f) => (
              <option key={f.v} value={f.v}>
                {f.r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-janela" className={rotuloCss}>
            Janela de reprocessamento (dias)
          </label>
          <input
            id="f-janela"
            name="janela_dias"
            type="number"
            min={1}
            max={90}
            defaultValue={30}
            className={`mt-2 ${campo}`}
          />
          <p className="mt-1.5 text-xs leading-relaxed text-cinza">
            Na 1ª sincronização o sistema busca até 90 dias de histórico.
          </p>
        </div>

        {fonte.v === 'meta_ads' && credsCarregadas.length > 1 ? (
          <div>
            <label htmlFor="f-cred" className={rotuloCss}>
              Credencial / Token da BM
            </label>
            <select
              id="f-cred"
              name="credencial_id"
              value={credencialId}
              onChange={(e) => setCredencialId(e.target.value)}
              className={`mt-2 ${campo}`}
            >
              <option value="">Automática (testa as credenciais ativas)</option>
              {credsCarregadas.map((cr) => (
                <option key={cr.id} value={cr.id}>
                  {cr.rotulo}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs leading-relaxed text-cinza">
              Se cada BM usar um token diferente, o sistema tenta automaticamente o que tiver permissão.
            </p>
          </div>
        ) : null}
      </div>

      {/* Modos de entrada quando a fonte aceita múltiplas contas/vendedores */}
      {ehMulticonta ? (
        <div className="space-y-4 rounded-2xl border border-fio bg-marinho-alto/35 p-4 sm:p-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setModoEntrada('individual')}
              className={
                'rounded-full border px-4 py-2 text-xs font-semibold transition-colors ' +
                (modoEntrada === 'individual'
                  ? 'botao-3d-azul border-transparent'
                  : 'border-fio bg-white/[0.03] text-neve hover:text-branco')
              }
            >
              + Adicionar 1 vendedor / conta
            </button>
            <button
              type="button"
              onClick={() => setModoEntrada('lote')}
              className={
                'rounded-full border px-4 py-2 text-xs font-semibold transition-colors ' +
                (modoEntrada === 'lote'
                  ? 'botao-3d-azul border-transparent'
                  : 'border-fio bg-white/[0.03] text-neve hover:text-branco')
              }
            >
              Colar várias contas de uma vez
            </button>
            {fonte.v === 'meta_ads' ? (
              <button
                type="button"
                onClick={() => {
                  setModoEntrada('descobrir');
                  if (descobertas.length === 0) carregarDaMeta();
                }}
                className={
                  'rounded-full border px-4 py-2 text-xs font-semibold transition-colors ' +
                  (modoEntrada === 'descobrir'
                    ? 'botao-3d-azul border-transparent'
                    : 'border-fio bg-white/[0.03] text-neve hover:text-branco')
                }
              >
                Buscar contas visíveis no token
              </button>
            ) : null}
          </div>

          {modoEntrada === 'individual' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="f-rotulo-sub" className={rotuloCss}>
                  Nome do vendedor / subconta (opcional)
                </label>
                <input
                  id="f-rotulo-sub"
                  name="rotulo_subconta"
                  placeholder="Ex.: Kaylane, Leonardo, Thalita..."
                  autoComplete="off"
                  className={`mt-2 ${campo}`}
                />
                <p className="mt-1.5 text-xs text-cinza">
                  Identifica de quem são as campanhas e o saldo. Se ficar vazio, puxamos o nome da conta na Meta.
                </p>
              </div>
              <div>
                <label htmlFor="f-id" className={rotuloCss}>
                  Código da conta *
                </label>
                <input
                  id="f-id"
                  name="identificador"
                  required
                  placeholder={fonte.exemplo}
                  autoComplete="off"
                  className={`mt-2 ${campo}`}
                />
                <p className="mt-1.5 text-xs text-cinza">{fonte.onde}</p>
              </div>
            </div>
          ) : null}

          {modoEntrada === 'lote' ? (
            <div>
              <label htmlFor="f-lote" className={rotuloCss}>
                Cole uma conta por linha (Vendedor + Código) *
              </label>
              <textarea
                id="f-lote"
                name="lote_subcontas"
                required
                rows={6}
                placeholder={
                  'Leonardo - 1327482910123\nKaylane - 1676619283456\nThalita - 1772681920111\nMandy - 8540541234999\nRaiane & Raquel - 9298123456789'
                }
                className={`mt-2 font-mono text-xs leading-relaxed ${campo}`}
              />
              <p className="mt-1.5 text-xs leading-relaxed text-cinza">
                Pode colar com ou sem <code className="text-neve">act_</code>, ou até copiar direto do seletor do Gerenciador de Anúncios (ex.: <code className="text-neve">KAYLANE - 2569 (16766...)</code>). O sistema extrai o código e o nome de cada vendedor automaticamente.
              </p>
            </div>
          ) : null}

          {modoEntrada === 'descobrir' ? (
            <div className="space-y-3">
              <input type="hidden" name="lote_subcontas" value={loteGeradoDasSelecionadas} />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  value={filtroBusca}
                  onChange={(e) => setFiltroBusca(e.target.value)}
                  placeholder="Filtrar por nome do vendedor, BM ou código..."
                  className={`max-w-md ${campo}`}
                />
                <button
                  type="button"
                  onClick={carregarDaMeta}
                  disabled={buscandoMeta}
                  className="rounded-full border border-fio px-4 py-2 text-xs font-semibold text-neve hover:text-branco disabled:opacity-60"
                >
                  {buscandoMeta ? 'Consultando Meta...' : '↻ Atualizar lista'}
                </button>
              </div>

              {erroBusca ? (
                <p className="rounded-xl border border-fio bg-white/[0.03] px-4 py-3 text-xs leading-relaxed text-cinza">
                  {erroBusca}
                </p>
              ) : null}

              {descobertasFiltradas.length > 0 ? (
                <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {descobertasFiltradas.map((c) => {
                    const marcada = c.id in selecionadas;
                    return (
                      <li
                        key={c.id}
                        className={
                          'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition-colors ' +
                          (marcada
                            ? 'border-magenta/50 bg-magenta/10'
                            : 'border-fio bg-white/[0.02]')
                        }
                      >
                        <label className="flex min-w-0 grow cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={marcada}
                            onChange={() => alternarDescoberta(c)}
                            className="h-4 w-4 accent-[var(--p-azul-vivo,#1D4ED8)]"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-branco">{c.nome}</p>
                            <p className="font-mono text-[0.68rem] text-cinza">
                              act_{c.id}
                              {c.bmNome ? ` · BM ${c.bmNome}` : ''} · Token: {c.credencialRotulo}
                            </p>
                          </div>
                        </label>
                        {marcada ? (
                          <input
                            type="text"
                            value={selecionadas[c.id] ?? ''}
                            onChange={(e) =>
                              setSelecionadas((ant) => ({ ...ant, [c.id]: e.target.value }))
                            }
                            placeholder="Apelido do vendedor"
                            className="w-44 rounded-lg border border-fio bg-white/[0.05] px-2.5 py-1 text-xs text-branco outline-none"
                          />
                        ) : (
                          <span
                            className={
                              'font-mono text-[0.66rem] uppercase ' +
                              (c.ativa ? 'text-[#4ADE80]' : 'text-cinza')
                            }
                          >
                            {c.ativa ? '● Ativa' : 'Inativa'}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          ) : null}

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-cinza">
            <input
              type="checkbox"
              name="modo_substituir"
              value="sim"
              className="h-4 w-4 accent-[var(--p-azul-vivo,#1D4ED8)]"
            />
            Substituir todas as contas já vinculadas desta fonte (desmarcado = soma às contas atuais do cliente)
          </label>
        </div>
      ) : (
        <div>
          <label htmlFor="f-id-simples" className={rotuloCss}>
            Identificador da conta *
          </label>
          <input
            id="f-id-simples"
            name="identificador"
            required
            placeholder={fonte.exemplo}
            autoComplete="off"
            className={`mt-2 max-w-md ${campo}`}
          />
          <p className="mt-1.5 text-xs leading-relaxed text-cinza">{fonte.onde}</p>
        </div>
      )}

      <Aviso r={estado} />

      <button
        type="submit"
        disabled={
          pendente || (ehMulticonta && modoEntrada === 'descobrir' && Object.keys(selecionadas).length === 0)
        }
        className="botao-3d-azul rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
      >
        {pendente
          ? 'Vinculando contas...'
          : ehMulticonta && modoEntrada === 'descobrir' && Object.keys(selecionadas).length > 0
            ? `Vincular ${Object.keys(selecionadas).length} conta(s) selecionada(s)`
            : ehMulticonta && modoEntrada === 'lote'
              ? 'Vincular lote de contas'
              : 'Adicionar e vincular conta'}
      </button>
    </form>
  );
}

/* ================================================================== */
/* Gerenciador individual das subcontas / vendedores vinculados       */
/* ================================================================== */

export function ListaSubcontasIntegracao({
  integracaoId,
  provedor,
  subcontas,
  saldos = [],
  ehAdmin,
}: {
  integracaoId: string;
  provedor: string;
  subcontas: SubcontaMidia[];
  saldos?: SaldoContaMidia[];
  ehAdmin: boolean;
}) {
  const router = useRouter();
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [novoNome, setNovoNome] = useState('');
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  if (!aceitaMultiplasSubcontas(provedor) || subcontas.length === 0) {
    return null;
  }

  const saldoPorAdAccount = new Map(saldos.map((s) => [s.adAccountId.replace(/^act_/, ''), s]));

  function executar(subId: string, operacao: 'remover' | 'alternar' | 'renomear', rotulo?: string) {
    setErro(null);
    const fd = new FormData();
    fd.set('integracao_id', integracaoId);
    fd.set('subconta_id', subId);
    fd.set('operacao', operacao);
    if (rotulo !== undefined) fd.set('rotulo', rotulo);

    iniciar(async () => {
      const res = await gerenciarSubcontaFonte(null, fd);
      if (!res.ok) {
        setErro(res.mensagem);
      } else {
        setEditandoId(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="mt-4 space-y-2.5 border-t border-fio pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-cinza">
          Contas / vendedores vinculados ({subcontas.filter((s) => s.ativa).length} de {subcontas.length} ativas)
        </p>
      </div>

      <ul className="space-y-2">
        {subcontas.map((sub) => {
          const saldo = saldoPorAdAccount.get(sub.id);
          const corSaldo =
            saldo?.nivel === 'zerado' || saldo?.nivel === 'critico'
              ? CORES_SITUACAO.critico
              : saldo?.nivel === 'atencao'
                ? CORES_SITUACAO.atencao
                : CORES_SITUACAO.saudavel;

          return (
            <li
              key={sub.id}
              className={
                'rounded-xl border px-3.5 py-2.5 text-xs transition-opacity ' +
                (sub.ativa
                  ? 'border-fio bg-marinho-alto/45'
                  : 'border-fio/60 bg-white/[0.01] opacity-60')
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0">
                  {editandoId === sub.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={novoNome}
                        onChange={(e) => setNovoNome(e.target.value)}
                        placeholder="Nome do vendedor (ex.: Kaylane)"
                        className="w-44 rounded-lg border border-fio bg-white/[0.05] px-2.5 py-1 text-xs text-branco outline-none"
                      />
                      <button
                        type="button"
                        disabled={pendente}
                        onClick={() => executar(sub.id, 'renomear', novoNome)}
                        className="rounded-full bg-magenta px-3 py-1 text-[0.7rem] font-semibold text-branco"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditandoId(null)}
                        className="text-[0.7rem] text-cinza hover:text-branco"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-branco">
                        {sub.rotulo || 'Conta sem apelido'}
                      </span>
                      <span className="rounded-md border border-fio px-2 py-0.5 font-mono text-[0.68rem] text-cinza">
                        {formatarCodigoExibicao(sub.id, provedor)}
                      </span>
                      {!sub.ativa ? (
                        <span className="rounded-full border border-fio px-2 py-0.5 text-[0.65rem] text-cinza">
                          Pausada na sync
                        </span>
                      ) : null}
                    </div>
                  )}

                  {saldo ? (
                    <p className="mt-1 text-[0.7rem]" style={{ color: corSaldo }}>
                      ● Saldo:{' '}
                      <strong>
                        {saldo.modalidade === 'pre_pago' || saldo.saldoDisponivel !== null
                          ? dinheiroExato(saldo.saldoDisponivel ?? 0)
                          : 'Cartão pós-pago'}
                      </strong>
                      {saldo.diasRestantes !== null
                        ? ` (~${saldo.diasRestantes.toFixed(1).replace('.', ',')} dias)`
                        : ''}
                    </p>
                  ) : null}
                </div>

                {ehAdmin && editandoId !== sub.id ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={pendente}
                      onClick={() => {
                        setNovoNome(sub.rotulo ?? '');
                        setEditandoId(sub.id);
                      }}
                      className="text-[0.72rem] font-medium text-neve hover:underline disabled:opacity-50"
                    >
                      Nomear
                    </button>
                    <button
                      type="button"
                      disabled={pendente}
                      onClick={() => executar(sub.id, 'alternar')}
                      className="text-[0.72rem] font-medium text-cinza hover:text-branco disabled:opacity-50"
                    >
                      {sub.ativa ? 'Pausar' : 'Ativar'}
                    </button>
                    <button
                      type="button"
                      disabled={pendente}
                      onClick={() => executar(sub.id, 'remover')}
                      className="text-[0.72rem] font-semibold text-magenta-texto hover:underline disabled:opacity-50"
                    >
                      Remover
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {erro ? <p className="text-xs text-magenta-texto">{erro}</p> : null}
    </div>
  );
}

export function BotaoSincronizar({ contaId }: { contaId?: string }) {
  const router = useRouter();
  const [estado, acao, pendente] = useActionState<Resultado | null, FormData>(
    async (ant, fd) => {
      const res = await sincronizarAgora(ant, fd);
      if (res.ok) router.refresh();
      return res;
    },
    null,
  );

  return (
    <form action={acao} className="space-y-3">
      {contaId ? <input type="hidden" name="conta_id" value={contaId} /> : null}
      <button
        type="submit"
        disabled={pendente}
        className="botao-3d-azul rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
      >
        {pendente ? 'Sincronizando todas as contas...' : 'Sincronizar agora'}
      </button>
      <Aviso r={estado} />
    </form>
  );
}

export function BotaoDesvincular({ id, rotulo = 'Desvincular fonte inteira' }: { id: string; rotulo?: string }) {
  const router = useRouter();
  const [estado, acao, pendente] = useActionState<Resultado | null, FormData>(
    async (ant, fd) => {
      const res = await desvincularFonte(ant, fd);
      if (res.ok) router.refresh();
      return res;
    },
    null,
  );

  return (
    <form action={acao} className="inline">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pendente}
        className="inline-flex min-h-[24px] items-center text-xs font-semibold text-cinza underline-offset-4 transition-colors hover:text-magenta-texto hover:underline disabled:opacity-60"
      >
        {pendente ? 'Removendo...' : rotulo}
      </button>
      {estado && !estado.ok ? (
        <span className="ml-3 text-xs text-magenta-texto">{estado.mensagem}</span>
      ) : null}
    </form>
  );
}
