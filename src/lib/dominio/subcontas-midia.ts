import type { CampanhaResumo, SaldoContaMidia } from '../dados/tipos.ts';
import type { LinhaMetrica } from '../ingestao/csv.ts';

/**
 * Múltiplas subcontas de anúncios dentro de um mesmo cliente (ex.: MY IPHONE
 * com uma conta Meta Ads separada para cada vendedor: Leonardo, Kaylane,
 * Thalita, Mandy, Raiane, etc.).
 *
 * Por que serializar em `integracao.identificador` quando há 2+ contas ou
 * rótulo de vendedor, mantendo string simples quando há 1 conta sem rótulo?
 *   1. Compatibilidade total com todas as lojas existentes e zero dependência
 *      de DDL manual em produção (`unique (conta_id, provedor)` continua intacta).
 *   2. A sincronização diária soma todas as subcontas do cliente ANTES de
 *      chamar `registrar_metricas` (`on conflict (conta_id, dia, canal)`),
 *      impedindo que a conta do vendedor B sobrescreva o gasto do vendedor A.
 */

export type SubcontaMidia = {
  /** ID limpo da conta (no Meta, apenas dígitos ou sem `act_`; no Google, `123-456-7890`). */
  id: string;
  /** Nome amigável do vendedor, filial ou subconta (ex.: "Kaylane", "Leonardo"). */
  rotulo: string | null;
  /** Permite pausar a sincronização de uma conta desativada sem apagá-la da lista. */
  ativa: boolean;
  /** Opcional: força usar uma credencial específica de `credencial_agencia`. */
  credencialId?: string | null;
};

export const PROVEDORES_MULTICONTA = ['meta_ads', 'google_ads'] as const;

export function aceitaMultiplasSubcontas(provedor: string): boolean {
  return (PROVEDORES_MULTICONTA as readonly string[]).includes(provedor);
}

/**
 * Normaliza o código da conta conforme o provedor.
 * No Meta Ads, remove `act_` e espaços sobrando, preservando os dígitos.
 */
export function normalizarCodigoSubconta(codigoBruto: string, provedor = 'meta_ads'): string {
  const limpo = codigoBruto.trim();
  if (!limpo) return '';

  if (provedor === 'meta_ads') {
    const semPrefixo = limpo.replace(/^act_/i, '').trim();
    const soDigitos = semPrefixo.replace(/[^\d]/g, '');
    return soDigitos.length >= 5 ? soDigitos : semPrefixo;
  }

  if (provedor === 'google_ads') {
    const digitos = limpo.replace(/[^\d]/g, '');
    if (digitos.length === 10) {
      return `${digitos.slice(0, 3)}-${digitos.slice(3, 6)}-${digitos.slice(6)}`;
    }
    return limpo;
  }

  return limpo;
}

export function formatarCodigoExibicao(id: string, provedor = 'meta_ads'): string {
  if (provedor === 'meta_ads') {
    return id.startsWith('act_') ? id : `act_${id}`;
  }
  return id;
}

/**
 * Lê `integracao.identificador` e devolve sempre uma lista padronizada de subcontas.
 * Aceita tanto o formato legado (`"1223542115244277"` ou `"act_123"`) quanto
 * o array JSON estruturado (`[{"id":"...","rotulo":"Kaylane","ativa":true}]`).
 */
export function lerSubcontasDeIdentificador(
  identificador: string | null | undefined,
  provedor = 'meta_ads',
): SubcontaMidia[] {
  const bruto = (identificador ?? '').trim();
  if (!bruto) return [];

  if (!aceitaMultiplasSubcontas(provedor)) {
    return [{ id: bruto, rotulo: null, ativa: true, credencialId: null }];
  }

  if (bruto.startsWith('[')) {
    try {
      const parsed = JSON.parse(bruto);
      if (Array.isArray(parsed)) {
        const vistas = new Set<string>();
        const saida: SubcontaMidia[] = [];
        for (const item of parsed) {
          if (!item || typeof item !== 'object') continue;
          const id = normalizarCodigoSubconta(String((item as { id?: unknown }).id ?? ''), provedor);
          if (!id || vistas.has(id)) continue;
          vistas.add(id);

          const rotBruto = (item as { rotulo?: unknown }).rotulo;
          const rotulo =
            typeof rotBruto === 'string' && rotBruto.trim().length > 0 ? rotBruto.trim() : null;
          const ativa = (item as { ativa?: unknown }).ativa !== false;
          const credBruta = (item as { credencialId?: unknown }).credencialId;
          const credencialId =
            typeof credBruta === 'string' && credBruta.trim().length > 0 ? credBruta.trim() : null;

          saida.push({ id, rotulo, ativa, credencialId });
        }
        if (saida.length > 0) return saida;
      }
    } catch {
      /* cai para leitura textual abaixo */
    }
  }

  /* Suporte também a separação simples por vírgula/ponto-e-vírgula/quebra de linha */
  if (/[\n;,]/.test(bruto)) {
    const lote = interpretarTextoEmLoteSubcontas(bruto, provedor);
    if (lote.length > 0) return lote;
  }

  const unico = normalizarCodigoSubconta(bruto, provedor);
  return unico ? [{ id: unico, rotulo: null, ativa: true, credencialId: null }] : [];
}

/**
 * Serializa a lista de subcontas de volta para `integracao.identificador`.
 * Se houver apenas 1 conta ativa sem rótulo nem credencial customizada,
 * grava o ID puro para manter o formato clássico em lojas de conta única.
 */
export function serializarSubcontasParaIdentificador(
  subcontas: SubcontaMidia[],
  provedor = 'meta_ads',
): string {
  const vistas = new Set<string>();
  const limpas: SubcontaMidia[] = [];

  for (const s of subcontas) {
    const id = aceitaMultiplasSubcontas(provedor)
      ? normalizarCodigoSubconta(s.id, provedor)
      : s.id.trim();
    if (!id || vistas.has(id)) continue;
    vistas.add(id);
    limpas.push({
      id,
      rotulo: s.rotulo?.trim() || null,
      ativa: s.ativa !== false,
      credencialId: s.credencialId?.trim() || null,
    });
  }

  if (limpas.length === 0) return '';

  if (
    limpas.length === 1 &&
    limpas[0].ativa &&
    !limpas[0].rotulo &&
    !limpas[0].credencialId
  ) {
    return limpas[0].id;
  }

  return JSON.stringify(
    limpas.map((s) => ({
      id: s.id,
      ...(s.rotulo ? { rotulo: s.rotulo } : {}),
      ativa: s.ativa,
      ...(s.credencialId ? { credencialId: s.credencialId } : {}),
    })),
  );
}

/**
 * Interpreta entrada livre em lote (uma conta por linha ou separadas por `;`),
 * reconhecendo formatos reais copiados do Gerenciador de Anúncios da Meta:
 *   - `Kaylane - act_1676619283`
 *   - `LEONARDO - 1607 (1327482910123)`
 *   - `act_1772681920 | Thalita`
 *   - `8540541234`
 */
export function interpretarTextoEmLoteSubcontas(
  texto: string,
  provedor = 'meta_ads',
): SubcontaMidia[] {
  const linhas = texto
    .split(/\r?\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);

  const vistas = new Set<string>();
  const saida: SubcontaMidia[] = [];

  for (const linha of linhas) {
    if (provedor === 'meta_ads') {
      /* Procura `act_123456...` ou um bloco de 7+ dígitos (ID real da conta Meta;
         ignora sufixos curtos de 3-4 dígitos como "LEONARDO - 1607") */
      const matchAct = linha.match(/act_(\d{5,24})/i);
      const todosNumeros = [...linha.matchAll(/\b(\d{6,24})\b/g)];
      const idExtraido =
        matchAct?.[1] ??
        (todosNumeros.length > 0 ? todosNumeros[todosNumeros.length - 1][1] : null);

      if (!idExtraido) {
        /* Caso o usuário tenha colado várias contas na mesma linha separadas por vírgula */
        if (linha.includes(',')) {
          for (const parte of linha.split(',')) {
            for (const sub of interpretarTextoEmLoteSubcontas(parte, provedor)) {
              if (!vistas.has(sub.id)) {
                vistas.add(sub.id);
                saida.push(sub);
              }
            }
          }
        }
        continue;
      }

      if (vistas.has(idExtraido)) continue;
      vistas.add(idExtraido);

      /* Remove o ID extraído e conectores laterais para sobrar o nome do vendedor */
      const trechoId = matchAct ? matchAct[0] : idExtraido;
      let resto = linha
        .replace(trechoId, ' ')
        .replace(/\(\s*\)/g, ' ')
        .replace(/^[\s\-:|–—•]+|[\s\-:|–—•]+$/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();

      if (/^act$/i.test(resto)) resto = '';

      saida.push({
        id: idExtraido,
        rotulo: resto.length > 0 ? resto : null,
        ativa: true,
        credencialId: null,
      });
      continue;
    }

    /* Google Ads (`123-456-7890` ou 10 dígitos) */
    const matchGoogle = linha.match(/(\d{3}-\d{3}-\d{4}|\b\d{10}\b)/);
    if (matchGoogle) {
      const idNorm = normalizarCodigoSubconta(matchGoogle[1], 'google_ads');
      if (vistas.has(idNorm)) continue;
      vistas.add(idNorm);

      const resto = linha
        .replace(matchGoogle[0], ' ')
        .replace(/\(\s*\)/g, ' ')
        .replace(/^[\s\-:|–—•]+|[\s\-:|–—•]+$/g, '')
        .trim();

      saida.push({
        id: idNorm,
        rotulo: resto.length > 0 ? resto : null,
        ativa: true,
        credencialId: null,
      });
    }
  }

  return saida;
}

/**
 * Mescla subcontas novas na lista já existente do cliente, atualizando o rótulo
 * se o mesmo ID for enviado novamente com nome preenchido.
 */
export function mesclarSubcontas(
  atuais: SubcontaMidia[],
  novas: SubcontaMidia[],
  provedor = 'meta_ads',
): SubcontaMidia[] {
  const mapa = new Map<string, SubcontaMidia>();
  for (const a of atuais) {
    const id = normalizarCodigoSubconta(a.id, provedor);
    if (!id) continue;
    mapa.set(id, { ...a, id });
  }

  for (const n of novas) {
    const id = normalizarCodigoSubconta(n.id, provedor);
    if (!id) continue;
    const existente = mapa.get(id);
    if (existente) {
      mapa.set(id, {
        id,
        rotulo: n.rotulo?.trim() || existente.rotulo,
        ativa: n.ativa !== false,
        credencialId: n.credencialId !== undefined ? n.credencialId : existente.credencialId,
      });
    } else {
      mapa.set(id, {
        id,
        rotulo: n.rotulo?.trim() || null,
        ativa: n.ativa !== false,
        credencialId: n.credencialId ?? null,
      });
    }
  }

  return [...mapa.values()];
}

/**
 * Texto curto e legível para cartões de status (evita mostrar JSON bruto na UI).
 */
export function resumirSubcontasParaExibicao(
  identificador: string | null | undefined,
  provedor = 'meta_ads',
): string {
  const lista = lerSubcontasDeIdentificador(identificador, provedor);
  if (lista.length === 0) return 'sem identificador';
  if (!aceitaMultiplasSubcontas(provedor)) return lista[0].id;

  if (lista.length === 1) {
    const unica = lista[0];
    const cod = formatarCodigoExibicao(unica.id, provedor);
    return unica.rotulo ? `${unica.rotulo} (${cod})` : cod;
  }

  const ativas = lista.filter((s) => s.ativa);
  const nomes = lista
    .slice(0, 4)
    .map((s) => s.rotulo || formatarCodigoExibicao(s.id, provedor))
    .join(', ');
  const sufixo = lista.length > 4 ? ` +${lista.length - 4}` : '';
  return `${ativas.length}/${lista.length} contas ativas: ${nomes}${sufixo}`;
}

/* ================================================================== */
/* Agregação diária e identificação por Vendedor / Subconta           */
/* ================================================================== */

/**
 * Soma métricas diárias de múltiplas contas de anúncio do mesmo cliente
 * por `(dia, canal)` antes de persistir em `metrica_diaria`.
 */
export function somarLinhasMetricasDiarias(linhas: LinhaMetrica[]): LinhaMetrica[] {
  const porChave = new Map<string, LinhaMetrica>();

  for (const l of linhas) {
    const canal = l.canal ?? 'meta';
    const chave = `${l.dia}|${canal}`;
    const acc = porChave.get(chave);

    if (!acc) {
      porChave.set(chave, { ...l, canal });
      continue;
    }

    acc.investimento = Number(((acc.investimento ?? 0) + (l.investimento ?? 0)).toFixed(2));
    acc.impressoes = (acc.impressoes ?? 0) + (l.impressoes ?? 0);
    acc.alcance = (acc.alcance ?? 0) + (l.alcance ?? 0);
    acc.cliques = (acc.cliques ?? 0) + (l.cliques ?? 0);
    acc.cliques_link = (acc.cliques_link ?? 0) + (l.cliques_link ?? 0);
    acc.visitas_pagina = (acc.visitas_pagina ?? 0) + (l.visitas_pagina ?? 0);
    acc.conversas = (acc.conversas ?? 0) + (l.conversas ?? 0);
    acc.leads_captados = (acc.leads_captados ?? 0) + (l.leads_captados ?? 0);
    acc.compras_atribuidas = (acc.compras_atribuidas ?? 0) + (l.compras_atribuidas ?? 0);
    acc.receita_atribuida = Number(
      ((acc.receita_atribuida ?? 0) + (l.receita_atribuida ?? 0)).toFixed(2),
    );
    acc.carrinhos = (acc.carrinhos ?? 0) + (l.carrinhos ?? 0);
    acc.checkouts = (acc.checkouts ?? 0) + (l.checkouts ?? 0);
    acc.engajamentos = (acc.engajamentos ?? 0) + (l.engajamentos ?? 0);
    acc.visualizacoes_video = (acc.visualizacoes_video ?? 0) + (l.visualizacoes_video ?? 0);
  }

  return [...porChave.values()].sort((a, b) => a.dia.localeCompare(b.dia));
}

const MARCADOR_ABRE = '⟦';
const MARCADOR_FECHA = '⟧';

/**
 * Marca o nome da campanha com o vendedor/subconta (ex.: `⟦Kaylane⟧ [MR GROW]...`)
 * quando o cliente possui múltiplas subcontas ou um rótulo explícito.
 */
export function prefixarCampanhaComSubconta(
  campanhaNome: string,
  rotuloSubconta: string | null | undefined,
): string {
  const nome = campanhaNome.trim();
  const rotulo = (rotuloSubconta ?? '').trim();
  if (!rotulo) return nome;

  const atual = extrairSubcontaDeCampanha(nome);
  if (atual.subconta && atual.subconta.toLowerCase() === rotulo.toLowerCase()) {
    return `${MARCADOR_ABRE}${rotulo}${MARCADOR_FECHA} ${atual.nomeLimpo}`;
  }
  return `${MARCADOR_ABRE}${rotulo}${MARCADOR_FECHA} ${atual.nomeLimpo}`;
}

export function extrairSubcontaDeCampanha(campanhaNome: string): {
  subconta: string | null;
  nomeLimpo: string;
} {
  const texto = campanhaNome.trim();
  if (texto.startsWith(MARCADOR_ABRE)) {
    const fim = texto.indexOf(MARCADOR_FECHA);
    if (fim > 1) {
      const subconta = texto.slice(1, fim).trim();
      const nomeLimpo = texto.slice(fim + 1).trim() || texto;
      return { subconta: subconta || null, nomeLimpo };
    }
  }
  return { subconta: null, nomeLimpo: texto };
}

export type ResumoPorSubconta = {
  subconta: string;
  campanhas: number;
  investimento: number;
  impressoes: number;
  cliquesLink: number;
  conversas: number;
  leadsCaptados: number;
  comprasAtribuidas: number;
  receitaAtribuida: number;
};

/**
 * Agrupa campanhas sincronizadas por Vendedor / Subconta para clientes multi-conta.
 * Só devolve linhas quando há campanhas identificadas com subconta.
 */
export function agruparCampanhasPorSubconta(
  campanhas: CampanhaResumo[],
): ResumoPorSubconta[] {
  const mapa = new Map<string, ResumoPorSubconta>();
  let identificadas = 0;

  for (const c of campanhas) {
    const { subconta } = extrairSubcontaDeCampanha(c.campanhaNome);
    if (!subconta) continue;
    identificadas++;

    const chave = subconta.toLowerCase();
    const acc = mapa.get(chave) ?? {
      subconta,
      campanhas: 0,
      investimento: 0,
      impressoes: 0,
      cliquesLink: 0,
      conversas: 0,
      leadsCaptados: 0,
      comprasAtribuidas: 0,
      receitaAtribuida: 0,
    };

    acc.campanhas += 1;
    acc.investimento = Number((acc.investimento + c.investimento).toFixed(2));
    acc.impressoes += c.impressoes;
    acc.cliquesLink += c.cliquesLink;
    acc.conversas += c.conversas;
    acc.leadsCaptados += c.leadsCaptados;
    acc.comprasAtribuidas += c.comprasAtribuidas;
    acc.receitaAtribuida = Number((acc.receitaAtribuida + c.receitaAtribuida).toFixed(2));

    mapa.set(chave, acc);
  }

  if (identificadas === 0) return [];

  return [...mapa.values()].sort(
    (a, b) => b.conversas + b.leadsCaptados - (a.conversas + a.leadsCaptados) || b.investimento - a.investimento,
  );
}

/**
 * Como `consultarSaldosMidia` já vem ordenado do saldo mais crítico (`zerado`)
 * para o mais tranquilo (`pos_pago`), preserva SEMPRE o primeiro (mais urgente)
 * por `contaId` e informa quantas contas Meta aquele cliente possui no total.
 */
export function mapaSaldoMaisUrgentePorConta(saldos: SaldoContaMidia[]): {
  principalPorConta: Map<string, SaldoContaMidia>;
  todosPorConta: Map<string, SaldoContaMidia[]>;
} {
  const principalPorConta = new Map<string, SaldoContaMidia>();
  const todosPorConta = new Map<string, SaldoContaMidia[]>();

  for (const s of saldos) {
    if (!principalPorConta.has(s.contaId)) {
      principalPorConta.set(s.contaId, s);
    }
    const lista = todosPorConta.get(s.contaId) ?? [];
    lista.push(s);
    todosPorConta.set(s.contaId, lista);
  }

  return { principalPorConta, todosPorConta };
}
