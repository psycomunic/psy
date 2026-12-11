import 'server-only';
import { bancoConfigurado } from '@/lib/supabase/ambiente';
import { clienteServico } from '@/lib/supabase/servico';
import { hojeBR, somarDias } from '@/lib/datas';
import { dinheiroExato } from '@/lib/formato';
import { abrirSegredo } from './credenciais';
import * as meta from './fontes/meta';
import {
  extrairSubcontaDeCampanha,
  lerSubcontasDeIdentificador,
} from '@/lib/dominio/subcontas-midia';
import { lerConfigWhatsapp, dispararAlertasSaldoWhatsapp } from '@/lib/whatsapp/remetente';
import {
  emailConfigurado,
  caixaDaAgencia,
  enviarEmail,
} from '@/lib/email/remetente';
import { avisoSaldoBaixo } from '@/lib/email/modelos';
import type { SaldoContaMidia, NivelSaldoMidia } from '@/lib/dados/tipos';

const PESO_NIVEL: Record<NivelSaldoMidia, number> = {
  zerado: 0,
  critico: 1,
  atencao: 2,
  saudavel: 3,
  pos_pago: 4,
};

function chaveSaldoUnica(s: Pick<SaldoContaMidia, 'contaId' | 'adAccountId' | 'nivel'>): string {
  return `${s.contaId}:${s.adAccountId}:${s.nivel}`;
}

/**
 * Consulta o saldo ao vivo de todas as contas e subcontas Meta Ads vinculadas
 * (inclusive clientes multi-vendedor como MY IPHONE) e cruza com o gasto real
 * dos últimos 7 dias para estimar a autonomia em dias de cada subconta.
 */
export async function consultarSaldosMidia({
  contaId,
  notificarNoPainel = true,
  notificarNoWhatsapp = true,
  notificarNoEmail = true,
}: {
  contaId?: string;
  notificarNoPainel?: boolean;
  notificarNoWhatsapp?: boolean;
  notificarNoEmail?: boolean;
} = {}): Promise<SaldoContaMidia[]> {
  if (!bancoConfigurado) return [];

  try {
    const supabase = clienteServico();
    const cfgWpp = await lerConfigWhatsapp().catch(() => null);
    const pisoAlertaReais = cfgWpp?.pisoAlerta ?? 150;

    let qInt = supabase
      .from('integracao')
      .select(
        'conta_id, identificador, ativa, credencial_id, credencial:credencial_id(id, segredo, ativa), conta:conta_id(nome, situacao)',
      )
      .eq('provedor', 'meta_ads')
      .eq('ativa', true);

    if (contaId) qInt = qInt.eq('conta_id', contaId);

    const [{ data: integracoes }, { data: todasCredsMeta }] = await Promise.all([
      qInt,
      supabase
        .from('credencial_agencia')
        .select('id, segredo, ativa')
        .eq('provedor', 'meta_ads')
        .eq('ativa', true)
        .not('segredo', 'is', null),
    ]);

    if (!integracoes || integracoes.length === 0) return [];

    const ativas = integracoes.filter((i) => {
      const c = i.conta as unknown as { nome?: string; situacao?: string } | null;
      return i.identificador && (!c?.situacao || ['ativa', 'onboarding'].includes(c.situacao));
    });
    if (ativas.length === 0) return [];

    const credsValidas = (todasCredsMeta ?? []) as {
      id: string;
      segredo: string;
      ativa: boolean;
    }[];

    const hoje = hojeBR();
    const seteDiasAtras = somarDias(hoje, -7);
    const idsContas = ativas.map((i) => i.conta_id as string);

    const [{ data: gastos7d }, { data: gastosCampanha7d }] = await Promise.all([
      supabase
        .from('metrica_diaria')
        .select('conta_id, investimento')
        .in('conta_id', idsContas)
        .eq('canal', 'meta')
        .gte('dia', seteDiasAtras)
        .lte('dia', hoje),
      supabase
        .from('metrica_campanha')
        .select('conta_id, campanha_nome, investimento')
        .in('conta_id', idsContas)
        .eq('provedor', 'meta_ads')
        .gte('dia', seteDiasAtras)
        .lte('dia', hoje),
    ]);

    const gastoPorConta = new Map<string, number>();
    for (const g of gastos7d ?? []) {
      const cid = g.conta_id as string;
      gastoPorConta.set(cid, (gastoPorConta.get(cid) ?? 0) + Number(g.investimento ?? 0));
    }

    /* Gasto individual por subconta/vendedor quando há campanhas prefixadas */
    const gastoPorSubconta = new Map<string, number>();
    for (const gc of gastosCampanha7d ?? []) {
      const { subconta } = extrairSubcontaDeCampanha(String(gc.campanha_nome ?? ''));
      if (!subconta) continue;
      const k = `${gc.conta_id as string}|${subconta.toLowerCase()}`;
      gastoPorSubconta.set(k, (gastoPorSubconta.get(k) ?? 0) + Number(gc.investimento ?? 0));
    }

    type TarefaSaldo = {
      contaId: string;
      contaNome: string;
      subId: string;
      subRotulo: string | null;
      qtdSubcontas: number;
      credIdsOrdem: string[];
    };

    const tarefas: TarefaSaldo[] = [];
    for (const i of ativas) {
      const cid = i.conta_id as string;
      const contaObj = i.conta as unknown as { nome?: string } | null;
      const contaNome = contaObj?.nome ?? 'Cliente';
      const subcontas = lerSubcontasDeIdentificador(i.identificador as string, 'meta_ads').filter(
        (s) => s.ativa,
      );

      for (const sub of subcontas) {
        const credIds = [
          sub.credencialId ?? null,
          (i.credencial_id as string | null) ?? null,
          ...credsValidas.map((c) => c.id),
        ].filter((v): v is string => Boolean(v));

        tarefas.push({
          contaId: cid,
          contaNome,
          subId: sub.id,
          subRotulo: sub.rotulo,
          qtdSubcontas: subcontas.length,
          credIdsOrdem: [...new Set(credIds)],
        });
      }
    }

    const promessas = tarefas.map(async (t) => {
      const nomeTag = t.subRotulo || (t.qtdSubcontas > 1 ? `Conta ${t.subId.slice(-4)}` : null);
      const gastoSub =
        nomeTag && gastoPorSubconta.has(`${t.contaId}|${nomeTag.toLowerCase()}`)
          ? (gastoPorSubconta.get(`${t.contaId}|${nomeTag.toLowerCase()}`) ?? 0)
          : (gastoPorConta.get(t.contaId) ?? 0) / Math.max(1, t.qtdSubcontas);

      for (const credId of t.credIdsOrdem) {
        const cred = credsValidas.find((c) => c.id === credId);
        if (!cred?.segredo) continue;

        try {
          const segredo = abrirSegredo(cred.segredo) as unknown as meta.SegredoMeta;
          if (!segredo?.access_token) continue;

          const saldo = await meta.buscarSaldoConta({
            segredo,
            identificador: t.subId,
            contaId: t.contaId,
            contaNome: t.contaNome,
            gastoUltimos7Dias: gastoSub,
            pisoAlertaReais,
          });

          if (saldo) {
            if (t.subRotulo) {
              const jaContem = saldo.adAccountNome
                .toLowerCase()
                .includes(t.subRotulo.toLowerCase());
              saldo.adAccountNome = jaContem
                ? saldo.adAccountNome
                : `${t.subRotulo} · ${saldo.adAccountNome}`;
            }
            return saldo;
          }
        } catch {
          /* tenta próxima credencial ativa, se houver */
        }
      }
      return null;
    });

    const brutos = await Promise.all(promessas);
    const saldos = brutos
      .filter((s): s is SaldoContaMidia => s !== null)
      .sort((a, b) => {
        const d = PESO_NIVEL[a.nivel] - PESO_NIVEL[b.nivel];
        if (d !== 0) return d;
        return (a.saldoDisponivel ?? 999999) - (b.saldoDisponivel ?? 999999);
      });

    if (notificarNoPainel || notificarNoWhatsapp || notificarNoEmail) {
      const urgentes = saldos.filter((s) => s.nivel === 'zerado' || s.nivel === 'critico');
      if (urgentes.length > 0) {
        if (notificarNoPainel) {
          await emitirNotificacoesSaldoBaixo(urgentes, hoje).catch((e) =>
            console.warn('emitirNotificacoesSaldoBaixo:', (e as Error).message),
          );
        }
        if (notificarNoEmail && emailConfigurado) {
          await dispararAlertasSaldoEmail(urgentes).catch((e) =>
            console.warn('dispararAlertasSaldoEmail:', (e as Error).message),
          );
        }
        if (notificarNoWhatsapp && cfgWpp) {
          await dispararAlertasSaldoWhatsapp(urgentes).catch((e) =>
            console.warn('dispararAlertasSaldoWhatsapp:', (e as Error).message),
          );
        }
      }
    }

    return saldos;
  } catch (e) {
    console.warn('consultarSaldosMidia:', (e as Error).message);
    return [];
  }
}

export async function dispararAlertasSaldoEmail(
  saldosUrgentes: SaldoContaMidia[],
  opcoes?: { forcarTeste?: boolean; destinoTeste?: string },
): Promise<{ enviado: boolean; destino: string; mensagem: string }> {
  const ehTeste = Boolean(opcoes?.forcarTeste);

  if (!emailConfigurado) {
    return {
      enviado: false,
      destino: caixaDaAgencia,
      mensagem: 'Falta RESEND_API_KEY no ambiente do servidor.',
    };
  }

  const supabase = clienteServico();
  const hoje = hojeBR();

  let destinos: string[] = [];
  if (ehTeste && opcoes?.destinoTeste) {
    destinos = [opcoes.destinoTeste];
  } else {
    const { data: admins } = await supabase
      .from('perfil')
      .select('email')
      .eq('papel', 'administrador')
      .eq('ativo', true);

    destinos = [
      ...new Set(
        [caixaDaAgencia, ...(admins ?? []).map((a) => String(a.email ?? '').trim())].filter(
          Boolean,
        ),
      ),
    ];
  }

  let pendentes = saldosUrgentes;

  if (!ehTeste) {
    if (saldosUrgentes.length === 0) {
      return {
        enviado: false,
        destino: destinos.join(', '),
        mensagem: 'Nenhuma conta com saldo crítico no momento.',
      };
    }

    const jaAlertadasHoje = new Set<string>();
    const { data: jaEnviados } = await supabase
      .from('email_enviado')
      .select('chave')
      .eq('tipo', 'saldo_midia')
      .eq('status', 'enviado')
      .like('chave', `${hoje}|%`);

    for (const linha of jaEnviados ?? []) {
      const partes = String(linha.chave ?? '').split('|')[1] ?? '';
      for (const item of partes.split(',')) {
        if (item) jaAlertadasHoje.add(item);
      }
    }

    pendentes = saldosUrgentes.filter(
      (s) =>
        !jaAlertadasHoje.has(chaveSaldoUnica(s)) &&
        !jaAlertadasHoje.has(`${s.contaId}:${s.nivel}`),
    );

    if (pendentes.length === 0) {
      return {
        enviado: false,
        destino: destinos.join(', '),
        mensagem: 'Os alertas de saldo baixo de hoje já foram enviados por e-mail.',
      };
    }
  }

  const chave = ehTeste
    ? undefined
    : `${hoje}|${pendentes
        .map((s) => chaveSaldoUnica(s))
        .sort()
        .join(',')}`;

  const modelo = avisoSaldoBaixo({ saldos: pendentes, ehTeste });
  const r = await enviarEmail({
    tipo: ehTeste ? 'teste_saldo_midia' : 'saldo_midia',
    para: destinos,
    chave,
    ...modelo,
  });

  if (!r.ok) {
    return {
      enviado: false,
      destino: destinos.join(', '),
      mensagem: r.erro,
    };
  }

  return {
    enviado: !r.repetido,
    destino: destinos.join(', '),
    mensagem: r.repetido
      ? 'O alerta de saldo baixo de hoje já havia saído por e-mail.'
      : `Alerta de saldo enviado por e-mail para ${destinos.join(', ')}.`,
  };
}

async function emitirNotificacoesSaldoBaixo(urgentes: SaldoContaMidia[], hoje: string) {
  const supabase = clienteServico();

  const { data: destinatarios } = await supabase
    .from('perfil')
    .select('id')
    .in('papel', ['administrador', 'gestor'])
    .eq('ativo', true);

  if (!destinatarios || destinatarios.length === 0) return;

  const linhas = [];
  for (const s of urgentes) {
    const valorFmt = dinheiroExato(s.saldoDisponivel ?? 0);
    const sufixoSubconta =
      s.adAccountNome && s.adAccountNome !== s.contaNome ? ` · ${s.adAccountNome}` : '';
    const titulo =
      s.nivel === 'zerado'
        ? `Saldo esgotado: ${s.contaNome}${sufixoSubconta} (${valorFmt})`
        : `Saldo baixo: ${s.contaNome}${sufixoSubconta} (${valorFmt})`;
    const corpo =
      s.nivel === 'zerado'
        ? `A conta Meta Ads (${s.adAccountNome}) está sem saldo disponível e pode travar as campanhas.`
        : s.diasRestantes !== null
          ? `Restam ${valorFmt} em ${s.adAccountNome} (~${s.diasRestantes.toFixed(1).replace('.', ',')} dias no ritmo atual). Providencie recarga.`
          : `O saldo disponível na conta ${s.adAccountNome} está em ${valorFmt}. Providencie recarga.`;

    const chave = `saldo_${s.nivel}:${s.contaId}:${s.adAccountId}:${hoje}`;

    for (const p of destinatarios) {
      linhas.push({
        perfil_id: p.id as string,
        tipo: 'aviso',
        titulo,
        corpo,
        link: `/painel/metricas?conta=${s.contaId}`,
        chave,
      });
    }
  }

  if (linhas.length > 0) {
    await supabase
      .from('notificacao')
      .upsert(linhas, { onConflict: 'perfil_id,chave', ignoreDuplicates: true });
  }
}
