import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { diagnosticarRecargaCliente } from './recarga-midia.ts';
import type { SaldoContaMidia, ConfigRecargaMidia } from '../dados/tipos.ts';

const saldoMock = (parcial: Partial<SaldoContaMidia>): SaldoContaMidia => ({
  contaId: '00000000-0000-0000-0000-000000000001',
  contaNome: 'Chalés Encantos',
  adAccountId: 'act_123',
  adAccountNome: 'CA 01',
  ativaNaMeta: true,
  modalidade: 'pre_pago',
  saldoDisponivel: 300,
  faturaAberta: null,
  textoFontePagamento: 'PIX',
  gastoMedioDiario: 50,
  diasRestantes: 6,
  nivel: 'saudavel',
  resumo: 'Restam 6 dias',
  verificadoEm: '2026-12-04T12:00:00Z',
  ...parcial,
});

describe('diagnosticarRecargaCliente', () => {
  it('calcula dia ideal com 2 dias de antecedência para PIX sem deixar campanha parar', () => {
    const cfg: ConfigRecargaMidia = {
      responsavelNome: 'Bruno',
      responsavelWhatsapp: '(47) 99911-2233',
      responsavelCargo: 'Sócio',
      metodoPagamento: 'pix_agencia_gera',
      frequencia: 'conforme_saldo',
      diaPreferido: null,
      valorPadrao: 500,
      antecedenciaDias: 2,
      observacoes: null,
    };

    const diag = diagnosticarRecargaCliente({
      hoje: '2026-12-04',
      contaNome: 'Chalés Encantos',
      saldo: saldoMock({ diasRestantes: 6, saldoDisponivel: 300 }),
      config: cfg,
    });

    assert.equal(diag.diaIdealIso, '2026-12-08');
    assert.equal(diag.dataZeraIso, '2026-12-10');
    assert.equal(diag.urgencia, 'em_dia');
    assert.ok(diag.linkWhatsapp?.includes('wa.me/5547999112233'));
    assert.ok(decodeURIComponent(diag.linkWhatsapp ?? '').includes('Oi, Bruno!'));
  });

  it('antecipa o pedido em 3 dias quando o cliente paga por boleto bancário', () => {
    const cfg: ConfigRecargaMidia = {
      responsavelNome: 'Mariana',
      responsavelWhatsapp: '47988887777',
      responsavelCargo: 'Financeiro',
      metodoPagamento: 'boleto_meta',
      frequencia: 'conforme_saldo',
      diaPreferido: null,
      valorPadrao: 1000,
      antecedenciaDias: 3,
      observacoes: null,
    };

    const diag = diagnosticarRecargaCliente({
      hoje: '2026-12-04',
      contaNome: 'Loja Exemplo',
      saldo: saldoMock({ diasRestantes: 2.8, saldoDisponivel: 280, nivel: 'atencao' }),
      config: cfg,
    });

    assert.equal(diag.urgencia, 'pedir_hoje');
    assert.equal(diag.diaIdealIso, '2026-12-04');
  });

  it('usa o dia fixo da semana quando não há API de saldo conectada', () => {
    const cfg: ConfigRecargaMidia = {
      responsavelNome: 'Carlos',
      responsavelWhatsapp: null,
      responsavelCargo: null,
      metodoPagamento: 'pix_cliente_direto',
      frequencia: 'semanal',
      diaPreferido: 1, // Segunda-feira (04/12/2026 é sexta -> próxima segunda é 07/12/2026)
      valorPadrao: 350,
      antecedenciaDias: 2,
      observacoes: null,
    };

    const diag = diagnosticarRecargaCliente({
      hoje: '2026-12-04',
      contaNome: 'My iPhone',
      saldo: null,
      config: cfg,
    });

    assert.equal(diag.diaIdealIso, '2026-12-07');
    assert.equal(diag.urgencia, 'em_dia');
  });
});
