import 'server-only';
import { clienteServico } from '@/lib/supabase/servico';
import { janela } from '@/lib/datas';
import { abrirSegredo } from './credenciais';
import { gravarMetricas } from './registrar';
import type { LinhaMetrica, LinhaCampanha } from './csv';
import {
  aceitaMultiplasSubcontas,
  lerSubcontasDeIdentificador,
  prefixarCampanhaComSubconta,
  somarLinhasMetricasDiarias,
  type SubcontaMidia,
} from '@/lib/dominio/subcontas-midia';
import * as meta from './fontes/meta';
import * as google from './fontes/google';
import * as hospedi from './fontes/hospedi';

/**
 * A rotina que puxa o dado das APIs.
 *
 * Suporta tanto clientes com 1 única conta de anúncios quanto operações
 * multi-conta / multi-vendedor (ex.: MY IPHONE com várias contas Meta Ads
 * independentes). Em clientes multi-conta, todas as subcontas ativas são
 * consultadas em série, suas métricas diárias são SOMADAS por dia/canal
 * antes da gravação idempotente em `metrica_diaria`, e cada campanha recebe
 * a identificação da subconta/vendedor em `metrica_campanha`.
 */

export type ResultadoDaFonte = {
  integracaoId: string;
  contaNome: string;
  provedor: string;
  ok: boolean;
  gravadas: number;
  mensagem: string;
};

const SELECT_FILA =
  'id, conta_id, provedor, identificador, janela_dias, ativa, ultima_sync_ok, segredo, credencial:credencial_id(id, rotulo, segredo, configuracao, ativa), conta:conta_id(nome, situacao)';

type CredencialLinha = {
  id: string;
  rotulo?: string;
  segredo: string | null;
  configuracao: Record<string, unknown>;
  ativa: boolean;
};

type Fila = {
  id: string;
  conta_id: string;
  provedor: string;
  identificador: string | null;
  janela_dias: number;
  ultima_sync_ok?: string | null;
  segredo: string | null;
  credencial: CredencialLinha | null;
  conta: { nome: string; situacao: string } | null;
};

function pegarAbertos(c: Record<string, unknown>): Record<string, string> {
  const fora: Record<string, string> = {};
  for (const k of ['client_id', 'login_customer_id', 'email']) {
    if (typeof c[k] === 'string' && c[k]) fora[k] = c[k] as string;
  }
  return fora;
}

function ordenarCredenciaisCandidatas(
  sub: SubcontaMidia,
  credPadrao: CredencialLinha | null,
  todasDoProvedor: CredencialLinha[],
): CredencialLinha[] {
  const vistas = new Set<string>();
  const ordem: CredencialLinha[] = [];

  const empilhar = (c: CredencialLinha | null | undefined) => {
    if (!c || !c.ativa || !c.segredo || vistas.has(c.id)) return;
    vistas.add(c.id);
    ordem.push(c);
  };

  if (sub.credencialId) {
    empilhar(todasDoProvedor.find((c) => c.id === sub.credencialId));
  }
  empilhar(credPadrao);
  for (const c of todasDoProvedor) {
    empilhar(c);
  }

  return ordem;
}

function erroDePermissaoOuAcesso(mensagem: string): boolean {
  return /\(#200\)|\(#100\)|\(#190\)|permission|not grant|access|autoriza/i.test(mensagem);
}

async function buscarSubcontaComFallback({
  provedor,
  sub,
  de,
  ate,
  candidatas,
}: {
  provedor: 'meta_ads' | 'google_ads';
  sub: SubcontaMidia;
  de: string;
  ate: string;
  candidatas: CredencialLinha[];
}): Promise<{ bruto: unknown; linhas: LinhaMetrica[]; campanhas: LinhaCampanha[] }> {
  if (candidatas.length === 0) {
    throw new Error(`A credencial da agência para ${provedor} não está configurada ou ativa.`);
  }

  let ultimoErro: Error | null = null;

  for (let idx = 0; idx < candidatas.length; idx++) {
    const cred = candidatas[idx];
    const segredo = abrirSegredo(cred.segredo!);
    const configuracao = cred.configuracao ?? {};

    try {
      if (provedor === 'meta_ads') {
        const bruto = await meta.buscar({
          segredo: segredo as unknown as meta.SegredoMeta,
          identificador: sub.id,
          de,
          ate,
        });
        return {
          bruto,
          linhas: meta.mapear(bruto),
          campanhas: meta.mapearCampanhas(bruto),
        };
      }

      const bruto = await google.buscarAds({
        segredo: {
          ...(segredo as unknown as google.SegredoGoogle),
          ...pegarAbertos(configuracao),
        },
        configuracao,
        identificador: sub.id,
        de,
        ate,
      });
      return {
        bruto,
        linhas: google.mapearAds(bruto),
        campanhas: google.mapearCampanhasAds(bruto),
      };
    } catch (e) {
      ultimoErro = e as Error;
      const podeTentarOutra = idx < candidatas.length - 1 && erroDePermissaoOuAcesso(ultimoErro.message);
      if (!podeTentarOutra) break;
    }
  }

  throw ultimoErro ?? new Error('Falha ao consultar a subconta de anúncios.');
}

async function buscarEMapear(
  f: Fila,
  de: string,
  ate: string,
  credenciaisPorProvedor: Map<string, CredencialLinha[]>,
): Promise<{
  bruto: unknown;
  linhas: LinhaMetrica[];
  campanhas: LinhaCampanha[];
  avisoParcial: string | null;
}> {
  if (!f.identificador) {
    throw new Error('Falta o identificador da conta nesta integração.');
  }

  if (aceitaMultiplasSubcontas(f.provedor)) {
    const provedorMulti = f.provedor as 'meta_ads' | 'google_ads';
    const todasSubcontas = lerSubcontasDeIdentificador(f.identificador, provedorMulti);
    const ativas = todasSubcontas.filter((s) => s.ativa);

    if (ativas.length === 0) {
      throw new Error('Todas as subcontas vinculadas estão pausadas.');
    }

    const credsDoProvedor = credenciaisPorProvedor.get(provedorMulti) ?? [];
    const usarTagSubconta = todasSubcontas.length > 1 || Boolean(ativas[0]?.rotulo);

    const todasLinhas: LinhaMetrica[] = [];
    const todasCampanhas: LinhaCampanha[] = [];
    const brutosPorSubconta: Record<string, unknown> = {};
    const falhas: string[] = [];
    let sucessos = 0;

    for (const sub of ativas) {
      const nomeSub = sub.rotulo || `Conta ${sub.id.slice(-4)}`;
      const candidatas = ordenarCredenciaisCandidatas(sub, f.credencial, credsDoProvedor);

      try {
        const res = await buscarSubcontaComFallback({
          provedor: provedorMulti,
          sub,
          de,
          ate,
          candidatas,
        });

        sucessos += 1;
        brutosPorSubconta[sub.id] = res.bruto;
        todasLinhas.push(...res.linhas);

        for (const camp of res.campanhas) {
          todasCampanhas.push({
            ...camp,
            campanha_nome: usarTagSubconta
              ? prefixarCampanhaComSubconta(camp.campanha_nome, nomeSub)
              : camp.campanha_nome,
          });
        }
      } catch (e) {
        falhas.push(`${nomeSub} (${sub.id}): ${(e as Error).message}`);
      }
    }

    if (sucessos === 0) {
      throw new Error(falhas.join(' | ') || 'Nenhuma subconta respondeu.');
    }

    const avisoParcial =
      falhas.length > 0
        ? `${sucessos}/${ativas.length} conta(s) sincronizadas. Falha em: ${falhas.join(' · ')}`
        : null;

    return {
      bruto: todasSubcontas.length === 1 ? brutosPorSubconta[ativas[0].id] : brutosPorSubconta,
      linhas: somarLinhasMetricasDiarias(todasLinhas),
      campanhas: todasCampanhas,
      avisoParcial,
    };
  }

  const cifrado = f.credencial?.segredo;
  if (!cifrado) {
    throw new Error('A credencial da agência para este provedor não está configurada.');
  }
  if (f.credencial && !f.credencial.ativa) {
    throw new Error('A credencial da agência está desligada.');
  }

  const segredo = abrirSegredo(cifrado);
  const configuracao = f.credencial?.configuracao ?? {};

  switch (f.provedor) {
    case 'ga4': {
      const bruto = await google.buscarGa4({
        segredo: { ...(segredo as unknown as google.SegredoGoogle), ...pegarAbertos(configuracao) },
        identificador: f.identificador,
        de,
        ate,
      });
      return { bruto, linhas: google.mapearGa4(bruto), campanhas: [], avisoParcial: null };
    }

    case 'hospedi': {
      const bruto = await hospedi.buscar({
        segredo: {
          ...(segredo as unknown as hospedi.SegredoHospedi),
          ...pegarAbertos(configuracao),
        },
        identificador: f.identificador,
        de,
        ate,
      });
      return {
        bruto,
        linhas: hospedi.mapear(bruto, de, ate),
        campanhas: [],
        avisoParcial: null,
      };
    }

    default:
      throw new Error(
        `Sem conector para "${f.provedor}". Esta fonte entra por planilha ou por /api/ingestao.`,
      );
  }
}

export async function sincronizarUma(
  f: Fila,
  periodoCustom?: { de: string; ate: string },
  credenciaisPorProvedor: Map<string, CredencialLinha[]> = new Map(),
): Promise<ResultadoDaFonte> {
  const contaNome = f.conta?.nome ?? 'loja';
  const diasPadrao = f.ultima_sync_ok ? (f.janela_dias ?? 7) : Math.max(f.janela_dias ?? 7, 90);
  const { de, ate } = periodoCustom ?? janela(diasPadrao);

  try {
    const { bruto, linhas, campanhas, avisoParcial } = await buscarEMapear(
      f,
      de,
      ate,
      credenciaisPorProvedor,
    );

    if (linhas.length === 0 && campanhas.length === 0) {
      const msgVazia = avisoParcial
        ? `${avisoParcial} · As contas acessíveis não tiveram gasto no período.`
        : 'A fonte respondeu, mas sem nenhuma linha no período.';
      await registrarFalha(f, de, ate, msgVazia);
      return {
        integracaoId: f.id,
        contaNome,
        provedor: f.provedor,
        ok: false,
        gravadas: 0,
        mensagem: avisoParcial ?? 'Resposta vazia no período.',
      };
    }

    const r = await gravarMetricas({
      contaId: f.conta_id,
      provedor: f.provedor,
      linhas,
      campanhas,
      origem: 'cron',
      bruto,
    });

    if (r.ok && avisoParcial) {
      const supabase = clienteServico();
      await supabase
        .from('integracao')
        .update({ ultimo_erro: avisoParcial })
        .eq('id', f.id);
    }

    return {
      integracaoId: f.id,
      contaNome,
      provedor: f.provedor,
      ok: r.ok,
      gravadas: r.gravadas,
      mensagem: avisoParcial ? `${r.mensagem} (${avisoParcial})` : r.mensagem,
    };
  } catch (e) {
    const msg = (e as Error).message;
    await registrarFalha(f, de, ate, msg);
    return {
      integracaoId: f.id,
      contaNome,
      provedor: f.provedor,
      ok: false,
      gravadas: 0,
      mensagem: msg,
    };
  }
}

async function registrarFalha(f: Fila, de: string, ate: string, erro: string) {
  const supabase = clienteServico();
  const agora = new Date().toISOString();

  await supabase.from('sincronizacao').insert({
    conta_id: f.conta_id,
    provedor: f.provedor,
    origem: 'cron',
    dia_de: de,
    dia_ate: ate,
    status: 'erro',
    linhas_lidas: 0,
    linhas_gravadas: 0,
    erro,
    terminou_em: agora,
  });

  await supabase
    .from('integracao')
    .update({ ultima_sync: agora, ultimo_erro: erro, erro_em: agora })
    .eq('id', f.id);
}

export async function sincronizar({
  contaId,
  integracaoId,
  de,
  ate,
}: {
  contaId?: string;
  integracaoId?: string;
  de?: string;
  ate?: string;
} = {}): Promise<ResultadoDaFonte[]> {
  const supabase = clienteServico();

  let consulta = supabase.from('integracao').select(SELECT_FILA).eq('ativa', true);
  if (contaId) consulta = consulta.eq('conta_id', contaId);
  if (integracaoId) consulta = consulta.eq('id', integracaoId);

  const [{ data, error }, { data: todasCreds }] = await Promise.all([
    consulta,
    supabase
      .from('credencial_agencia')
      .select('id, provedor, rotulo, segredo, configuracao, ativa')
      .eq('ativa', true)
      .not('segredo', 'is', null),
  ]);

  if (error) throw new Error(error.message);

  const credenciaisPorProvedor = new Map<string, CredencialLinha[]>();
  for (const c of todasCreds ?? []) {
    const prov = String(c.provedor ?? '');
    const lista = credenciaisPorProvedor.get(prov) ?? [];
    lista.push({
      id: c.id as string,
      rotulo: (c.rotulo as string) ?? undefined,
      segredo: (c.segredo as string) ?? null,
      configuracao: ((c.configuracao as Record<string, unknown>) ?? {}),
      ativa: Boolean(c.ativa),
    });
    credenciaisPorProvedor.set(prov, lista);
  }

  const fila = (data ?? []) as unknown as Fila[];
  const periodoCustom = de && ate ? { de, ate } : undefined;

  const resultados: ResultadoDaFonte[] = [];
  for (const f of fila) {
    if (f.conta && !['ativa', 'onboarding'].includes(f.conta.situacao)) continue;
    resultados.push(await sincronizarUma(f, periodoCustom, credenciaisPorProvedor));
  }

  return resultados;
}
