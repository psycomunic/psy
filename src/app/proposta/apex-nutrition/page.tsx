import type { Metadata } from 'next';
import { Deck } from '@/componentes/proposta/Deck';
import { Slide, Bloco } from '@/componentes/proposta/Slide';
import {
  GaleriaPrintsAuditoria,
  ExemploVitrineEAnuncio,
  SeletorRoteirosUgc,
  ExemploFunilEWhatsapp,
} from '@/componentes/proposta/ApresentacaoApex';
import { dadosDiagnosticoApex } from '@/dados/diagnostico-apex';
import { marca } from '@/conteudo/marca';
import { whatsapp } from '@/conteudo/navegacao';
import { urlAbsoluta } from '@/conteudo/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Diagnóstico & Proposta · Apex Nutrition',
  description:
    'Auditoria técnica do site e do Instagram, estratégia UAU Box adaptada para suplementação e plano de assessoria completa em influência, UGC e tráfego pago.',
  robots: { index: false, follow: false, nocache: true },
  openGraph: {
    type: 'article',
    locale: 'pt_BR',
    siteName: marca.nome,
    title: 'Diagnóstico & Proposta para Apex Nutrition',
    description:
      'Prints reais da auditoria, validação do modelo UAU Box e exemplos práticos do plano de crescimento.',
    url: urlAbsoluta('/proposta/apex-nutrition'),
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Diagnóstico & Proposta para Apex Nutrition',
    description:
      'Prints reais da auditoria, validação do modelo UAU Box e exemplos práticos do plano de crescimento.',
  },
};

export const viewport = {
  themeColor: '#101F3F',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover' as const,
};

const formatarData = (d: Date) =>
  d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

export default function PaginaPropostaApexNutrition() {
  const d = dadosDiagnosticoApex;
  const emitida = new Date(`${d.emitidaEm}T12:00:00-03:00`);
  const vencimento = new Date(emitida);
  vencimento.setDate(vencimento.getDate() + d.validadeDias);

  const linkAceiteWhatsapp = `https://wa.me/${whatsapp.numero}?text=${encodeURIComponent(
    'Olá! Vi a apresentação do Diagnóstico e Proposta da Apex Nutrition e quero alinhar o início da assessoria.',
  )}`;

  return (
    <Deck>
      {/* ---------------------------------------------------------- */}
      {/* Slide 01: Capa Executiva                                    */}
      {/* ---------------------------------------------------------- */}
      <Slide centrado>
        <div>
          <p className="flex items-center gap-3 font-mono uppercase tracking-[0.22em] text-magenta-texto [font-size:clamp(0.72rem,2.4vw,0.8rem)]">
            <span aria-hidden className="h-px w-8 flex-none bg-magenta sm:w-12" />
            Diagnóstico estratégico &amp; proposta comercial
          </p>

          <h1 className="mt-6 max-w-[14ch] font-display text-mostro font-extrabold tracking-[-0.04em]">
            {d.cliente}
          </h1>

          <p className="mt-4 font-mono text-xs uppercase tracking-[0.16em] text-[#4ADE80]">
            {d.dominio} · {d.instagram} · {d.cidade}
          </p>

          <p className="mt-6 max-w-[58ch] text-guia leading-relaxed text-neve">
            {d.resumoCapa}
          </p>

          <div className="mt-8 grid gap-3 sm:max-w-[680px] sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <p className="font-mono text-[0.66rem] uppercase tracking-[0.14em] text-magenta-texto">
                Parte 01
              </p>
              <p className="mt-1 text-xs font-semibold text-branco">
                4 prints reais do que trava as vendas hoje
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <p className="font-mono text-[0.66rem] uppercase tracking-[0.14em] text-[#4ADE80]">
                Parte 02
              </p>
              <p className="mt-1 text-xs font-semibold text-branco">
                Modelo UAU Box adaptado + exemplos visuais
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <p className="font-mono text-[0.66rem] uppercase tracking-[0.14em] text-neve">
                Parte 03
              </p>
              <p className="mt-1 text-xs font-semibold text-branco">
                Assessoria completa de 90 dias + investimento
              </p>
            </div>
          </div>

          <dl className="mt-9 flex flex-wrap gap-x-12 gap-y-5 border-t border-fio pt-6">
            <div>
              <dt className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-cinza">
                Emitida em
              </dt>
              <dd className="mt-1.5 text-sm text-neve">{formatarData(emitida)}</dd>
            </div>
            <div>
              <dt className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-cinza">
                Válida até
              </dt>
              <dd className="mt-1.5 text-sm text-neve">{formatarData(vencimento)}</dd>
            </div>
            <div>
              <dt className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-cinza">
                Preparada por
              </dt>
              <dd className="mt-1.5 text-sm text-neve">{marca.nome}</dd>
            </div>
          </dl>
        </div>
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 02: Galeria Interativa de Prints Reais da Auditoria   */}
      {/* ---------------------------------------------------------- */}
      <Slide
        rotulo="Auditoria visual · Prints reais"
        titulo={
          <>
            O que encontramos <span className="text-magenta-texto">hoje no ar.</span>
          </>
        }
        apoio="Clique nas 4 abas abaixo (e em Ampliar) para ver os prints reais capturados no celular, no computador e no Instagram antes de investirmos em mídia."
      >
        <GaleriaPrintsAuditoria prints={d.prints} />
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 03: Raio-X dos 3 Vazamentos Invisíveis de Receita     */}
      {/* ---------------------------------------------------------- */}
      <Slide
        rotulo="Diagnóstico técnico e comercial"
        titulo={
          <>
            Por que anunciar sem corrigir isso <span className="text-magenta-texto">queima verba.</span>
          </>
        }
        apoio="A proposta de valor da Apex (Box prescrita gratuitamente por nutricionista com CRN) é excelente, mas três travas técnicas impedem a conversão de público frio hoje."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Bloco destaque className="flex flex-col justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-magenta/20 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-magenta-texto">
                01 · Rastreamento cego
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-branco">
                Pixel desligado na montagem da Box
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neve">
                O site carrega o Meta Pixel (<code className="text-branco">1468758344687760</code>) e o GA4 na capa, mas o código bloqueia ambos ao entrar em <code className="text-branco">/box/montar</code> e <code className="text-branco">/conta</code>.
              </p>
            </div>
            <p className="border-t border-white/10 pt-3 text-xs text-cinza">
              Sem esse ajuste, o Gerenciador de Anúncios marca zero leads e zero compras da Box personalizada.
            </p>
          </Bloco>

          <Bloco className="flex flex-col justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-white/10 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-[#4ADE80]">
                02 · Oferta e catálogo
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-branco">
                Kits com desconto 0% e atrito de 13 telas
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neve">
                Em <code className="text-branco">/kits</code>, o Kit Apex Sleep mostra desconto de 0% e sai mais caro no Pix (R$ 204,63) do que comprar separado (R$ 200,18), e o quiz leva 13 etapas sem pedir WhatsApp logo no começo.
              </p>
            </div>
            <p className="border-t border-white/10 pt-3 text-xs text-cinza">
              Ajustaremos a ancoragem real dos 4 Kits e capturaremos o contato no início para fechar rápido no WhatsApp.
            </p>
          </Bloco>

          <Bloco className="flex flex-col justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-white/10 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-neve">
                03 · Confiança social
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-branco">
                Duas marcas no mesmo perfil e zero reviews
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-neve">
                Com 67 seguidores, zero Destaques e 3 vídeos de <strong className="text-branco">Protein Maxxing</strong> no feed (além dos links antigos de TikTok e Reclame Aqui no rodapé), o visitante frio hesita antes de pagar.
              </p>
            </div>
            <p className="border-t border-white/10 pt-3 text-xs text-cinza">
              Resolveremos isso unificando a identidade e usando o rosto e o perfil de influenciadores e nutricionistas nos anúncios.
            </p>
          </Bloco>
        </div>
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 04: Estratégia UAU Box Adaptada para Suplementação    */}
      {/* ---------------------------------------------------------- */}
      <Slide
        rotulo="Estratégia validada · Referência UAU Box"
        titulo={
          <>
            A engrenagem da <span className="text-magenta-texto">UAU Box</span> aplicada à nutrição.
          </>
        }
        apoio="A UAU Box provou que caixas personalizadas escalam muito mais rápido quando microinfluenciadores geram vídeos reais de abertura (UGC) para alimentar o tráfego pago. Adaptamos cada peça para a realidade de suplementos."
      >
        <div className="grid gap-3.5 sm:grid-cols-2">
          {d.comparativoUauBox.map((linha) => (
            <Bloco key={linha.eixo} className="space-y-3">
              <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-magenta-texto">
                {linha.eixo}
              </p>
              <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <p className="font-mono text-[0.64rem] uppercase tracking-[0.12em] text-cinza">
                  Como a UAU Box faz (Beleza)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-cinza">{linha.uauBox}</p>
              </div>
              <div className="rounded-xl border border-[#4ADE80]/30 bg-[#4ADE80]/[0.07] p-3">
                <p className="font-mono text-[0.64rem] uppercase tracking-[0.12em] text-[#4ADE80]">
                  Como faremos na Apex Nutrition
                </p>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-branco">
                  {linha.apex}
                </p>
              </div>
            </Bloco>
          ))}
        </div>
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 05: Exemplos Visuais · Vitrine + Partnership Ad       */}
      {/* ---------------------------------------------------------- */}
      <Slide
        rotulo="Exemplos práticos · Posicionamento e Anúncios"
        titulo={
          <>
            Como ficará na tela <span className="text-magenta-texto">do seu cliente.</span>
          </>
        }
        apoio="Veja o antes e depois prático: reestruturação da vitrine @apex_nutritionbr e modelo exato de Anúncio em Parceria (Collab) rodando com influenciadores e nutricionistas."
      >
        <ExemploVitrineEAnuncio />
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 06: Exemplos Práticos · 3 Roteiros Reais de UGC       */}
      {/* ---------------------------------------------------------- */}
      <Slide
        rotulo="Exemplos práticos · Conteúdo de influência que vende"
        titulo={
          <>
            Os 3 roteiros que o <span className="text-magenta-texto">Apex Squad</span> vai gravar.
          </>
        }
        apoio="Não enviamos produto para o influenciador postar um agradecimento solto nos Stories. Entregamos roteiro estruturado de 30 segundos pensado para virar anúncio campeão no tráfego pago."
      >
        <SeletorRoteirosUgc roteiros={d.roteiros} />
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 07: Exemplo Prático · Funil + Scripts de WhatsApp     */}
      {/* ---------------------------------------------------------- */}
      <Slide
        rotulo="Exemplos práticos · Fechamento e Recorrência"
        titulo={
          <>
            Convertendo no <span className="text-magenta-texto">Dia 01</span> e renovando no{' '}
            <span className="text-magenta-texto">Dia 23.</span>
          </>
        }
        apoio="Alterne entre as duas abas ao lado para ver os scripts reais que implantaremos no WhatsApp da Apex para não deixar nenhuma anamnese esfriar e garantir a recompra mensal."
      >
        <ExemploFunilEWhatsapp />
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 08: Arquitetura de Tráfego Pago + Plano de 90 Dias    */}
      {/* ---------------------------------------------------------- */}
      <Slide
        rotulo="Tráfego pago + Cronograma de 90 dias"
        titulo={
          <>
            Onde entra cada real <span className="text-magenta-texto">e em que ordem.</span>
          </>
        }
        apoio="Distribuímos a verba de mídia em 3 camadas complementares e executamos a evolução da conta em fases claras de 90 dias."
      >
        <div className="space-y-5">
          <div className="grid gap-3.5 md:grid-cols-3">
            {d.camadasTrafego.map((c) => (
              <Bloco key={c.camada} className="flex flex-col justify-between gap-3">
                <div>
                  <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-magenta-texto">
                    {c.camada}
                  </p>
                  <h3 className="mt-2 font-display text-base font-bold text-branco">{c.nome}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-neve">{c.detalhe}</p>
                </div>
                <p className="border-t border-white/10 pt-2.5 text-xs font-semibold text-[#4ADE80]">
                  Objetivo: {c.meta}
                </p>
              </Bloco>
            ))}
          </div>

          <div className="grid gap-3.5 md:grid-cols-3">
            {d.cronograma90Dias.map((f) => (
              <div
                key={f.fase}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
              >
                <span className="font-mono text-[0.68rem] uppercase tracking-[0.14em] text-[#4ADE80]">
                  {f.fase}
                </span>
                <h4 className="mt-1 font-display text-sm font-bold text-branco">{f.titulo}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-cinza">{f.entrega}</p>
              </div>
            ))}
          </div>
        </div>
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 09: Escopo Completo da Assessoria                     */}
      {/* ---------------------------------------------------------- */}
      <Slide
        rotulo="Escopo completo da assessoria"
        titulo={
          <>
            Tudo o que faremos juntos para <span className="text-magenta-texto">fazer acontecer.</span>
          </>
        }
        apoio="Você não contrata apenas subida de campanha: recebe toda a assessoria de rastreamento, oferta, operação de influenciadores, roteiros UGC, tráfego pago e scripts comerciais."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {d.escopoAssessoria.map((bloco) => (
            <Bloco key={bloco.frente} className="h-full">
              <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-branco">
                {bloco.frente}
              </h3>
              <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-neve">
                {bloco.itens.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden className="flex-none font-bold text-[#4ADE80]">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Bloco>
          ))}
        </div>
      </Slide>

      {/* ---------------------------------------------------------- */}
      {/* Slide 10: Investimento (R$ 1.500/mês) & Aceite              */}
      {/* ---------------------------------------------------------- */}
      <Slide centrado>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
          <div>
            <p className="flex items-center gap-3 font-mono uppercase tracking-[0.22em] text-magenta-texto [font-size:clamp(0.72rem,2.4vw,0.8rem)]">
              <span aria-hidden className="h-px w-8 flex-none bg-magenta sm:w-12" />
              Investimento &amp; início imediato
            </p>

            <h2 className="mt-5 max-w-[15ch] font-display text-titulo font-extrabold tracking-[-0.035em]">
              Assessoria completa de <span className="text-magenta-texto">crescimento.</span>
            </h2>

            <p className="mt-4 max-w-[50ch] text-sm leading-relaxed text-neve sm:text-base">
              Inclui diagnóstico técnico de implantação, playbook e roteiros de influência no modelo UAU Box, gestão completa de tráfego pago (Meta Ads e Partnership Ads), scripts comerciais de WhatsApp e acompanhamento direto.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href={linkAceiteWhatsapp}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-magenta px-8 py-4 text-sm font-semibold text-branco shadow-[0_18px_50px_-18px_rgba(228,21,95,0.95)] transition-colors hover:bg-magenta-forte sm:w-auto"
              >
                Aprovar proposta e agendar Kick-off no WhatsApp
              </a>
            </div>

            <p className="mt-8 border-t border-fio pt-5 text-xs leading-relaxed text-cinza">
              Documento confidencial preparado exclusivamente para {d.cliente}. Condição válida até{' '}
              {formatarData(vencimento)}. © {emitida.getFullYear()} {marca.nome}.
            </p>
          </div>

          <div className="space-y-4">
            <Bloco destaque className="space-y-3">
              <p className="font-mono text-[0.72rem] uppercase tracking-[0.16em] text-magenta-texto">
                Fee mensal · {marca.nome}
              </p>
              <p className="tabular font-display text-4xl font-extrabold tracking-[-0.04em] text-branco sm:text-5xl">
                {d.feeMensal}
                <span className="ml-2 text-base font-normal text-cinza">/ mês</span>
              </p>
              <p className="text-xs leading-relaxed text-neve">
                Pagamento mensal via PIX, boleto ou cartão. Sem cobrança extra de taxa de setup pela orientação inicial de ajustes.
              </p>
            </Bloco>

            <Bloco className="space-y-2.5">
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-[#4ADE80]">
                Verba operacional recomendada (paga direto por vocês)
              </p>
              <ul className="space-y-2 text-xs leading-relaxed text-neve">
                <li>
                  <strong className="text-branco">Mídia Meta Ads sugerida no Mês 1:</strong> R$ 1.000 a R$ 1.500/mês (~R$ 35 a R$ 50/dia) direto no cartão/Pix da conta de anúncios da Apex.
                </li>
                <li>
                  <strong className="text-branco">Envio de Boxes (Seeding):</strong> 5 a 8 Boxes/mês para microinfluenciadores selecionados, com cupom comissionado e sem cachê fixo alto.
                </li>
              </ul>
            </Bloco>
          </div>
        </div>
      </Slide>
    </Deck>
  );
}
