import 'server-only';
import { bancoConfigurado } from '@/lib/supabase/ambiente';
import { clienteServico } from '@/lib/supabase/servico';
import { abrirSegredo } from './credenciais';
import {
  lerSubcontasDeIdentificador,
  prefixarCampanhaComSubconta,
} from '@/lib/dominio/subcontas-midia';
import * as meta from './fontes/meta';
import type { CriativoResumo, StatusCriativo } from '@/lib/dados/tipos';

const PESO_ORDEM_STATUS: Record<StatusCriativo, number> = {
  erro: 0,
  ativo: 1,
  em_analise: 2,
  pausado: 3,
};

/**
 * Busca os criativos com miniatura e status em tempo real para uma conta,
 * agregando todas as subcontas Meta Ads ativas (ex.: múltiplos vendedores).
 */
export async function criativosDaContaPeriodo(
  contaId: string,
  de: string,
  ate: string,
): Promise<CriativoResumo[]> {
  if (!bancoConfigurado) return [];

  try {
    const supabase = clienteServico();
    const [{ data: integracoes }, { data: todasCredsMeta }] = await Promise.all([
      supabase
        .from('integracao')
        .select('identificador, ativa, credencial_id')
        .eq('conta_id', contaId)
        .eq('provedor', 'meta_ads')
        .eq('ativa', true),
      supabase
        .from('credencial_agencia')
        .select('id, segredo, ativa')
        .eq('provedor', 'meta_ads')
        .eq('ativa', true)
        .not('segredo', 'is', null),
    ]);

    if (!integracoes || integracoes.length === 0) return [];
    const credsValidas = (todasCredsMeta ?? []) as {
      id: string;
      segredo: string;
      ativa: boolean;
    }[];
    if (credsValidas.length === 0) return [];

    const integracao = integracoes[0];
    if (!integracao?.identificador) return [];

    const todasSub = lerSubcontasDeIdentificador(integracao.identificador as string, 'meta_ads');
    const ativas = todasSub.filter((s) => s.ativa);
    if (ativas.length === 0) return [];

    const usarTagSubconta = todasSub.length > 1 || Boolean(ativas[0]?.rotulo);

    const listas = await Promise.all(
      ativas.map(async (sub) => {
        const candidatos = [
          sub.credencialId ?? null,
          (integracao.credencial_id as string | null) ?? null,
          ...credsValidas.map((c) => c.id),
        ].filter((v): v is string => Boolean(v));

        for (const credId of [...new Set(candidatos)]) {
          const cred = credsValidas.find((c) => c.id === credId);
          if (!cred?.segredo) continue;

          try {
            const segredo = abrirSegredo(cred.segredo) as unknown as meta.SegredoMeta;
            if (!segredo?.access_token) continue;

            const lista = await meta.buscarCriativos({
              segredo,
              identificador: sub.id,
              de,
              ate,
            });

            if (lista.length > 0) {
              const tag = sub.rotulo || `Conta ${sub.id.slice(-4)}`;
              return usarTagSubconta
                ? lista.map((c) => ({
                    ...c,
                    campanhaNome: prefixarCampanhaComSubconta(c.campanhaNome, tag),
                  }))
                : lista;
            }
          } catch {
            /* tenta próxima credencial */
          }
        }
        return [] as CriativoResumo[];
      }),
    );

    return listas.flat().sort((a, b) => {
      const diffStatus = PESO_ORDEM_STATUS[a.status] - PESO_ORDEM_STATUS[b.status];
      if (diffStatus !== 0) return diffStatus;
      return b.investimento - a.investimento || b.impressoes - a.impressoes;
    });
  } catch (e) {
    console.warn('criativosDaContaPeriodo:', (e as Error).message);
    return [];
  }
}
