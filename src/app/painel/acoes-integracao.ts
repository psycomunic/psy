'use server';

import { revalidatePath } from 'next/cache';
import { sessaoAtual } from '@/lib/supabase/servidor';
import { clienteServico } from '@/lib/supabase/servico';
import {
  guardarCredencial,
  abrirSegredo,
  CAMPOS_DO_PROVEDOR,
  PROVEDORES_DE_API,
  type ProvedorApi,
} from '@/lib/ingestao/credenciais';
import {
  aceitaMultiplasSubcontas,
  interpretarTextoEmLoteSubcontas,
  lerSubcontasDeIdentificador,
  mesclarSubcontas,
  normalizarCodigoSubconta,
  serializarSubcontasParaIdentificador,
  type SubcontaMidia,
} from '@/lib/dominio/subcontas-midia';
import { sincronizar } from '@/lib/ingestao/sincronizar';
import { consultarSaldosMidia } from '@/lib/ingestao/saldos';
import { dispararAlertasSaldoWhatsapp } from '@/lib/whatsapp/remetente';
import type { Resultado } from './acoes';

async function exigirAdmin() {
  const sessao = await sessaoAtual();
  if (!sessao) throw new Error('Sessão expirada. Entre de novo.');
  if (sessao.papel !== 'administrador') {
    throw new Error('Só o administrador mexe nas credenciais da agência.');
  }
  return sessao;
}

/* ================================================================== */
/* Credencial da agência                                              */
/* ================================================================== */

export async function salvarCredencial(
  _anterior: Resultado | null,
  fd: FormData,
): Promise<Resultado> {
  try {
    await exigirAdmin();

    const provedor = String(fd.get('provedor') ?? '') as ProvedorApi;
    if (!PROVEDORES_DE_API.includes(provedor)) {
      return { ok: false, mensagem: 'Provedor inválido.' };
    }

    const rotulo = String(fd.get('rotulo') ?? '').trim() || 'Principal';

    const valores: Record<string, string> = {};
    for (const campo of CAMPOS_DO_PROVEDOR[provedor]) {
      valores[campo.chave] = String(fd.get(campo.chave) ?? '').trim();
    }

    await guardarCredencial({ provedor, rotulo, valores });

    revalidatePath('/painel/configuracoes');
    revalidatePath('/painel/contas');

    return {
      ok: true,
      mensagem: `Credencial de ${provedor} guardada e cifrada. Ela não volta a aparecer nesta tela.`,
    };
  } catch (e) {
    return { ok: false, mensagem: (e as Error).message };
  }
}

export async function desligarCredencial(
  _anterior: Resultado | null,
  fd: FormData,
): Promise<Resultado> {
  try {
    await exigirAdmin();

    const id = String(fd.get('id') ?? '');
    if (!id) return { ok: false, mensagem: 'Credencial não informada.' };

    const supabase = clienteServico();
    const { error } = await supabase
      .from('credencial_agencia')
      .update({ ativa: false, segredo: null, pista: null })
      .eq('id', id);

    if (error) return { ok: false, mensagem: error.message };

    revalidatePath('/painel/configuracoes');
    return { ok: true, mensagem: 'Credencial desligada e o token apagado.' };
  } catch (e) {
    return { ok: false, mensagem: (e as Error).message };
  }
}

/* ================================================================== */
/* Descoberta automática de contas Meta Ads visíveis nos tokens       */
/* ================================================================== */

export type ContaMetaDescoberta = {
  id: string;
  nome: string;
  ativa: boolean;
  bmNome: string | null;
  credencialId: string;
  credencialRotulo: string;
};

export async function descobrirContasMetaDisponiveis(): Promise<{
  ok: boolean;
  mensagem?: string;
  contas: ContaMetaDescoberta[];
  credenciais: { id: string; rotulo: string }[];
}> {
  try {
    await exigirAdmin();
    const supabase = clienteServico();

    const { data: creds } = await supabase
      .from('credencial_agencia')
      .select('id, rotulo, segredo')
      .eq('provedor', 'meta_ads')
      .eq('ativa', true)
      .not('segredo', 'is', null);

    const listaCreds = (creds ?? []) as { id: string; rotulo: string; segredo: string }[];
    if (listaCreds.length === 0) {
      return {
        ok: false,
        mensagem: 'Nenhuma credencial ativa de Meta Ads configurada em Configurações.',
        contas: [],
        credenciais: [],
      };
    }

    const vistas = new Map<string, ContaMetaDescoberta>();

    await Promise.all(
      listaCreds.map(async (c) => {
        try {
          const seg = abrirSegredo(c.segredo) as { access_token?: string };
          if (!seg?.access_token) return;

          const url = new URL('https://graph.facebook.com/v21.0/me/adaccounts');
          url.searchParams.set('fields', 'id,account_id,name,account_status,business_name');
          url.searchParams.set('limit', '150');

          const r = await fetch(url, {
            headers: { authorization: `Bearer ${seg.access_token}` },
            cache: 'no-store',
          });
          if (!r.ok) return;
          const corpo = (await r.json().catch(() => null)) as {
            data?: {
              id?: string;
              account_id?: string;
              name?: string;
              account_status?: number;
              business_name?: string;
            }[];
          } | null;

          for (const acc of corpo?.data ?? []) {
            const idLimpo = normalizarCodigoSubconta(acc.account_id ?? acc.id ?? '', 'meta_ads');
            if (!idLimpo || vistas.has(idLimpo)) continue;
            vistas.set(idLimpo, {
              id: idLimpo,
              nome: acc.name?.trim() || `Conta ${idLimpo}`,
              ativa: Number(acc.account_status ?? 1) === 1,
              bmNome: acc.business_name?.trim() || null,
              credencialId: c.id,
              credencialRotulo: c.rotulo,
            });
          }
        } catch {
          /* ignora erro isolado de uma credencial secundária */
        }
      }),
    );

    return {
      ok: true,
      contas: [...vistas.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      credenciais: listaCreds.map((c) => ({ id: c.id, rotulo: c.rotulo })),
    };
  } catch (e) {
    return {
      ok: false,
      mensagem: (e as Error).message,
      contas: [],
      credenciais: [],
    };
  }
}

/**
 * Tenta enriquecer subcontas Meta recém-adicionadas buscando o nome oficial na Graph API
 * e descobrindo qual credencial ativa tem permissão real de leitura nelas.
 */
async function enriquecerSubcontasMeta(
  subcontas: SubcontaMidia[],
  creds: { id: string; rotulo: string; segredo: string | null }[],
  credencialPreferidaId: string | null,
): Promise<{ subcontas: SubcontaMidia[]; semAcesso: string[] }> {
  const validas = creds.filter((c): c is { id: string; rotulo: string; segredo: string } =>
    Boolean(c.segredo),
  );
  if (validas.length === 0) return { subcontas, semAcesso: [] };

  const ordenadas = credencialPreferidaId
    ? [
        ...validas.filter((c) => c.id === credencialPreferidaId),
        ...validas.filter((c) => c.id !== credencialPreferidaId),
      ]
    : validas;

  const semAcesso: string[] = [];

  const enriquecidas = await Promise.all(
    subcontas.map(async (sub) => {
      for (const c of ordenadas) {
        if (sub.credencialId && sub.credencialId !== c.id && ordenadas.some((x) => x.id === sub.credencialId)) {
          continue;
        }
        try {
          const seg = abrirSegredo(c.segredo) as { access_token?: string };
          if (!seg?.access_token) continue;

          const url = new URL(`https://graph.facebook.com/v21.0/act_${sub.id}`);
          url.searchParams.set('fields', 'account_id,name');
          const r = await fetch(url, {
            headers: { authorization: `Bearer ${seg.access_token}` },
            cache: 'no-store',
          });
          if (!r.ok) continue;
          const info = (await r.json().catch(() => null)) as { name?: string } | null;
          return {
            ...sub,
            rotulo: sub.rotulo || info?.name?.trim() || null,
            credencialId: sub.credencialId || c.id,
          };
        } catch {
          /* tenta próxima credencial */
        }
      }

      semAcesso.push(sub.rotulo ? `${sub.rotulo} (act_${sub.id})` : `act_${sub.id}`);
      return sub;
    }),
  );

  return { subcontas: enriquecidas, semAcesso };
}

/* ================================================================== */
/* Vínculo da(s) conta(s) de anúncio com o cliente                    */
/* ================================================================== */

export async function vincularFonte(
  _anterior: Resultado | null,
  fd: FormData,
): Promise<Resultado> {
  try {
    await exigirAdmin();

    const contaId = String(fd.get('conta_id') ?? '');
    const provedor = String(fd.get('provedor') ?? '') as ProvedorApi;
    const identificador = String(fd.get('identificador') ?? '').trim();
    const rotuloSubconta = String(fd.get('rotulo_subconta') ?? '').trim();
    const loteSubcontas = String(fd.get('lote_subcontas') ?? '').trim();
    const credencialEscolhidaId = String(fd.get('credencial_id') ?? '').trim() || null;
    const modoSubstituir = String(fd.get('modo_substituir') ?? '') === 'sim';
    const janela = Number(String(fd.get('janela_dias') ?? '30'));

    if (!contaId) return { ok: false, mensagem: 'Cliente não informado.' };
    if (!PROVEDORES_DE_API.includes(provedor)) {
      return { ok: false, mensagem: 'Escolha a fonte.' };
    }
    if (!Number.isFinite(janela) || janela < 1 || janela > 90) {
      return { ok: false, mensagem: 'A janela precisa ficar entre 1 e 90 dias.' };
    }

    const supabase = clienteServico();

    const { data: creds } = await supabase
      .from('credencial_agencia')
      .select('id, rotulo, segredo, configuracao')
      .eq('provedor', provedor)
      .eq('ativa', true)
      .not('segredo', 'is', null);

    const listaCreds = (creds ?? []) as {
      id: string;
      rotulo: string;
      segredo: string | null;
      configuracao: Record<string, unknown> | null;
    }[];

    const idNorm = identificador.toLowerCase();
    const cred =
      (credencialEscolhidaId ? listaCreds.find((c) => c.id === credencialEscolhidaId) : null) ??
      listaCreds.find((c) => {
        const rot = c.rotulo.toLowerCase();
        const em = String(c.configuracao?.email ?? '').toLowerCase();
        return (idNorm && rot === idNorm) || (idNorm && em && em === idNorm);
      }) ??
      listaCreds.find((c) => c.rotulo.toLowerCase() === 'principal') ??
      listaCreds[0];

    if (!cred) {
      return {
        ok: false,
        mensagem: `Não há credencial ativa de ${provedor}. Configure em Configurações antes de vincular o cliente.`,
      };
    }

    let identificadorFinal = identificador;
    let qtdAdicionadas = 1;
    let avisoPermissao = '';

    if (aceitaMultiplasSubcontas(provedor)) {
      let novas: SubcontaMidia[] = [];

      if (loteSubcontas) {
        novas = interpretarTextoEmLoteSubcontas(loteSubcontas, provedor).map((s) => ({
          ...s,
          credencialId: credencialEscolhidaId,
        }));
      } else if (identificador) {
        /* Mesmo no campo individual, se a pessoa colar várias linhas ou vírgulas, interpreta todas */
        if (/[\n;,]/.test(identificador)) {
          novas = interpretarTextoEmLoteSubcontas(identificador, provedor).map((s) => ({
            ...s,
            rotulo: s.rotulo || (rotuloSubconta || null),
            credencialId: credencialEscolhidaId,
          }));
        } else {
          const cod = normalizarCodigoSubconta(identificador, provedor);
          if (cod) {
            novas = [
              {
                id: cod,
                rotulo: rotuloSubconta || null,
                ativa: true,
                credencialId: credencialEscolhidaId,
              },
            ];
          }
        }
      }

      if (novas.length === 0) {
        return {
          ok: false,
          mensagem:
            'Informe pelo menos um código de conta válido (ex.: act_1234567890 ou cole uma conta por linha).',
        };
      }

      if (provedor === 'meta_ads') {
        const enriq = await enriquecerSubcontasMeta(novas, listaCreds, cred.id);
        novas = enriq.subcontas;
        if (enriq.semAcesso.length > 0) {
          avisoPermissao = ` Atenção: ${enriq.semAcesso.join(', ')} ainda não liberou leitura na BM/token atual (verifique permissões na Meta).`;
        }
      }

      const { data: existente } = await supabase
        .from('integracao')
        .select('identificador')
        .eq('conta_id', contaId)
        .eq('provedor', provedor)
        .maybeSingle();

      const atuais =
        !modoSubstituir && existente?.identificador
          ? lerSubcontasDeIdentificador(existente.identificador as string, provedor)
          : [];

      const combinadas = mesclarSubcontas(atuais, novas, provedor);
      qtdAdicionadas = novas.length;
      identificadorFinal = serializarSubcontasParaIdentificador(combinadas, provedor);
    } else if (!identificadorFinal) {
      return { ok: false, mensagem: 'Informe qual conta do provedor pertence a este cliente.' };
    }

    const { error } = await supabase.from('integracao').upsert(
      {
        conta_id: contaId,
        provedor,
        identificador: identificadorFinal,
        credencial_id: cred.id,
        janela_dias: janela,
        ativa: true,
        ultimo_erro: null,
        erro_em: null,
      },
      { onConflict: 'conta_id,provedor' },
    );

    if (error) return { ok: false, mensagem: error.message };

    revalidatePath('/painel/contas');
    revalidatePath('/painel/metricas');

    return {
      ok: true,
      mensagem:
        (qtdAdicionadas > 1
          ? `${qtdAdicionadas} contas vinculadas ao cliente! Clique em "Sincronizar agora" para consolidar os resultados.`
          : 'Conta vinculada ao cliente! Clique em "Sincronizar agora" para puxar o histórico.') +
        avisoPermissao,
    };
  } catch (e) {
    return { ok: false, mensagem: (e as Error).message };
  }
}

export async function gerenciarSubcontaFonte(
  _anterior: Resultado | null,
  fd: FormData,
): Promise<Resultado> {
  try {
    await exigirAdmin();

    const integracaoId = String(fd.get('integracao_id') ?? '').trim();
    const subcontaId = String(fd.get('subconta_id') ?? '').trim();
    const operacao = String(fd.get('operacao') ?? '').trim();
    const novoRotulo = String(fd.get('rotulo') ?? '').trim();

    if (!integracaoId || !subcontaId) {
      return { ok: false, mensagem: 'Subconta não identificada.' };
    }

    const supabase = clienteServico();
    const { data: linha } = await supabase
      .from('integracao')
      .select('id, provedor, identificador')
      .eq('id', integracaoId)
      .maybeSingle();

    if (!linha) return { ok: false, mensagem: 'Conexão não encontrada.' };

    const provedor = String(linha.provedor);
    const idAlvo = normalizarCodigoSubconta(subcontaId, provedor);
    const lista = lerSubcontasDeIdentificador(linha.identificador as string | null, provedor);

    if (operacao === 'remover') {
      const restantes = lista.filter((s) => s.id !== idAlvo);
      if (restantes.length === 0) {
        const { error } = await supabase.from('integracao').delete().eq('id', integracaoId);
        if (error) return { ok: false, mensagem: error.message };
        revalidatePath('/painel/contas');
        revalidatePath('/painel/metricas');
        return { ok: true, mensagem: 'Última conta removida e vínculo encerrado.' };
      }

      const novoIdent = serializarSubcontasParaIdentificador(restantes, provedor);
      const { error } = await supabase
        .from('integracao')
        .update({ identificador: novoIdent, ultimo_erro: null, erro_em: null })
        .eq('id', integracaoId);
      if (error) return { ok: false, mensagem: error.message };

      revalidatePath('/painel/contas');
      revalidatePath('/painel/metricas');
      return { ok: true, mensagem: 'Subconta removida. As demais continuam vinculadas.' };
    }

    if (operacao === 'alternar') {
      const atualizadas = lista.map((s) =>
        s.id === idAlvo ? { ...s, ativa: !s.ativa } : s,
      );
      const novoIdent = serializarSubcontasParaIdentificador(atualizadas, provedor);
      const { error } = await supabase
        .from('integracao')
        .update({ identificador: novoIdent, ultimo_erro: null, erro_em: null })
        .eq('id', integracaoId);
      if (error) return { ok: false, mensagem: error.message };

      revalidatePath('/painel/contas');
      revalidatePath('/painel/metricas');
      return { ok: true, mensagem: 'Status da subconta atualizado.' };
    }

    if (operacao === 'renomear') {
      const atualizadas = lista.map((s) =>
        s.id === idAlvo ? { ...s, rotulo: novoRotulo || null } : s,
      );
      const novoIdent = serializarSubcontasParaIdentificador(atualizadas, provedor);
      const { error } = await supabase
        .from('integracao')
        .update({ identificador: novoIdent })
        .eq('id', integracaoId);
      if (error) return { ok: false, mensagem: error.message };

      revalidatePath('/painel/contas');
      revalidatePath('/painel/metricas');
      return { ok: true, mensagem: 'Nome do vendedor/subconta atualizado.' };
    }

    return { ok: false, mensagem: 'Operação inválida.' };
  } catch (e) {
    return { ok: false, mensagem: (e as Error).message };
  }
}

export async function desvincularFonte(
  _anterior: Resultado | null,
  fd: FormData,
): Promise<Resultado> {
  try {
    await exigirAdmin();

    const id = String(fd.get('id') ?? '');
    if (!id) return { ok: false, mensagem: 'Vínculo não informado.' };

    const supabase = clienteServico();
    const { error } = await supabase.from('integracao').delete().eq('id', id);
    if (error) return { ok: false, mensagem: error.message };

    revalidatePath('/painel/contas');
    return { ok: true, mensagem: 'Vínculo removido. O histórico já gravado continua.' };
  } catch (e) {
    return { ok: false, mensagem: (e as Error).message };
  }
}

/* ================================================================== */
/* Sincronizar agora                                                  */
/* ================================================================== */

export async function sincronizarAgora(
  _anterior: Resultado | null,
  fd: FormData,
): Promise<Resultado> {
  try {
    await exigirAdmin();

    const contaId = String(fd.get('conta_id') ?? '') || undefined;
    const de = String(fd.get('de') ?? '').trim();
    const ate = String(fd.get('ate') ?? '').trim();
    const dataIso = /^\d{4}-\d{2}-\d{2}$/;
    const temPeriodo = dataIso.test(de) && dataIso.test(ate) && de <= ate;

    const resultados = await sincronizar({
      contaId,
      de: temPeriodo ? de : undefined,
      ate: temPeriodo ? ate : undefined,
    });

    revalidatePath('/painel/contas');
    revalidatePath('/painel/metricas');
    revalidatePath('/painel/relatorios');
    revalidatePath('/painel/visao');

    if (resultados.length === 0) {
      return { ok: false, mensagem: 'Nenhuma fonte ativa para sincronizar.' };
    }

    const bons = resultados.filter((r) => r.ok);
    const ruins = resultados.filter((r) => !r.ok);

    if (ruins.length === 0) {
      const avisos = bons.map((r) => r.mensagem).join(' · ');
      return { ok: true, mensagem: `${bons.length} fonte(s) sincronizada(s): ${avisos}` };
    }

    const detalhe = ruins.map((r) => `${r.provedor}: ${r.mensagem}`).join(' · ');

    return {
      ok: bons.length > 0,
      mensagem:
        bons.length > 0
          ? `${bons.length} fonte(s) ok. Falhou: ${detalhe}`
          : `Nenhuma fonte sincronizou. ${detalhe}`,
    };
  } catch (e) {
    return { ok: false, mensagem: (e as Error).message };
  }
}

/* ================================================================== */
/* Disparar teste real de alerta de saldo no WhatsApp                 */
/* ================================================================== */

export async function testarAlertaWhatsapp(
  _anterior: Resultado | null,
  _fd: FormData,
): Promise<Resultado> {
  try {
    await exigirAdmin();

    const saldos = await consultarSaldosMidia({
      notificarNoPainel: false,
      notificarNoWhatsapp: false,
      notificarNoEmail: false,
    });
    const urgentesOuAmostra = saldos.filter(
      (s) => s.nivel === 'zerado' || s.nivel === 'critico',
    );

    const r = await dispararAlertasSaldoWhatsapp(
      urgentesOuAmostra.length > 0 ? urgentesOuAmostra : saldos.slice(0, 3),
      { forcarTeste: true },
    );

    return { ok: r.enviado, mensagem: r.mensagem };
  } catch (e) {
    return { ok: false, mensagem: (e as Error).message };
  }
}
