import { somarDias } from '../datas.ts';
import { dinheiro, dinheiroExato } from '../formato.ts';
import {
  rotuloFrequenciaRecarga,
  rotuloMetodoRecarga,
  type ConfigRecargaMidia,
  type FrequenciaRecargaMidia,
  type MetodoRecargaMidia,
  type SaldoContaMidia,
} from '../dados/tipos.ts';

export const DIAS_SEMANA_RECARGA: Record<number, string> = {
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado',
};

export type UrgenciaRecarga =
  | 'pedir_hoje'
  | 'amanha'
  | 'proximos_dias'
  | 'em_dia'
  | 'automatico'
  | 'sem_dados';

export type DiagnosticoRecarga = {
  configurada: boolean;
  responsavelNome: string | null;
  responsavelCargo: string | null;
  responsavelWhatsapp: string | null;
  metodoRotulo: string;
  metodoCurto: string;
  frequenciaRotulo: string;
  valorPadrao: number | null;
  antecedenciaDias: number;
  diaIdealIso: string | null;
  diaIdealRotulo: string;
  diaIdealExplicacao: string;
  dataZeraIso: string | null;
  dataZeraRotulo: string | null;
  urgencia: UrgenciaRecarga;
  linkWhatsapp: string | null;
  observacoes: string | null;
};

export function parsearConfigRecarga(bruto: unknown): ConfigRecargaMidia | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const b = bruto as Record<string, unknown>;

  const metodo = typeof b.metodoPagamento === 'string' ? (b.metodoPagamento as MetodoRecargaMidia) : null;
  const freq = typeof b.frequencia === 'string' ? (b.frequencia as FrequenciaRecargaMidia) : 'conforme_saldo';

  const temAlgo =
    Boolean(b.responsavelNome) ||
    Boolean(b.responsavelWhatsapp) ||
    Boolean(metodo) ||
    Boolean(b.valorPadrao) ||
    Boolean(b.observacoes);

  if (!temAlgo) return null;

  const metodoValido: MetodoRecargaMidia =
    metodo && metodo in rotuloMetodoRecarga ? metodo : 'pix_agencia_gera';
  const freqValida: FrequenciaRecargaMidia =
    freq && freq in rotuloFrequenciaRecarga ? freq : 'conforme_saldo';

  const padraoAntecedencia = metodoValido === 'boleto_meta' ? 3 : 2;
  const ant = Number(b.antecedenciaDias);

  return {
    responsavelNome:
      typeof b.responsavelNome === 'string' && b.responsavelNome.trim()
        ? b.responsavelNome.trim()
        : null,
    responsavelWhatsapp:
      typeof b.responsavelWhatsapp === 'string' && b.responsavelWhatsapp.trim()
        ? b.responsavelWhatsapp.trim()
        : null,
    responsavelCargo:
      typeof b.responsavelCargo === 'string' && b.responsavelCargo.trim()
        ? b.responsavelCargo.trim()
        : null,
    metodoPagamento: metodoValido,
    frequencia: freqValida,
    diaPreferido:
      b.diaPreferido !== null && b.diaPreferido !== undefined && Number.isFinite(Number(b.diaPreferido))
        ? Number(b.diaPreferido)
        : null,
    valorPadrao:
      b.valorPadrao !== null && b.valorPadrao !== undefined && Number(b.valorPadrao) > 0
        ? Number(b.valorPadrao)
        : null,
    antecedenciaDias: Number.isFinite(ant) && ant >= 1 && ant <= 10 ? Math.round(ant) : padraoAntecedencia,
    observacoes:
      typeof b.observacoes === 'string' && b.observacoes.trim() ? b.observacoes.trim() : null,
  };
}

function formatarDiaSemanaCurto(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`);
  const sem = d
    .toLocaleDateString('pt-BR', { weekday: 'short', timeZone: 'UTC' })
    .replace('.', '');
  const [ano, mes, dia] = iso.split('-');
  void ano;
  return `${sem}, ${dia}/${mes}`;
}

function proximoDiaAgendado(
  hoje: string,
  frequencia: FrequenciaRecargaMidia,
  diaPreferido: number | null,
): string | null {
  if (frequencia === 'semanal') {
    const alvo = diaPreferido && diaPreferido >= 1 && diaPreferido <= 6 ? diaPreferido : 1; // padrão: segunda
    const base = new Date(`${hoje}T12:00:00Z`);
    const diaHoje = base.getUTCDay(); // 0=dom .. 6=sab
    const diff = (alvo - diaHoje + 7) % 7;
    return somarDias(hoje, diff);
  }

  if (frequencia === 'quinzenal') {
    const [ano, mes, diaStr] = hoje.split('-').map(Number);
    if (diaStr <= 1) return `${ano}-${String(mes).padStart(2, '0')}-01`;
    if (diaStr <= 15) return `${ano}-${String(mes).padStart(2, '0')}-15`;
    const proxMes = mes === 12 ? 1 : mes + 1;
    const proxAno = mes === 12 ? ano + 1 : ano;
    return `${proxAno}-${String(proxMes).padStart(2, '0')}-01`;
  }

  if (frequencia === 'mensal') {
    const alvo = diaPreferido && diaPreferido >= 1 && diaPreferido <= 28 ? diaPreferido : 5;
    const [ano, mes, diaStr] = hoje.split('-').map(Number);
    if (diaStr <= alvo) {
      return `${ano}-${String(mes).padStart(2, '0')}-${String(alvo).padStart(2, '0')}`;
    }
    const proxMes = mes === 12 ? 1 : mes + 1;
    const proxAno = mes === 12 ? ano + 1 : ano;
    return `${proxAno}-${String(proxMes).padStart(2, '0')}-${String(alvo).padStart(2, '0')}`;
  }

  return null;
}

function metodoCurtoDe(m: MetodoRecargaMidia): string {
  switch (m) {
    case 'pix_agencia_gera':
      return 'PIX (agência gera)';
    case 'pix_cliente_direto':
      return 'PIX (cliente paga direto)';
    case 'pix_para_agencia':
      return 'PIX p/ agência';
    case 'boleto_meta':
      return 'Boleto Meta (2-3d úteis)';
    case 'cartao_cliente':
      return 'Cartão do cliente';
    case 'cartao_agencia':
      return 'Cartão da agência';
  }
}

export function diagnosticarRecargaCliente({
  hoje,
  contaNome,
  saldo,
  config,
  contatoFallback,
}: {
  hoje: string;
  contaNome: string;
  saldo?: SaldoContaMidia | null;
  config?: ConfigRecargaMidia | null;
  contatoFallback?: { nome: string; whatsapp: string | null } | null;
}): DiagnosticoRecarga {
  const responsavelNome = config?.responsavelNome ?? contatoFallback?.nome ?? null;
  const responsavelWhatsapp = config?.responsavelWhatsapp ?? contatoFallback?.whatsapp ?? null;
  const responsavelCargo = config?.responsavelCargo ?? (contatoFallback ? 'Contato principal' : null);

  const metodo: MetodoRecargaMidia =
    config?.metodoPagamento ??
    (saldo?.modalidade === 'pos_pago' ? 'cartao_cliente' : 'pix_agencia_gera');

  const frequencia: FrequenciaRecargaMidia = config?.frequencia ?? 'conforme_saldo';
  const antecedencia = config?.antecedenciaDias ?? (metodo === 'boleto_meta' ? 3 : 2);
  const valorPadrao = config?.valorPadrao ?? null;

  let diaIdealIso: string | null = null;
  let diaIdealRotulo = 'Definir rotina';
  let diaIdealExplicacao = 'Configure quem paga e a rotina para calcular o dia ideal.';
  let dataZeraIso: string | null = null;
  let dataZeraRotulo: string | null = null;
  let urgencia: UrgenciaRecarga = 'sem_dados';

  const ehCartaoAutomatico =
    metodo === 'cartao_cliente' || (saldo?.modalidade === 'pos_pago' && !config);

  if (ehCartaoAutomatico && saldo?.nivel !== 'zerado') {
    urgencia = 'automatico';
    diaIdealRotulo =
      config?.diaPreferido && frequencia === 'mensal'
        ? `Todo dia ${config.diaPreferido} (cartão)`
        : 'Cobrança automática';
    diaIdealExplicacao =
      'Debita direto no cartão cadastrado. Apenas acompanhe limite disponível para não recusar.';
  } else if (saldo && (saldo.modalidade === 'pre_pago' || saldo.saldoDisponivel !== null)) {
    if (saldo.nivel === 'zerado' || (saldo.saldoDisponivel ?? 0) <= 5) {
      urgencia = 'pedir_hoje';
      diaIdealIso = hoje;
      dataZeraIso = hoje;
      dataZeraRotulo = 'Esgotado hoje';
      diaIdealRotulo = 'Pedir HOJE (conta parada)';
      diaIdealExplicacao =
        'O saldo chegou ao fim. Faça a recarga hoje para destravar a veiculação das campanhas.';
    } else if (saldo.diasRestantes !== null) {
      const diasRest = saldo.diasRestantes;
      const diasInteirosZera = Math.max(0, Math.floor(diasRest));
      dataZeraIso = somarDias(hoje, diasInteirosZera);
      dataZeraRotulo = `${formatarDiaSemanaCurto(dataZeraIso)} (~${diasRest.toFixed(1).replace('.', ',')}d)`;

      const diasAtePedir = Math.floor(diasRest - antecedencia);
      if (diasAtePedir <= 0 || saldo.nivel === 'critico') {
        urgencia = 'pedir_hoje';
        diaIdealIso = hoje;
        diaIdealRotulo = 'Pedir HOJE (margem segura)';
        diaIdealExplicacao =
          metodo === 'boleto_meta'
            ? `Boleto leva até 2 dias úteis para compensar e o saldo zera em ${dataZeraRotulo}.`
            : `Faltam ~${diasRest.toFixed(1).replace('.', ',')} dias de verba. Recarregando hoje, a campanha não para.`;
      } else if (diasAtePedir === 1) {
        urgencia = 'amanha';
        diaIdealIso = somarDias(hoje, 1);
        diaIdealRotulo = `Amanhã (${formatarDiaSemanaCurto(diaIdealIso)})`;
        diaIdealExplicacao = `${antecedencia} dias antes do saldo acabar (${dataZeraRotulo}), sem risco de pausar.`;
      } else {
        diaIdealIso = somarDias(hoje, diasAtePedir);
        urgencia = diasAtePedir <= 3 ? 'proximos_dias' : 'em_dia';
        diaIdealRotulo = formatarDiaSemanaCurto(diaIdealIso);
        diaIdealExplicacao = `${antecedencia} dias antes de zerar (${dataZeraRotulo}) para rodar sem interrupção.`;
      }
    } else {
      /* Tem saldo em reais, mas sem histórico de gasto nos últimos 7d ainda */
      const agendado = proximoDiaAgendado(hoje, frequencia, config?.diaPreferido ?? null);
      if (agendado) {
        diaIdealIso = agendado;
        urgencia = agendado === hoje ? 'pedir_hoje' : 'em_dia';
        diaIdealRotulo = agendado === hoje ? 'Hoje (dia fixo)' : formatarDiaSemanaCurto(agendado);
        diaIdealExplicacao = `Rotina ${rotuloFrequenciaRecarga[frequencia].toLowerCase()}.`;
      } else {
        urgencia = 'em_dia';
        diaIdealRotulo = 'Saldo abastecido';
        diaIdealExplicacao = 'Assim que houver gasto diário recente, o painel calcula a data exata.';
      }
    }
  } else {
    /* Sem conexão Meta Ads ao vivo ainda, usa agenda fixa se configurada */
    const agendado = proximoDiaAgendado(hoje, frequencia, config?.diaPreferido ?? null);
    if (agendado) {
      diaIdealIso = agendado;
      urgencia = agendado === hoje ? 'pedir_hoje' : agendado === somarDias(hoje, 1) ? 'amanha' : 'em_dia';
      diaIdealRotulo =
        agendado === hoje ? 'Hoje (dia combinado)' : formatarDiaSemanaCurto(agendado);
      diaIdealExplicacao =
        frequencia === 'semanal' && config?.diaPreferido
          ? `Recarga combinada toda ${DIAS_SEMANA_RECARGA[config.diaPreferido] ?? 'semana'}.`
          : `Recarga programada (${rotuloFrequenciaRecarga[frequencia].toLowerCase()}).`;
    }
  }

  /* Monta link direto de WhatsApp com mensagem contextualizada */
  const digitos = (responsavelWhatsapp ?? '').replace(/\D/g, '');
  let linkWhatsapp: string | null = null;
  if (digitos.length >= 10) {
    const foneCompleto = digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`;
    const saudacaoNome = responsavelNome ? `Oi, ${responsavelNome.split(' ')[0]}!` : 'Oi!';
    const trechoSaldo =
      saldo && saldo.saldoDisponivel !== null
        ? `Hoje o saldo da conta de anúncios da *${contaNome}* está em *${dinheiroExato(saldo.saldoDisponivel)}*${saldo.diasRestantes !== null ? ` (cerca de ${saldo.diasRestantes.toFixed(1).replace('.', ',')} dias no ritmo atual)` : ''}.`
        : `Passando para alinharmos a recarga programada de anúncios da *${contaNome}*.`;

    const trechoValor = valorPadrao ? ` no valor habitual de *${dinheiro(valorPadrao)}*` : '';
    const trechoComo =
      metodo === 'pix_agencia_gera'
        ? `Posso gerar o código PIX da recarga${trechoValor} para você pagar hoje e as campanhas seguirem rodando sem pausa?`
        : metodo === 'pix_cliente_direto'
          ? `Consegue fazer a recarga via PIX${trechoValor} no Gerenciador para os anúncios seguirem rodando sem pausa?`
          : metodo === 'pix_para_agencia'
            ? `Podemos fazer o PIX da recarga${trechoValor} para abastecermos a conta hoje sem parar as campanhas?`
            : metodo === 'boleto_meta'
              ? `Posso emitir e te mandar o boleto da recarga${trechoValor} hoje? Como o boleto leva até 2 dias úteis para compensar, já garantimos que a conta não pare.`
              : `Passando para conferirmos a recarga${trechoValor} para manter as campanhas ativas sem interrupção.`;

    const texto = `${saudacaoNome} Tudo bem? Aqui é da Psy Comunic.\n\n${trechoSaldo}\n\n${trechoComo}`;
    linkWhatsapp = `https://wa.me/${foneCompleto}?text=${encodeURIComponent(texto)}`;
  }

  return {
    configurada: Boolean(config),
    responsavelNome,
    responsavelCargo,
    responsavelWhatsapp,
    metodoRotulo: rotuloMetodoRecarga[metodo],
    metodoCurto: metodoCurtoDe(metodo),
    frequenciaRotulo: rotuloFrequenciaRecarga[frequencia],
    valorPadrao,
    antecedenciaDias: antecedencia,
    diaIdealIso,
    diaIdealRotulo,
    diaIdealExplicacao,
    dataZeraIso,
    dataZeraRotulo,
    urgencia,
    linkWhatsapp,
    observacoes: config?.observacoes ?? null,
  };
}
