import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  lerSubcontasDeIdentificador,
  serializarSubcontasParaIdentificador,
  interpretarTextoEmLoteSubcontas,
  mesclarSubcontas,
  somarLinhasMetricasDiarias,
  prefixarCampanhaComSubconta,
  extrairSubcontaDeCampanha,
  mapaSaldoMaisUrgentePorConta,
} from './subcontas-midia.ts';
import type { SaldoContaMidia } from '../dados/tipos.ts';

describe('subcontas-midia (multi-vendedor por cliente)', () => {
  it('mantém compatibilidade total com ID único legado sem rótulo', () => {
    const lidas = lerSubcontasDeIdentificador('act_1223542115244277', 'meta_ads');
    assert.equal(lidas.length, 1);
    assert.equal(lidas[0].id, '1223542115244277');
    assert.equal(lidas[0].rotulo, null);
    assert.equal(lidas[0].ativa, true);

    const salvo = serializarSubcontasParaIdentificador(lidas, 'meta_ads');
    assert.equal(salvo, '1223542115244277');
  });

  it('interpreta lote colado com nomes de vendedores e códigos do Gerenciador da Meta', () => {
    const texto = `
      LEONARDO - 1607 (1327482910123)
      Kaylane: act_1676619283456
      act_1772681920111 - Thalita
      8540541234999
    `;
    const lista = interpretarTextoEmLoteSubcontas(texto, 'meta_ads');
    assert.equal(lista.length, 4);
    assert.deepEqual(
      lista.map((x) => ({ id: x.id, rotulo: x.rotulo })),
      [
        { id: '1327482910123', rotulo: 'LEONARDO - 1607' },
        { id: '1676619283456', rotulo: 'Kaylane' },
        { id: '1772681920111', rotulo: 'Thalita' },
        { id: '8540541234999', rotulo: null },
      ],
    );
  });

  it('mescla novas contas de vendedores sem apagar as já cadastradas', () => {
    const iniciais = lerSubcontasDeIdentificador('1327482910123', 'meta_ads');
    const mescladas = mesclarSubcontas(
      iniciais,
      [
        { id: 'act_1327482910123', rotulo: 'Leonardo', ativa: true },
        { id: 'act_1676619283456', rotulo: 'Kaylane', ativa: true },
      ],
      'meta_ads',
    );
    assert.equal(mescladas.length, 2);
    assert.equal(mescladas[0].rotulo, 'Leonardo');
    assert.equal(mescladas[1].rotulo, 'Kaylane');

    const json = serializarSubcontasParaIdentificador(mescladas, 'meta_ads');
    const relidas = lerSubcontasDeIdentificador(json, 'meta_ads');
    assert.equal(relidas.length, 2);
    assert.equal(relidas[0].rotulo, 'Leonardo');
    assert.equal(relidas[1].id, '1676619283456');
  });

  it('soma métricas diárias de múltiplos vendedores no mesmo dia sem sobrescrever', () => {
    const somadas = somarLinhasMetricasDiarias([
      { dia: '2026-12-10', canal: 'meta', investimento: 120.5, conversas: 15, cliques: 80, impressoes: 4000 },
      { dia: '2026-12-10', canal: 'meta', investimento: 89.25, conversas: 11, cliques: 60, impressoes: 3100 },
      { dia: '2026-12-11', canal: 'meta', investimento: 100, conversas: 12, cliques: 50, impressoes: 2500 },
    ]);

    assert.equal(somadas.length, 2);
    assert.equal(somadas[0].dia, '2026-12-10');
    assert.equal(somadas[0].investimento, 209.75);
    assert.equal(somadas[0].conversas, 26);
    assert.equal(somadas[0].cliques, 140);
    assert.equal(somadas[0].impressoes, 7100);
  });

  it('prefixa e extrai o vendedor do nome da campanha de forma idempotente', () => {
    const p1 = prefixarCampanhaComSubconta('[MR GROW] [MSG-WPP]', 'Kaylane');
    const p2 = prefixarCampanhaComSubconta(p1, 'Kaylane');
    assert.equal(p1, p2);

    const extraido = extrairSubcontaDeCampanha(p2);
    assert.equal(extraido.subconta, 'Kaylane');
    assert.equal(extraido.nomeLimpo, '[MR GROW] [MSG-WPP]');
  });

  it('preserva o saldo mais urgente quando o cliente possui várias subcontas', () => {
    const base: Omit<SaldoContaMidia, 'adAccountId' | 'adAccountNome' | 'nivel' | 'saldoDisponivel'> = {
      contaId: 'c1',
      contaNome: 'MY IPHONE',
      ativaNaMeta: true,
      modalidade: 'pre_pago',
      faturaAberta: null,
      textoFontePagamento: null,
      gastoMedioDiario: 100,
      diasRestantes: 1,
      resumo: '',
      verificadoEm: '2026-12-11T12:00:00Z',
    };
    const { principalPorConta, todosPorConta } = mapaSaldoMaisUrgentePorConta([
      { ...base, adAccountId: '1', adAccountNome: 'Leonardo', nivel: 'zerado', saldoDisponivel: 0 },
      { ...base, adAccountId: '2', adAccountNome: 'Kaylane', nivel: 'saudavel', saldoDisponivel: 600 },
    ]);

    assert.equal(principalPorConta.get('c1')?.adAccountNome, 'Leonardo');
    assert.equal(todosPorConta.get('c1')?.length, 2);
  });
});
