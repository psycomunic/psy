'use client';

import { useActionState, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  criarContrato,
  reajustarContrato,
  encerrarContrato,
  salvarMensalidadeRapida,
} from '@/app/painel/acoes-contrato';
import { ligarAutomatico, desligarAutomatico } from '@/app/painel/acoes-cobranca';
import type { Resultado } from '@/app/painel/acoes';
import { SERVICOS_CONTRATO_RECORRENTE } from '@/lib/dados/tipos';

const campo =
  'w-full rounded-xl border border-fio bg-white/[0.03] px-4 py-3 text-sm text-branco ' +
  'outline-none transition-colors placeholder:text-cinza/60 focus:border-magenta focus:bg-white/[0.05]';
const rotuloCss = 'block font-mono text-[0.75rem] uppercase tracking-[0.14em] text-cinza';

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

function Confirmado({ r }: { r: Resultado | null }) {
  if (!r) return null;
  return (
    <span role="status" className="text-xs font-semibold leading-relaxed text-[#4ADE80]">
      <span aria-hidden className="mr-1.5">●</span>
      {r.mensagem}
    </span>
  );
}

function primeiroDoMesAtual() {
  const agora = new Date(Date.now() - 3 * 60 * 60 * 1000);
  const d = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1));
  return d.toISOString().slice(0, 10);
}

function hojeIsoBR() {
  const agora = new Date(Date.now() - 3 * 60 * 60 * 1000);
  return agora.toISOString().slice(0, 10);
}

function SeletorChipsServicos({
  valor,
  aoMudar,
  idInput,
}: {
  valor: string;
  aoMudar: (novo: string) => void;
  idInput: string;
}) {
  const partesAtuais = valor
    .split(' + ')
    .map((s) => s.trim())
    .filter(Boolean);

  function alternarChip(servico: string) {
    const existe = partesAtuais.includes(servico);
    const novas = existe
      ? partesAtuais.filter((p) => p !== servico)
      : [...partesAtuais.filter((p) => (SERVICOS_CONTRATO_RECORRENTE as readonly string[]).includes(p)), servico];
    aoMudar(novas.join(' + '));
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {SERVICOS_CONTRATO_RECORRENTE.map((srv) => {
          const ativo = partesAtuais.includes(srv);
          return (
            <button
              key={srv}
              type="button"
              onClick={() => alternarChip(srv)}
              className={
                'rounded-full border px-3 py-1 text-xs font-semibold transition-colors ' +
                (ativo
                  ? 'botao-3d-azul border-transparent'
                  : 'border-fio bg-white/[0.03] text-neve hover:border-fio-forte hover:text-branco')
              }
            >
              {ativo ? '✓ ' : '+ '}
              {srv}
            </button>
          );
        })}
      </div>
      <input
        id={idInput}
        name="plano"
        required
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder="Ex.: Gestão de Tráfego Pago + Site por Assinatura"
        className={campo}
      />
      <p className="text-xs text-cinza">
        Clique em um ou mais serviços acima para combinar, ou digite livremente o escopo combinado.
      </p>
    </div>
  );
}

/* ================================================================== */
/* Novo contrato                                                      */
/* ================================================================== */

export type LojaParaContrato = { id: string; nome: string; comContrato: boolean };

export function FormContrato({
  lojas = [],
  contaFixa,
  bloqueado,
}: {
  lojas?: LojaParaContrato[];
  contaFixa?: { id: string; nome: string };
  bloqueado?: string;
}) {
  const router = useRouter();
  const [estado, acao, pendente] = useActionState<Resultado | null, FormData>(
    criarContrato,
    null,
  );
  const [aberto, setAberto] = useState(false);
  const [servicoTexto, setServicoTexto] = useState('Gestão de Tráfego Pago');

  const [ultimo, setUltimo] = useState(estado);
  if (estado !== ultimo) {
    setUltimo(estado);
    if (estado?.ok) {
      setAberto(false);
      router.refresh();
    }
  }

  const confirmacao = estado?.ok ? (
    <p role="status" className="text-sm font-semibold leading-relaxed text-[#4ADE80]">
      <span aria-hidden className="mr-1.5">●</span>
      {estado.mensagem}
    </p>
  ) : null;

  if (bloqueado) {
    return (
      <div className="space-y-3">
        {confirmacao}
        <p className="max-w-[62ch] text-sm leading-relaxed text-cinza">{bloqueado}</p>
      </div>
    );
  }

  if (!aberto) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="inline-flex items-center gap-2.5 rounded-full bg-magenta px-6 py-3 text-sm font-semibold text-branco transition-colors hover:bg-magenta-forte"
        >
          <span aria-hidden className="text-base leading-none">+</span>
          Cadastrar mensalidade / contrato
        </button>
        {confirmacao}
      </div>
    );
  }

  return (
    <form action={acao} className="cartao space-y-5 p-6">
      <div>
        <h3 className="font-display text-lg font-bold tracking-[-0.02em]">
          Nova mensalidade recorrente
        </h3>
        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-cinza">
          Registre o serviço prestado (tráfego pago, site por assinatura, manutenção, social media ou pacote) e quanto o cliente paga todo mês. Não exige Asaas nem CNPJ para acompanhar seus ganhos.
        </p>
      </div>

      <div>
        <label htmlFor="ct-loja" className={rotuloCss}>Cliente *</label>
        {contaFixa ? (
          <>
            <input type="hidden" name="conta_id" value={contaFixa.id} />
            <p className="mt-2 rounded-xl border border-fio bg-white/[0.03] px-4 py-3 text-sm font-semibold text-branco">
              {contaFixa.nome}
            </p>
          </>
        ) : (
          <select id="ct-loja" name="conta_id" required className={`mt-2 ${campo}`}>
            <option value="">Escolha o cliente</option>
            {lojas.map((l) => (
              <option key={l.id} value={l.id} disabled={l.comContrato}>
                {l.nome}
                {l.comContrato ? ' (já tem mensalidade ativa)' : ''}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label htmlFor="ct-plano" className={rotuloCss}>Serviço(s) contratado(s) *</label>
        <div className="mt-2">
          <SeletorChipsServicos
            idInput="ct-plano"
            valor={servicoTexto}
            aoMudar={setServicoTexto}
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="ct-fee" className={rotuloCss}>Valor mensal (R$) *</label>
          <input
            id="ct-fee"
            name="fee_mensal"
            required
            inputMode="decimal"
            placeholder="Ex.: 1.500"
            className={`mt-2 ${campo}`}
          />
          <p className="mt-1.5 text-xs leading-relaxed text-cinza">
            Quanto entra para a agência por mês (sem somar a verba de anúncios).
          </p>
        </div>
        <div>
          <label htmlFor="ct-inicio" className={rotuloCss}>Início *</label>
          <input
            id="ct-inicio"
            name="inicio"
            type="date"
            required
            defaultValue={primeiroDoMesAtual()}
            className={`mt-2 ${campo}`}
          />
        </div>
        <div>
          <label htmlFor="ct-dia" className={rotuloCss}>Dia de vencimento</label>
          <input
            id="ct-dia"
            name="dia_vencimento"
            inputMode="numeric"
            defaultValue="10"
            className={`mt-2 ${campo}`}
          />
          <p className="mt-1.5 text-xs leading-relaxed text-cinza">
            De 1 a 28 de cada mês.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="ct-fim" className={rotuloCss}>Fim (opcional)</label>
          <input id="ct-fim" name="fim" type="date" className={`mt-2 ${campo}`} />
          <p className="mt-1.5 text-xs leading-relaxed text-cinza">
            Deixe em branco para contrato contínuo.
          </p>
        </div>
        <div>
          <label htmlFor="ct-reajuste" className={rotuloCss}>Reajuste</label>
          <input id="ct-reajuste" name="reajuste" placeholder="IPCA anual" className={`mt-2 ${campo}`} />
        </div>
        <div>
          <label htmlFor="ct-obs" className={rotuloCss}>Observações</label>
          <input id="ct-obs" name="observacoes" placeholder="PIX direto, observações..." className={`mt-2 ${campo}`} />
        </div>
      </div>

      <Aviso r={estado} />

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pendente}
          className="rounded-full bg-magenta px-7 py-3 text-sm font-semibold text-branco transition-colors hover:bg-magenta-forte disabled:opacity-60"
        >
          {pendente ? 'Salvando...' : 'Salvar mensalidade'}
        </button>
        <button
          type="button"
          onClick={() => setAberto(false)}
          className="rounded-full border border-fio px-6 py-3 text-sm text-neve transition-colors hover:bg-white/5"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

/* ================================================================== */
/* Atalho rápido de mensalidade por cliente (Modal em 1 clique)       */
/* ================================================================== */

export function BotaoMensalidadeRapida({
  contaId,
  nomeCliente,
  servicoAtual,
  feeAtual,
  diaAtual = 10,
  rotuloBotao,
}: {
  contaId: string;
  nomeCliente: string;
  servicoAtual?: string | null;
  feeAtual?: number | null;
  diaAtual?: number;
  rotuloBotao?: string;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [servicoTexto, setServicoTexto] = useState(
    servicoAtual && servicoAtual !== 'Saturno' ? servicoAtual : 'Gestão de Tráfego Pago',
  );
  const [estado, setEstado] = useState<Resultado | null>(null);
  const [pendente, iniciar] = useTransition();

  function aoSalvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEstado(null);
    const fd = new FormData(e.currentTarget);
    iniciar(async () => {
      const res = await salvarMensalidadeRapida(null, fd);
      setEstado(res);
      if (res.ok) {
        setAberto(false);
        router.refresh();
      }
    });
  }

  const temaPortal =
    typeof document !== 'undefined' && document.documentElement.dataset.painelTema === 'escuro'
      ? 'escuro'
      : 'claro';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setServicoTexto(
            servicoAtual && servicoAtual !== 'Saturno' ? servicoAtual : 'Gestão de Tráfego Pago',
          );
          setEstado(null);
          setAberto(true);
        }}
        className={
          feeAtual && feeAtual > 0
            ? 'inline-flex items-center gap-1.5 rounded-full border border-fio px-3 py-1 text-xs font-semibold text-neve transition-colors hover:border-fio-forte hover:text-branco'
            : 'inline-flex items-center gap-1.5 rounded-full border border-magenta/35 bg-magenta/10 px-3 py-1 text-xs font-semibold text-magenta-texto transition-colors hover:bg-magenta hover:text-[#FFFFFF]'
        }
      >
        {rotuloBotao ?? (feeAtual && feeAtual > 0 ? 'Editar valor/serviço' : '+ Definir mensalidade')}
      </button>

      {aberto && typeof document !== 'undefined'
        ? createPortal(
            <div
              data-painel-tema={temaPortal}
              className="painel-portal fixed inset-0 z-[90] flex items-center justify-center bg-[#0B1730]/55 p-4 backdrop-blur-xs"
              onClick={() => !pendente && setAberto(false)}
            >
              <form
                onSubmit={aoSalvar}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-fio bg-[var(--p-card,#FFFFFF)] p-6 shadow-[0_24px_64px_rgba(11,23,48,0.28)]"
              >
                <input type="hidden" name="conta_id" value={contaId} />

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-extrabold tracking-[-0.02em] text-branco">
                      Mensalidade e serviços · {nomeCliente}
                    </h3>
                    <p className="mt-1 text-xs text-cinza">
                      Defina o que você entrega para este cliente e quanto recebe por mês.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAberto(false)}
                    className="rounded-lg px-2 py-1 text-sm text-cinza hover:text-branco"
                  >
                    ✕
                  </button>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <label htmlFor={`mr-srv-${contaId}`} className={rotuloCss}>
                      Serviço(s) prestado(s) *
                    </label>
                    <div className="mt-2">
                      <SeletorChipsServicos
                        idInput={`mr-srv-${contaId}`}
                        valor={servicoTexto}
                        aoMudar={setServicoTexto}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`mr-fee-${contaId}`} className={rotuloCss}>
                        Valor mensal (R$) *
                      </label>
                      <input
                        id={`mr-fee-${contaId}`}
                        name="fee_mensal"
                        required
                        inputMode="decimal"
                        defaultValue={feeAtual ? String(feeAtual) : ''}
                        placeholder="Ex.: 1.200"
                        className={`mt-1.5 ${campo}`}
                      />
                    </div>
                    <div>
                      <label htmlFor={`mr-dia-${contaId}`} className={rotuloCss}>
                        Dia de pagamento (1 a 28)
                      </label>
                      <input
                        id={`mr-dia-${contaId}`}
                        name="dia_vencimento"
                        inputMode="numeric"
                        defaultValue={String(diaAtual)}
                        className={`mt-1.5 ${campo}`}
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-fio bg-marinho-alto/50 px-4 py-3 text-xs font-medium text-neve">
                    <input
                      type="checkbox"
                      name="ja_pago_mes"
                      className="h-4 w-4 accent-[var(--p-azul-vivo,#1D4ED8)]"
                    />
                    Este cliente já pagou a mensalidade deste mês (somar agora em Recebido no Mês)
                  </label>
                </div>

                {estado && !estado.ok ? (
                  <div className="mt-4">
                    <Aviso r={estado} />
                  </div>
                ) : null}

                <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAberto(false)}
                    className="rounded-full border border-fio px-5 py-2.5 text-xs font-semibold text-neve hover:text-branco"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={pendente}
                    className="botao-3d-azul rounded-full px-6 py-2.5 text-xs font-semibold disabled:opacity-60"
                  >
                    {pendente ? 'Salvando...' : 'Salvar mensalidade'}
                  </button>
                </div>
              </form>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/* ================================================================== */
/* Reajustar e encerrar                                               */
/* ================================================================== */

export function AcoesContrato({
  contratoId,
  feeAtual,
  encerrado,
  automatica,
  diaVencimento,
}: {
  contratoId: string;
  feeAtual: number;
  encerrado: boolean;
  automatica: boolean;
  diaVencimento: number;
}) {
  const router = useRouter();
  const [aba, setAba] = useState<null | 'reajuste' | 'fim'>(null);
  const [rReajuste, aReajuste, pReajuste] = useActionState<Resultado | null, FormData>(
    reajustarContrato,
    null,
  );
  const [rFim, aFim, pFim] = useActionState<Resultado | null, FormData>(
    encerrarContrato,
    null,
  );

  const feito = rReajuste?.ok ? rReajuste : rFim?.ok ? rFim : null;

  const [visto, setVisto] = useState(feito);
  if (feito !== visto) {
    setVisto(feito);
    if (feito) {
      setAba(null);
      router.refresh();
    }
  }

  if (encerrado) {
    return feito ? (
      <p role="status" className="text-xs font-semibold leading-relaxed text-[#4ADE80]">
        <span aria-hidden className="mr-1.5">●</span>
        {feito.mensagem}
      </p>
    ) : null;
  }

  if (!aba) {
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-3">
          <AutomaticoDoContrato
            contratoId={contratoId}
            ligada={automatica}
            diaVencimento={diaVencimento}
          />
          <button
            type="button"
            onClick={() => setAba('reajuste')}
            className="inline-flex min-h-[24px] items-center rounded-full border border-fio px-4 py-2 text-xs font-semibold text-neve transition-colors hover:bg-white/5"
          >
            Reajustar valor
          </button>
          <button
            type="button"
            onClick={() => setAba('fim')}
            className="inline-flex min-h-[24px] items-center rounded-full border border-fio px-4 py-2 text-xs font-semibold text-cinza transition-colors hover:bg-white/5 hover:text-magenta-texto"
          >
            Encerrar
          </button>
        </div>
        {feito ? (
          <p role="status" className="text-xs font-semibold leading-relaxed text-[#4ADE80]">
            <span aria-hidden className="mr-1.5">●</span>
            {feito.mensagem}
          </p>
        ) : null}
      </div>
    );
  }

  if (aba === 'reajuste') {
    return (
      <form action={aReajuste} className="space-y-3 rounded-xl border border-fio bg-white/[0.02] p-4">
        <input type="hidden" name="id" value={contratoId} />

        <p className="text-xs leading-relaxed text-cinza">
          O contrato atual é encerrado na véspera e um novo começa com o valor novo, mantendo o histórico de meses anteriores intacto.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={rotuloCss}>Novo valor mensal *</label>
            <input
              name="fee_mensal"
              required
              inputMode="decimal"
              defaultValue={String(feeAtual)}
              className={`mt-2 ${campo}`}
            />
          </div>
          <div>
            <label className={rotuloCss}>A partir de *</label>
            <input
              name="a_partir_de"
              type="date"
              required
              defaultValue={hojeIsoBR()}
              className={`mt-2 ${campo}`}
            />
          </div>
        </div>

        <input name="motivo" placeholder="Motivo, opcional" className={campo} />

        <Aviso r={rReajuste} />

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pReajuste}
            className="rounded-full bg-magenta px-5 py-2.5 text-xs font-semibold text-branco transition-colors hover:bg-magenta-forte disabled:opacity-60"
          >
            {pReajuste ? 'Salvando...' : 'Confirmar reajuste'}
          </button>
          <button
            type="button"
            onClick={() => setAba(null)}
            className="rounded-full border border-fio px-4 py-2.5 text-xs text-neve transition-colors hover:bg-white/5"
          >
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  return (
    <form action={aFim} className="space-y-3 rounded-xl border border-fio bg-white/[0.02] p-4">
      <input type="hidden" name="id" value={contratoId} />

      <p className="text-xs leading-relaxed text-cinza">
        Encerrar não apaga o histórico: as cobranças já emitidas continuam salvas nos meses anteriores.
      </p>

      <div>
        <label className={rotuloCss}>Último dia *</label>
        <input name="fim" type="date" required className={`mt-2 ${campo}`} />
      </div>

      <input name="motivo" placeholder="Motivo, opcional" className={campo} />

      <Aviso r={rFim} />

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pFim}
          className="rounded-full bg-magenta px-5 py-2.5 text-xs font-semibold text-branco transition-colors hover:bg-magenta-forte disabled:opacity-60"
        >
          {pFim ? 'Encerrando...' : 'Confirmar encerramento'}
        </button>
        <button
          type="button"
          onClick={() => setAba(null)}
          className="rounded-full border border-fio px-4 py-2.5 text-xs text-neve transition-colors hover:bg-white/5"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

/* ================================================================== */
/* Cobrança automática                                                */
/* ================================================================== */

function AutomaticoDoContrato({
  contratoId,
  ligada,
  diaVencimento,
}: {
  contratoId: string;
  ligada: boolean;
  diaVencimento: number;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [rLigar, aLigar, pLigar] = useActionState<Resultado | null, FormData>(
    ligarAutomatico,
    null,
  );
  const [rDesligar, aDesligar, pDesligar] = useActionState<Resultado | null, FormData>(
    desligarAutomatico,
    null,
  );

  const resposta = rLigar ?? rDesligar;
  const [visto, setVisto] = useState(resposta);
  if (resposta !== visto) {
    setVisto(resposta);
    if (resposta?.ok) setConfirmando(false);
  }

  const feito = resposta?.ok ? resposta : null;

  if (ligada) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span
          className="inline-flex min-h-[24px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold"
          style={{
            borderColor: 'rgba(5,150,105,0.35)',
            background: 'rgba(5,150,105,0.1)',
            color: '#059669',
          }}
        >
          <span aria-hidden>●</span>
          Cobra no Asaas todo dia {diaVencimento}
        </span>
        <form action={aDesligar} className="inline">
          <input type="hidden" name="contrato_id" value={contratoId} />
          <button
            type="submit"
            disabled={pDesligar}
            className="inline-flex min-h-[24px] items-center rounded-full border border-fio px-4 py-2 text-xs text-cinza transition-colors hover:bg-white/5 hover:text-magenta-texto disabled:opacity-60"
          >
            {pDesligar ? 'Desligando...' : 'Desligar'}
          </button>
        </form>
        {rDesligar && !rDesligar.ok ? (
          <span role="status" className="text-xs font-semibold text-magenta-texto">
            {rDesligar.mensagem}
          </span>
        ) : null}
        <Confirmado r={feito} />
      </div>
    );
  }

  if (confirmando) {
    return (
      <form
        action={aLigar}
        className="w-full space-y-2.5 rounded-xl border border-fio bg-white/[0.02] p-4"
      >
        <input type="hidden" name="contrato_id" value={contratoId} />
        <p className="text-xs leading-relaxed text-cinza">
          O Asaas passa a emitir a cobrança todo mês, no dia {diaVencimento}. Requer Asaas conectado e cliente com CPF/CNPJ cadastrado.
        </p>
        {rLigar && !rLigar.ok ? (
          <p role="status" className="text-xs font-semibold leading-relaxed text-magenta-texto">
            <span aria-hidden className="mr-1.5">■</span>
            {rLigar.mensagem}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={pLigar}
            className="rounded-full bg-magenta px-5 py-2.5 text-xs font-semibold text-branco transition-colors hover:bg-magenta-forte disabled:opacity-60"
          >
            {pLigar ? 'Ligando...' : 'Ligar cobrança automática'}
          </button>
          <button
            type="button"
            onClick={() => setConfirmando(false)}
            className="rounded-full border border-fio px-4 py-2.5 text-xs text-neve transition-colors hover:bg-white/5"
          >
            Agora não
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        className="inline-flex min-h-[24px] items-center rounded-full border border-fio px-4 py-2 text-xs font-semibold text-neve transition-colors hover:bg-white/5"
      >
        Cobrar pelo Asaas
      </button>
      <Confirmado r={feito} />
    </div>
  );
}
