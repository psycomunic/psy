'use client';

import { useEffect, useState } from 'react';
import type { PrintAuditoria, RoteiroUgc } from '@/dados/diagnostico-apex';

/* ================================================================== */
/* 1. Galeria Interativa de Prints Reais da Auditoria + Zoom          */
/* ================================================================== */

export function GaleriaPrintsAuditoria({ prints }: { prints: PrintAuditoria[] }) {
  const [ativo, setAtivo] = useState(0);
  const [zoomAberto, setZoomAberto] = useState(false);

  const item = prints[ativo] ?? prints[0];

  useEffect(() => {
    if (!zoomAberto) return;
    const aoEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomAberto(false);
    };
    window.addEventListener('keydown', aoEsc);
    return () => window.removeEventListener('keydown', aoEsc);
  }, [zoomAberto]);

  return (
    <div className="space-y-4">
      {/* Seletor de telas auditadas */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Prints da auditoria">
        {prints.map((p, idx) => {
          const selecionado = idx === ativo;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={selecionado}
              onClick={() => setAtivo(idx)}
              className={
                'min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors ' +
                (selecionado
                  ? 'border-magenta bg-magenta text-branco'
                  : 'border-fio bg-white/[0.03] text-neve hover:border-white/25 hover:text-branco')
              }
            >
              {p.aba}
            </button>
          );
        })}
      </div>

      {/* Painel dividido: Print real com marcações + Diagnóstico objetivo */}
      <div className="cartao grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center">
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-white/12 bg-[#070F22]">
            {/* Barra de navegador simulada */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0B1730] px-3.5 py-2">
              <div className="flex items-center gap-1.5" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-magenta/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
              </div>
              <p className="truncate font-mono text-[0.68rem] text-cinza">{item.onde}</p>
              <button
                type="button"
                onClick={() => setZoomAberto(true)}
                className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[0.66rem] text-neve transition-colors hover:bg-white/15"
              >
                Ampliar
              </button>
            </div>

            {/* Imagem real capturada */}
            <button
              type="button"
              onClick={() => setZoomAberto(true)}
              aria-label={`Ampliar captura: ${item.titulo}`}
              className="group relative block w-full cursor-zoom-in bg-[#070F22] text-left"
            >
              <div
                className={
                  'relative mx-auto flex items-center justify-center overflow-hidden ' +
                  (item.aspecto === 'retrato' ? 'max-h-[380px] py-3' : 'max-h-[340px]')
                }
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.arquivo}
                  alt={item.titulo}
                  className={
                    'block select-none object-contain transition-transform duration-300 group-hover:scale-[1.015] ' +
                    (item.aspecto === 'retrato'
                      ? 'max-h-[356px] w-auto rounded-lg border border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.55)]'
                      : 'max-h-[340px] w-full')
                  }
                />

                {item.marcadores.map((m) => (
                  <span
                    key={m.numero}
                    style={{ left: `${m.x}%`, top: `${m.y}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-branco bg-magenta font-mono text-xs font-bold text-branco shadow-[0_6px_18px_rgba(228,21,95,0.85)]"
                  >
                    {m.numero}
                  </span>
                ))}
              </div>
            </button>
          </div>

          {/* Legendas dos pontos marcados no print */}
          <div className="flex flex-wrap gap-2">
            {item.marcadores.map((m) => (
              <span
                key={m.numero}
                className="inline-flex items-center gap-2 rounded-lg border border-magenta/30 bg-magenta/10 px-2.5 py-1 text-xs text-neve"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-magenta font-mono text-[0.65rem] font-bold text-branco">
                  {m.numero}
                </span>
                {m.legenda}
              </span>
            ))}
          </div>
        </div>

        {/* Leitura executiva do print */}
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full border border-magenta/40 bg-magenta/15 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-magenta-texto">
              {item.gravidade}
            </span>
            <span className="font-mono text-[0.7rem] text-cinza">Print real auditado</span>
          </div>

          <h3 className="font-display text-xl font-extrabold leading-snug tracking-[-0.025em] text-branco">
            {item.titulo}
          </h3>

          <div className="space-y-3 text-sm leading-relaxed">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-cinza">
                O que acontece hoje
              </p>
              <p className="mt-1 text-neve">{item.problema}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-magenta-texto">
                Impacto nas vendas
              </p>
              <p className="mt-1 text-neve">{item.impacto}</p>
            </div>

            <div className="rounded-xl border border-[#4ADE80]/30 bg-[#4ADE80]/[0.07] p-3.5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-[#4ADE80]">
                O que faremos na Semana 1
              </p>
              <p className="mt-1 text-branco">{item.correcao}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de zoom para ver o print em tela cheia */}
      {zoomAberto ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={item.titulo}
          onClick={() => setZoomAberto(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050B18]/90 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0B1730] p-4 sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <p className="font-display text-base font-bold text-branco">{item.titulo}</p>
              <button
                type="button"
                onClick={() => setZoomAberto(false)}
                className="min-h-[44px] rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-neve hover:bg-white/10"
              >
                Fechar
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.arquivo}
              alt={item.titulo}
              className="mx-auto max-h-[75dvh] w-auto rounded-xl border border-white/10 object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ================================================================== */
/* 2. Exemplo Visual: Nova Vitrine Instagram + Partnership Ad (UAU)   */
/* ================================================================== */

export function ExemploVitrineEAnuncio() {
  const destaques = ['Como Funciona', 'Nutri CRN', 'Unboxings', 'Kits Prontos', 'Blumenau'];

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Mockup A: Perfil @apex_nutritionbr reestruturado */}
      <div className="cartao flex flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full border border-[#4ADE80]/35 bg-[#4ADE80]/10 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-[#4ADE80]">
              Exemplo prático 01 · Vitrine de confiança
            </span>
            <span className="font-mono text-[0.7rem] text-cinza">@apex_nutritionbr</span>
          </div>

          <h3 className="mt-3 font-display text-lg font-bold text-branco">
            Como estruturaremos o perfil antes de escalar verba
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-cinza">
            Quem clica no anúncio confere o perfil em 5 segundos. Saem os vídeos de Protein Maxxing e entra uma vitrine 100% focada em autoridade nutricional e prova real.
          </p>

          {/* Moldura de perfil Instagram */}
          <div className="mt-4 rounded-2xl border border-white/12 bg-[#081126] p-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 flex-none items-center justify-center rounded-full border-2 border-[#4ADE80] bg-[#102418] font-display text-sm font-extrabold text-[#4ADE80]">
                APEX
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-branco">
                  Apex Nutrition · Box por Nutricionista
                </p>
                <p className="mt-0.5 text-xs text-neve">
                  Prescrição gratuita por Nutri (CRN) · Pague só pelos itens
                </p>
                <p className="mt-0.5 text-xs text-[#4ADE80]">
                  Entrega grátis em Blumenau · Envio para todo o Brasil
                </p>
              </div>
            </div>

            {/* 5 Destaques estratégicos */}
            <div className="mt-4 grid grid-cols-5 gap-2 border-y border-white/10 py-3 text-center">
              {destaques.map((d, i) => (
                <div key={d} className="min-w-0">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#4ADE80]/45 bg-[#4ADE80]/10 font-mono text-[0.68rem] font-bold text-[#4ADE80]">
                    0{i + 1}
                  </div>
                  <p className="mt-1.5 truncate text-[0.65rem] text-neve">{d}</p>
                </div>
              ))}
            </div>

            {/* Grade de 3 posts fixados */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-white/10 bg-[#0F1F3D] p-2.5">
                <span className="font-mono text-[0.6rem] uppercase text-magenta-texto">Fixado 01</span>
                <p className="mt-1 text-[0.7rem] font-semibold leading-snug text-branco">
                  Como funciona a Box prescrita por Nutri
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0F1F3D] p-2.5">
                <span className="font-mono text-[0.6rem] uppercase text-[#4ADE80]">Fixado 02</span>
                <p className="mt-1 text-[0.7rem] font-semibold leading-snug text-branco">
                  Unboxing real: o que vem na etiqueta
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0F1F3D] p-2.5">
                <span className="font-mono text-[0.6rem] uppercase text-neve">Fixado 03</span>
                <p className="mt-1 text-[0.7rem] font-semibold leading-snug text-branco">
                  Os 4 Kits Prontos com desconto real
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mockup B: Partnership Ad (Whitelisting / Collab estilo UAU Box) */}
      <div className="cartao flex flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full border border-magenta/40 bg-magenta/15 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-magenta-texto">
              Exemplo prático 02 · Anúncio em Parceria
            </span>
            <span className="font-mono text-[0.7rem] text-cinza">Modelo UAU Box</span>
          </div>

          <h3 className="mt-3 font-display text-lg font-bold text-branco">
            Anúncio rodando pelo perfil do criador + Apex em Collab
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-cinza">
            Em vez de anunciar só por uma conta de 67 seguidores, usamos Partnership Ads: o anúncio aparece com o rosto e o nome do influenciador ou nutricionista, emprestando confiança instantânea.
          </p>

          {/* Simulação de Reel Patrocinado */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-[#13264E] via-[#0B1730] to-[#081022]">
            {/* Topo do anúncio */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex -space-x-2" aria-hidden>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#0B1730] bg-magenta font-mono text-[0.65rem] font-bold text-branco">
                    CR
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#0B1730] bg-[#1D4E2B] font-mono text-[0.65rem] font-bold text-[#4ADE80]">
                    AP
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-branco">
                    criador_fitness e apex_nutritionbr
                  </p>
                  <p className="text-[0.66rem] text-cinza">Patrocinado · Parceria paga</p>
                </div>
              </div>
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[0.64rem] text-neve">
                Reels 9:16
              </span>
            </div>

            {/* Corpo visual do criativo UGC */}
            <div className="space-y-3 px-4 py-4">
              <div className="inline-block rounded-lg bg-branco px-3 py-1.5 text-xs font-extrabold text-[#0B1730]">
                “Parei de comprar suplemento errado no escuro”
              </div>

              <div className="rounded-xl border border-white/12 bg-white/[0.04] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-[#4ADE80]">
                    Cena de Unboxing · Caixa nominal
                  </p>
                  <span className="rounded bg-[#4ADE80]/15 px-2 py-0.5 font-mono text-[0.65rem] font-semibold text-[#4ADE80]">
                    Cupom 10% OFF
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-neve">
                  Criador abre a caixa branca da Apex com seu nome na etiqueta, mostra o protocolo prescrito gratuitamente pelo nutricionista (CRN) e explica que só pagou pelos potes escolhidos.
                </p>
              </div>

              {/* Barra nativa de CTA do Meta Ads */}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-magenta px-4 py-3 text-branco">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">Montar minha Box com Nutricionista</p>
                  <p className="truncate text-[0.68rem] text-white/85">
                    Avaliação gratuita · Entrega grátis Blumenau
                  </p>
                </div>
                <span aria-hidden className="font-mono text-sm font-bold">
                  →
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 3. Estúdio Interativo de Roteiros UGC (3 Ângulos Validados)        */
/* ================================================================== */

export function SeletorRoteirosUgc({ roteiros }: { roteiros: RoteiroUgc[] }) {
  const [indice, setIndice] = useState(0);
  const r = roteiros[indice] ?? roteiros[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Roteiros de UGC">
        {roteiros.map((item, idx) => {
          const ativo = idx === indice;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={ativo}
              onClick={() => setIndice(idx)}
              className={
                'min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors ' +
                (ativo
                  ? 'border-magenta bg-magenta text-branco'
                  : 'border-fio bg-white/[0.03] text-neve hover:border-white/25 hover:text-branco')
              }
            >
              {item.aba}
            </button>
          );
        })}
      </div>

      <div className="cartao space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-fio pb-4">
          <div className="min-w-0">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.15em] text-magenta-texto">
              {r.perfilCriador}
            </p>
            <h3 className="mt-1.5 font-display text-xl font-extrabold tracking-[-0.025em] text-branco">
              {r.titulo}
            </h3>
          </div>
          <span className="rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs text-neve">
            Meta: <strong className="text-branco">{r.objetivo}</strong>
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {r.etapas.map((e) => (
            <div
              key={e.tempo}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#091328] p-4"
            >
              <div>
                <p className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-[#4ADE80]">
                  {e.tempo}
                </p>
                <p className="mt-1 text-xs font-bold text-branco">{e.bloco}</p>
                <p className="mt-2 text-xs leading-relaxed text-neve">{e.fala}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-magenta/30 bg-magenta/10 px-4 py-3 text-xs text-neve">
          <span>
            <strong className="text-branco">Entregável combinado com o parceiro:</strong> {r.entregavel}
          </span>
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-magenta-texto">
            Sem cachê fixo alto: Box + Cupom + Comissão
          </span>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/* 4. Exemplo Prático: Funil Destravado + Conversas de WhatsApp       */
/* ================================================================== */

export function ExemploFunilEWhatsapp() {
  const [abaZap, setAbaZap] = useState<'fechamento' | 'dia23'>('fechamento');

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      {/* Coluna esquerda: Antes vs Depois do rastreamento e conversão */}
      <div className="cartao space-y-4 p-5 sm:p-6">
        <span className="inline-block rounded-full border border-[#4ADE80]/35 bg-[#4ADE80]/10 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-[#4ADE80]">
          Exemplo prático 03 · Engenharia de conversão
        </span>

        <h3 className="font-display text-lg font-bold text-branco">
          Do clique no anúncio até a recompra mensal
        </h3>

        <ol className="space-y-3 text-xs leading-relaxed">
          <li className="rounded-xl border border-white/10 bg-[#091328] p-3.5">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-magenta-texto">
              Passo 01 · Pixel e API de Conversões ativos
            </p>
            <p className="mt-1 text-neve">
              Desbloqueamos as rotas <code className="text-branco">/box/montar</code> e{' '}
              <code className="text-branco">/conta</code> para registrar abertura da anamnese, cadastro de WhatsApp e pedido pago por criativo e por influenciador.
            </p>
          </li>

          <li className="rounded-xl border border-white/10 bg-[#091328] p-3.5">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-[#4ADE80]">
              Passo 02 · Duas pistas de venda sem atrito
            </p>
            <p className="mt-1 text-neve">
              Quem já sabe o que quer compra os <strong className="text-branco">4 Kits Prontos</strong> na hora com desconto real. Quem quer curadoria responde a anamnese capturando o WhatsApp logo no início.
            </p>
          </li>

          <li className="rounded-xl border border-white/10 bg-[#091328] p-3.5">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-branco">
              Passo 03 · Fechamento no mesmo dia + Ciclo Dia 23
            </p>
            <p className="mt-1 text-neve">
              Implantamos scripts prontos para a equipe fechar a proposta do nutricionista no mesmo dia e reativar o cliente aos 23 dias, antes do pote acabar.
            </p>
          </li>
        </ol>
      </div>

      {/* Coluna direita: Simulação real de WhatsApp */}
      <div className="cartao flex flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-base font-bold text-branco">
              Scripts comerciais que implantaremos no WhatsApp
            </p>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setAbaZap('fechamento')}
                className={
                  'min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
                  (abaZap === 'fechamento'
                    ? 'border-[#4ADE80] bg-[#4ADE80]/15 text-[#4ADE80]'
                    : 'border-fio text-cinza hover:text-branco')
                }
              >
                Dia 01 · Fechar Box
              </button>
              <button
                type="button"
                onClick={() => setAbaZap('dia23')}
                className={
                  'min-h-[44px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ' +
                  (abaZap === 'dia23'
                    ? 'border-[#4ADE80] bg-[#4ADE80]/15 text-[#4ADE80]'
                    : 'border-fio text-cinza hover:text-branco')
                }
              >
                Dia 23 · Recompra UAU
              </button>
            </div>
          </div>

          {/* Janela simulada de WhatsApp */}
          <div className="mt-4 space-y-3 rounded-2xl border border-white/12 bg-[#08141A] p-4 text-xs leading-relaxed">
            {abaZap === 'fechamento' ? (
              <>
                <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-white/10 bg-[#132630] p-3 text-neve">
                  <p className="font-mono text-[0.65rem] text-[#4ADE80]">
                    Apex Nutrition · Atendimento Consultivo
                  </p>
                  <p className="mt-1">
                    Oi, Lucas! O nutricionista Gabriel (CRN-10 8454) acabou de analisar sua anamnese para <strong className="text-branco">Hipertrofia + Sono</strong>.
                  </p>
                  <p className="mt-1.5">
                    Para sua rotina de treino às 19h, ele montou sua Box com: Creatina Pura 300g + Whey 3W + Magnésio Inositol (para recuperar sem atrapalhar o sono).
                  </p>
                </div>

                <div className="ml-auto max-w-[82%] rounded-2xl rounded-tr-sm bg-[#1A4731] p-3 text-branco">
                  Show! Gostei que já vem certinho pro horário que eu treino. Quanto fica?
                </div>

                <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-[#4ADE80]/30 bg-[#132630] p-3 text-neve">
                  <p>
                    A avaliação do nutri já é cortesia nossa. Com seu cupom de 1ª compra (<strong className="text-branco">10% OFF</strong>) + entrega grátis aqui em Blumenau, sua Box completa sai em até 6x ou com desconto no Pix. Segue seu link direto para aprovar e receber amanhã:
                  </p>
                  <p className="mt-1.5 font-mono text-[0.7rem] text-[#4ADE80]">
                    apexnutricao.com.br/conta · Proposta liberada
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-white/10 bg-[#132630] p-3 text-neve">
                  <p className="font-mono text-[0.65rem] text-[#4ADE80]">
                    Apex Nutrition · Acompanhamento Dia 23
                  </p>
                  <p className="mt-1">
                    Fala, Lucas! Hoje completa 23 dias da sua Box Apex e sua Creatina + Whey entram na última semana. Como foi sua disposição e recuperação nesse mês?
                  </p>
                </div>

                <div className="ml-auto max-w-[82%] rounded-2xl rounded-tr-sm bg-[#1A4731] p-3 text-branco">
                  Cara, curti demais! O sono melhorou muito e não fiquei um dia sem tomar.
                </div>

                <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-[#4ADE80]/30 bg-[#132630] p-3 text-neve">
                  <p>
                    Excelente! Para você não quebrar a constância da creatina, já deixei sua <strong className="text-branco">Box do Mês 2</strong> separada com prioridade de entrega. Quer manter o mesmo protocolo ou pedir algum ajuste pro nutri antes de eu gerar o Pix?
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        <p className="mt-3 text-[0.72rem] text-cinza">
          Suplemento acaba a cada 30 dias: essa régua transforma o custo de aquisição do 1º mês em lucro recorrente nos meses seguintes.
        </p>
      </div>
    </div>
  );
}
