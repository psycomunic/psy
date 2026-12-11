import Link from 'next/link';
import {
  listarContas,
  listarContratos,
  listarLeads,
  listarEquipe,
  listarAuditoria,
  listarFunil,
  interacoesDosLeads,
  listarProspeccao,
  resumoOperacionalPorConta,
  listarConfigsRecargaMidia,
  contatosPrincipaisDasContas,
} from '@/lib/dados/consultas';
import { consultarSaldosMidia } from '@/lib/ingestao/saldos';
import { mapaSaldoMaisUrgentePorConta } from '@/lib/dominio/subcontas-midia';
import { diagnosticarRecargaCliente } from '@/lib/dominio/recarga-midia';
import { Kpi, SeloSituacao, Progresso, AvisoProcedencia, Secao, Tabela, th, td } from '../base';
import { CORES_SITUACAO } from '../paleta';
import { rotuloEstagio } from '@/lib/dados/tipos';
import { dinheiro, dinheiroCurto, dinheiroExato, numero, contagemCurta, vezes } from '@/lib/formato';
import { resolverPerfil, rotuloPerfilMetrica } from '@/lib/dominio/perfis-metrica';
import { resumirMetaNaCarteira } from '@/lib/dominio/diagnostico-cliente';
import { rotuloPapel, type Papel } from '@/lib/papeis';
import {
  FormNovaConta,
  FormNovoUsuario,
  FormMeta,
  BotaoAcesso,
  LojasDaPessoa,
  FormTransferencia,
} from '../Formularios';
import { Kanban } from '../Kanban';
import { FormLead } from '../FormLead';
import { BotaoExcluirCliente, BotaoConfigurarRecarga } from '../FormFichaCliente';
import { BotaoMensalidadeRapida } from '../FormContrato';
import { hojeBR } from '@/lib/datas';
import { previsaoPonderada, leadParado } from '@/lib/dominio/metricas.ts';

/* ================================================================== */
/* CRM: o funil                                                        */
/* ================================================================== */

export async function Crm({ papel, abrir }: { papel: Papel; abrir?: string }) {
  const [
    { dados: leads, procedencia },
    { dados: funil },
    { dados: conversas },
    { dados: prospectos },
  ] = await Promise.all([
    listarLeads(),
    listarFunil(),
    interacoesDosLeads(),
    listarProspeccao(),
  ]);

  /* A pesquisa indexada por lead, e não uma consulta por ficha aberta.
     Objeto simples, e não Map: atravessa a fronteira servidor →
     cliente, e o React serializa objeto enquanto Map vira `{}`. */
  const pesquisas = Object.fromEntries(prospectos.map((p) => [p.leadId, p]));

  const podeEditar =
    ['administrador', 'gestor', 'comercial'].includes(papel) && procedencia === 'banco';

  const abertos = leads.filter((l) => l.estagio !== 'ganho' && l.estagio !== 'perdido');
  const ganhos = leads.filter((l) => l.estagio === 'ganho');

  /* A soma de TODOS os abertos saiu daqui de propósito: ela juntava
     mensalidade com pagamento único. As duas somas separadas estão
     logo abaixo. */

  const parados = abertos.filter((l) => leadParado(l.diasNoEstagio, l.estagio));

  /*
    Quantos dos abertos TÊM valor estimado.

    O cartão de dinheiro precisa dizer sobre quantos leads ele fala.
    "R$ 16,6 mil em jogo" com 54 leads abertos sugere uma média de R$
    300 por lead; a verdade é que quatro leads carregam o valor inteiro
    e cinquenta ainda não foram orçados. Sem esta linha, o número
    engana para baixo.
  */
  const comValor = abertos.filter((l) => (l.valorFee ?? 0) > 0);
  const emNegociacao = abertos.filter((l) => l.estagio === 'negociacao').length;

  /*
    OS DOIS DINHEIROS DO FUNIL

    Mensalidade e trabalho avulso vivem no mesmo quadro e nunca na
    mesma soma. Um site de R$ 3.500 somado a um fee de R$ 5.000
    produziria "R$ 8.500" sem unidade, que não é por mês nem uma vez: é
    um número que não existe.

    É a mesma regra que a proposta já segue em `src/dados/servicos.ts`,
    agora valendo também aqui, que era o último lugar onde o dinheiro
    da casa ainda se misturava.
  */
  const mensais = abertos.filter((l) => l.cobranca === 'mensal');
  const projetos = abertos.filter((l) => l.cobranca === 'projeto');
  const somar = (ls: typeof abertos) => ls.reduce((t, l) => t + (l.valorFee ?? 0), 0);
  const pond = (ls: typeof abertos) =>
    previsaoPonderada(ls.map((l) => ({ valorFee: l.valorFee, probabilidade: l.probabilidade })));

  /* Ciclo de venda: quantos dias, em média, do primeiro contato ao
     ganho. Só faz sentido sobre quem já foi ganho — a média incluindo
     quem ainda está negociando mediria o tempo até HOJE, e não até o
     fechamento. */
  /* `diasDesdeEntrada` vem pronto da camada de dados. Calcular aqui
     exigiria Date.now() durante o render, que e chamada impura: em
     componente de cliente causaria divergencia de hidratacao, e a regra
     do React vale para os dois casos. */
  const cicloDias =
    ganhos.length > 0
      ? Math.round(ganhos.reduce((s, l) => s + l.diasDesdeEntrada, 0) / ganhos.length)
      : null;

  /* Conversão de ganho sobre o que já foi DECIDIDO, e não sobre a base
     inteira. Contar os que ainda estão em negociação como derrota
     rebaixa a taxa artificialmente. */
  const decididos = leads.filter((l) => l.estagio === 'ganho' || l.estagio === 'perdido');
  const taxaGanho = decididos.length > 0
    ? Number(((100 * ganhos.length) / decididos.length).toFixed(0))
    : null;

  /* De onde os leads vêm, contando só os que ainda estão em jogo.
     Somar os perdidos misturaria a pergunta "o que funciona" com a
     pergunta "o que já acabou". */
  const porOrigem = new Map<string, { n: number; valor: number }>();
  for (const l of abertos) {
    const chave = l.origem?.trim() || 'sem origem';
    const atual = porOrigem.get(chave) ?? { n: 0, valor: 0 };
    porOrigem.set(chave, { n: atual.n + 1, valor: atual.valor + (l.valorFee ?? 0) });
  }
  const origens = [...porOrigem.entries()].sort((a, b) => b[1].n - a[1].n);

  return (
    <>
      <AvisoProcedencia procedencia={procedencia} />

      {podeEditar ? (
        <div className="mt-8">
          <FormLead />
        </div>
      ) : null}

      <Secao titulo="O funil hoje">
        {/*
          OS QUATRO NÚMEROS, E O QUE CADA UM NÃO PODE DIZER

          "Em negociação: 54" estava aqui, e logo abaixo o quadro tinha
          uma coluna chamada NEGOCIAÇÃO com 4. A mesma palavra para duas
          contas diferentes, a um palmo de distância. Agora o rótulo é
          "No funil", e o apoio diz quantos estão de fato negociando.

          Cartão vazio também foi tratado. Taxa de ganho sem nenhum lead
          decidido não é "—": é uma conta que ainda não tem como
          existir, e dizer isso em uma linha vale mais que o traço.
        */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi
            rotulo="Em jogo por mês"
            valor={dinheiroCurto(somar(mensais))}
            apoio={`Ponderado pela probabilidade: ${dinheiroCurto(pond(mensais))}. ${
              mensais.length
            } ${mensais.length === 1 ? 'lead de mensalidade' : 'leads de mensalidade'}, ${
              comValor.filter((l) => l.cobranca === 'mensal').length
            } com valor estimado.`}
          />
          <Kpi
            rotulo="Em jogo em projetos"
            valor={projetos.length === 0 ? 'nenhum' : dinheiroCurto(somar(projetos))}
            apoio={
              projetos.length === 0
                ? 'Trabalho avulso de pagamento único: site, landing page, identidade visual, SEO. Marque a cobrança ao criar o lead.'
                : `Pagamento único, e por isso fora da conta mensal. Ponderado: ${dinheiroCurto(
                    pond(projetos),
                  )}. ${projetos.length} ${projetos.length === 1 ? 'lead' : 'leads'}.`
            }
          />
          <Kpi
            rotulo="No funil"
            valor={String(abertos.length)}
            apoio={`Leads ainda não decididos, em todos os estágios. ${emNegociacao} ${
              emNegociacao === 1 ? 'está em negociação' : 'estão em negociação'
            }.`}
          />
          <Kpi
            rotulo="Taxa de ganho"
            valor={taxaGanho === null ? 'sem histórico' : `${taxaGanho}%`}
            apoio={
              taxaGanho === null
                ? 'Aparece quando o primeiro lead for ganho ou perdido'
                : `Sobre os ${decididos.length} leads já decididos, e não sobre a base inteira`
            }
          />
        </div>
      </Secao>

      {/* O que exige ação vem ANTES do quadro: quem abre o CRM de manhã
          precisa saber o que travou, e não admirar o funil. */}
      {parados.length > 0 ? (
        <Secao
          titulo={`${parados.length} ${parados.length === 1 ? 'lead parado' : 'leads parados'}`}
          apoio="Sete dias no mesmo estágio. Não é prazo de vendas, é limiar de esquecimento."
        >
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {parados
              .sort((a, b) => b.diasNoEstagio - a.diasNoEstagio)
              .map((l) => (
                <li key={l.id} className="cartao flex items-center gap-4 p-4">
                  <span aria-hidden className="text-sm" style={{ color: CORES_SITUACAO.atencao }}>▲</span>
                  <div className="min-w-0 grow">
                    <p className="truncate text-sm font-semibold">{l.empresa ?? l.nome}</p>
                    <p className="mt-0.5 text-xs text-cinza">
                      {rotuloEstagio[l.estagio]} · {l.diasNoEstagio} dias
                    </p>
                  </div>
                  <span className="tabular shrink-0 text-xs text-neve">
                    {dinheiroCurto(l.valorFee ?? 0)}
                  </span>
                </li>
              ))}
          </ul>
        </Secao>
      ) : null}

      <Secao
        titulo="Funil"
        apoio={
          podeEditar
            ? 'Arraste um card para mudar de estágio. Clique para abrir a ficha.'
            : 'Clique num card para abrir a ficha.'
        }
      >
        <Kanban
          leads={leads}
          podeEditar={podeEditar}
          /* Apagar é só do administrador, e não de quem edita o funil.
             A ação recusa de novo no servidor, e a política
             `lead_admin_exclui` recusaria uma terceira vez: isto aqui
             existe para não mostrar botão que não funciona. */
          podeExcluir={papel === 'administrador' && procedencia === 'banco'}
          abrir={abrir}
          interacoes={conversas}
          pesquisas={pesquisas}
        />
      </Secao>

      {/* O ciclo de venda saiu dos cartões e veio para cá, onde a
          seção já fala de tempo. Como cartão, ele passava a maior parte
          da vida mostrando um traço, porque só existe depois do
          primeiro ganho. */}
      <Secao
        titulo="Tempo em cada estágio"
        apoio={
          cicloDias === null
            ? 'Onde o funil trava. O ciclo médio de venda aparece aqui depois do primeiro lead ganho.'
            : `Onde o funil trava. Do primeiro contato ao ganho, a média é de ${cicloDias} dias.`
        }
      >
        <Tabela>
          <caption className="sr-only">Quantidade, valor e tempo médio por estágio</caption>
          <thead>
            <tr>
              <th scope="col" className={th}>Estágio</th>
              <th scope="col" className={th}>Leads</th>
              {/* Duas colunas de dinheiro, e não uma. Mensalidade e
                  obra de entrega única não se somam, e a tabela é o
                  lugar onde a soma errada passaria despercebida. */}
              <th scope="col" className={th}>Por mês</th>
              <th scope="col" className={th}>Projeto</th>
              <th scope="col" className={th}>Dias médios</th>
              <th scope="col" className={th}>Parados</th>
            </tr>
          </thead>
          <tbody>
            {funil.map((f) => (
              <tr key={f.estagio}>
                <th scope="row" className={`${td} font-normal text-branco`}>
                  {rotuloEstagio[f.estagio]}
                </th>
                <td className={`${td} tabular`}>{f.quantidade}</td>
                <td className={`${td} tabular`}>
                  {f.valorMensal > 0 ? dinheiro(f.valorMensal) : '—'}
                </td>
                <td className={`${td} tabular`}>
                  {f.valorProjeto > 0 ? dinheiro(f.valorProjeto) : '—'}
                </td>
                <td className={`${td} tabular`}>{f.diasMedios === null ? '—' : f.diasMedios}</td>
                <td className={`${td} tabular`}>
                  {f.parados > 0 ? (
                    <span style={{ color: CORES_SITUACAO.atencao }} className="font-semibold">▲ {f.parados}</span>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Tabela>
      </Secao>

      {origens.length > 0 ? (
        <Secao
          titulo="De onde eles vêm"
          apoio="Só os leads ainda em jogo. Somar os perdidos misturaria o que funciona com o que já acabou."
        >
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {origens.map(([origem, d]) => {
              const fatia = abertos.length > 0 ? (d.n / abertos.length) * 100 : 0;
              return (
                <li key={origem} className="cartao p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-semibold text-branco">{origem}</span>
                    <span className="tabular text-sm text-neve">
                      {d.n} {d.n === 1 ? 'lead' : 'leads'}
                    </span>
                  </div>
                  {/* Barra e número juntos: a barra sozinha não se cita
                      numa reunião, e o número sozinho não se compara de
                      relance entre seis linhas. */}
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-magenta"
                      style={{ width: `${fatia}%` }}
                    />
                  </div>
                  <p className="mt-2.5 flex items-baseline justify-between gap-3 text-xs text-cinza">
                    <span>{fatia.toFixed(0)}% do funil aberto</span>
                    <span className="tabular">{dinheiroCurto(d.valor)} em jogo</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </Secao>
      ) : null}

      {leads.some((l) => l.estagio === 'perdido') ? (
        <Secao
          titulo="Por que perdemos"
          apoio="O padrão só aparece com o motivo registrado. É por isso que ele é obrigatório."
        >
          <ul className="space-y-2">
            {leads
              .filter((l) => l.estagio === 'perdido')
              .map((l) => (
                <li key={l.id} className="cartao flex flex-wrap gap-x-4 gap-y-1 px-5 py-4">
                  <span className="font-semibold">{l.empresa ?? l.nome}</span>
                  <span className="text-sm text-cinza">{l.motivoPerda ?? 'sem motivo registrado'}</span>
                  <span className="tabular ml-auto text-sm text-cinza">
                    {dinheiro(l.valorFee)}
                  </span>
                </li>
              ))}
          </ul>
        </Secao>
      ) : null}
    </>
  );
}

/* ================================================================== */
/* Contas                                                              */
/* ================================================================== */

export async function Contas({ papel }: { papel: Papel }) {
  const podeVerFinanceiro = papel === 'administrador' || papel === 'financeiro';
  const [
    { dados: contas, procedencia },
    { dados: contratos },
    operacaoPorConta,
    saldosMidia,
    configsRecarga,
    contatosPrincipais,
  ] = await Promise.all([
    listarContas(),
    podeVerFinanceiro
      ? listarContratos()
      : Promise.resolve({ dados: [], procedencia: 'banco' as const }),
    resumoOperacionalPorConta(),
    consultarSaldosMidia({
      notificarNoPainel: false,
      notificarNoWhatsapp: false,
      notificarNoEmail: false,
    }),
    listarConfigsRecargaMidia(),
    contatosPrincipaisDasContas(),
  ]);
  const hoje = hojeBR();
  const podeEscrever = papel === 'administrador' && procedencia === 'banco';
  const podeEditarOperacao =
    ['administrador', 'gestor', 'operador', 'comercial'].includes(papel) && procedencia === 'banco';
  const podeEditarFinanceiro = podeVerFinanceiro && procedencia === 'banco';
  const { principalPorConta: saldoPorConta } = mapaSaldoMaisUrgentePorConta(saldosMidia);
  const contratoPorConta = new Map<string, (typeof contratos)[number]>();
  for (const ct of contratos) {
    if (ct.fim && ct.fim < hoje) continue;
    const jaTem = contratoPorConta.get(ct.contaId);
    if (!jaTem || (!ct.futuro && jaTem.futuro)) {
      contratoPorConta.set(ct.contaId, ct);
    }
  }
  const feeTotalMensal = [...contratoPorConta.values()].reduce((s, c) => s + c.feeMensal, 0);

  const verbaTotalMes = contas.reduce((s, c) => s + c.investimento, 0);
  const tarefasAbertasTotal = Object.values(operacaoPorConta).reduce(
    (s, o) => s + o.tarefasAbertas,
    0,
  );
  const projetosAtivosTotal = Object.values(operacaoPorConta).reduce(
    (s, o) => s + o.projetosAtivos,
    0,
  );
  const contasComAcaoUrgente = contas.filter((c) => {
    const op = operacaoPorConta[c.id];
    const sd = saldoPorConta.get(c.id);
    return (
      c.situacao === 'critico' ||
      (op && (op.tarefasAtrasadas > 0 || op.projetosComAlteracao > 0)) ||
      (sd && (sd.nivel === 'zerado' || sd.nivel === 'critico'))
    );
  }).length;

  return (
    <>
      <AvisoProcedencia procedencia={procedencia} />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          rotulo="Clientes na carteira"
          valor={String(contas.length)}
          apoio="Clique em qualquer cliente para abrir a Ficha 360°"
        />
        <Kpi
          rotulo="Pedem ação hoje"
          valor={String(contasComAcaoUrgente)}
          apoio="Saldo baixo, tarefa atrasada, alteração ou sinal crítico"
        />
        <Kpi
          rotulo="Verba investida no mês"
          valor={dinheiro(verbaTotalMes)}
          apoio="Soma da mídia paga sincronizada no mês corrente"
        />
        <Kpi
          rotulo={podeVerFinanceiro ? 'Ganhos mensais na carteira' : 'Em execução na equipe'}
          valor={
            podeVerFinanceiro
              ? dinheiro(feeTotalMensal)
              : `${tarefasAbertasTotal} tar. · ${projetosAtivosTotal} proj.`
          }
          apoio={
            podeVerFinanceiro
              ? `${contratoPorConta.size} de ${contas.length} clientes com mensalidade ativa`
              : 'Tarefas abertas e entregas ativas nas contas'
          }
        />
      </div>

      {podeEscrever ? (
        <div className="mt-6 grid gap-4">
          <FormNovaConta />
          <FormMeta contas={contas.map((c) => ({ id: c.id, nome: c.nome }))} />
        </div>
      ) : null}

      <Secao
        titulo="Carteira de clientes"
        apoio="Cada cliente é acompanhado pela régua do próprio nicho: conversas, reservas confirmadas, leads, vendas, saldo pré-pago e pendências."
      >
        <Tabela>
          <caption className="sr-only">
            Clientes ativos com situação, saldo, resultado, verba, metas e operação ativa
          </caption>
          <thead>
            <tr>
              <th scope="col" className={th}>Cliente</th>
              {podeVerFinanceiro ? <th scope="col" className={th}>Mensalidade & Serviço</th> : null}
              <th scope="col" className={th}>Saúde</th>
              <th scope="col" className={th}>Saldo & Recarga</th>
              <th scope="col" className={th}>Resultado no mês</th>
              <th scope="col" className={th}>Verba</th>
              <th scope="col" className={th}>Meta do mês</th>
              <th scope="col" className={th}>Operação</th>
              <th scope="col" className={th}></th>
            </tr>
          </thead>
          <tbody>
            {[...contas]
              .sort((a, b) => b.investimento - a.investimento || b.receita - a.receita)
              .map((c) => {
                const vende = c.tipo === 'ecommerce';
                const perfil = resolverPerfil(c.perfilMetrica, c.tipo);
                const op = operacaoPorConta[c.id];
                const saldo = saldoPorConta.get(c.id);
                const metaInfo = resumirMetaNaCarteira(c);

                const corSaldo =
                  saldo?.nivel === 'zerado' || saldo?.nivel === 'critico'
                    ? CORES_SITUACAO.critico
                    : saldo?.nivel === 'atencao'
                      ? CORES_SITUACAO.atencao
                      : CORES_SITUACAO.saudavel;

                const resultadoTrf =
                  perfil === 'leads'
                    ? `${numero(c.leadsCaptados)} leads`
                    : perfil === 'branding'
                      ? `${contagemCurta(c.alcance)} alcance`
                      : `${numero(c.conversas)} conversas`;

                return (
                  <tr key={c.id}>
                    <th scope="row" className={`${td} font-normal`}>
                      <Link
                        href={`/painel/contas?ficha=${c.id}`}
                        className="font-semibold text-branco underline-offset-4 hover:underline"
                      >
                        {c.nome}
                      </Link>
                      <span className="mt-1 block font-mono text-[0.7rem] uppercase tracking-[0.12em] text-cinza">
                        {[
                          rotuloPerfilMetrica[perfil],
                          c.segmento,
                          vende ? c.plataforma : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </th>
                    {podeVerFinanceiro ? (
                      <td className={`${td} min-w-[11.5rem]`}>
                        {(() => {
                          const ct = contratoPorConta.get(c.id);
                          if (ct) {
                            return (
                              <div className="space-y-1">
                                <div className="flex items-baseline gap-2">
                                  <span className="tabular font-semibold text-branco">
                                    {dinheiro(ct.feeMensal)}
                                  </span>
                                  <span className="text-[0.68rem] text-cinza">dia {ct.diaVencimento}</span>
                                </div>
                                <span className="block max-w-[14rem] truncate text-xs text-cinza">
                                  {ct.plano}
                                </span>
                                {podeEditarFinanceiro ? (
                                  <BotaoMensalidadeRapida
                                    contaId={c.id}
                                    nomeCliente={c.nome}
                                    servicoAtual={ct.plano}
                                    feeAtual={ct.feeMensal}
                                    diaAtual={ct.diaVencimento}
                                    rotuloBotao="Editar"
                                  />
                                ) : null}
                              </div>
                            );
                          }
                          return podeEditarFinanceiro ? (
                            <BotaoMensalidadeRapida contaId={c.id} nomeCliente={c.nome} />
                          ) : (
                            <span className="text-xs text-cinza">—</span>
                          );
                        })()}
                      </td>
                    ) : null}
                    <td className={td}><SeloSituacao situacao={c.situacao} /></td>
                    <td className={`${td} min-w-[14rem]`}>
                      {(() => {
                        const cfgRecarga = configsRecarga[c.id] ?? null;
                        const contatoPrinc = contatosPrincipais[c.id] ?? null;
                        const diagRecarga = diagnosticarRecargaCliente({
                          hoje,
                          contaNome: c.nome,
                          saldo,
                          config: cfgRecarga,
                          contatoFallback: contatoPrinc,
                        });

                        const corDia =
                          diagRecarga.urgencia === 'pedir_hoje'
                            ? CORES_SITUACAO.critico
                            : diagRecarga.urgencia === 'amanha' ||
                                diagRecarga.urgencia === 'proximos_dias'
                              ? CORES_SITUACAO.atencao
                              : CORES_SITUACAO.saudavel;

                        return (
                          <div className="space-y-1">
                            {saldo ? (
                              <div className="flex items-baseline gap-2">
                                <span className="tabular font-semibold text-branco">
                                  {saldo.modalidade === 'pre_pago' || saldo.saldoDisponivel !== null
                                    ? dinheiroExato(saldo.saldoDisponivel ?? 0)
                                    : 'Pós-pago'}
                                </span>
                                {saldo.diasRestantes !== null ? (
                                  <span
                                    className="text-[0.68rem] font-semibold"
                                    style={{ color: corSaldo }}
                                  >
                                    (~{saldo.diasRestantes.toFixed(1).replace('.', ',')}d)
                                  </span>
                                ) : null}
                              </div>
                            ) : null}

                            {cfgRecarga || saldo ? (
                              <>
                                <span
                                  className="block text-xs font-semibold"
                                  style={{ color: corDia }}
                                >
                                  Dia ideal: {diagRecarga.diaIdealRotulo}
                                </span>
                                <span className="block max-w-[16rem] truncate text-[0.7rem] text-cinza">
                                  {diagRecarga.responsavelNome
                                    ? `${diagRecarga.responsavelNome} · ${diagRecarga.metodoCurto}`
                                    : diagRecarga.metodoCurto}
                                  {diagRecarga.valorPadrao
                                    ? ` (${dinheiro(diagRecarga.valorPadrao)})`
                                    : ''}
                                </span>
                              </>
                            ) : null}

                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {diagRecarga.linkWhatsapp ? (
                                <a
                                  href={diagRecarga.linkWhatsapp}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[0.7rem] font-semibold text-[#059669] hover:underline"
                                >
                                  Pedir no WhatsApp →
                                </a>
                              ) : null}
                              {podeEditarOperacao ? (
                                <BotaoConfigurarRecarga
                                  contaId={c.id}
                                  nomeCliente={c.nome}
                                  atual={cfgRecarga}
                                  contatoSugerido={contatoPrinc}
                                  rotuloBotao={cfgRecarga ? 'Editar recarga' : '+ Regra recarga'}
                                />
                              ) : !cfgRecarga && !saldo ? (
                                <span className="text-cinza">—</span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })()}
                    </td>
                    <td className={`${td} tabular`}>
                      {vende ? (
                        <div>
                          <span className="text-neve">{dinheiro(c.receita)}</span>
                          {c.mer !== null ? (
                            <span className="block text-xs text-cinza">MER {vezes(c.mer)}</span>
                          ) : null}
                        </div>
                      ) : c.conversas > 0 || c.leadsCaptados > 0 || c.alcance > 0 || c.receita > 0 ? (
                        <div>
                          <span className="text-neve">{resultadoTrf}</span>
                          {c.receita > 0 ? (
                            <span className="block text-xs text-[#4ADE80]">
                              + {dinheiro(c.receita)} comercial
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-cinza">—</span>
                      )}
                    </td>
                    <td className={`${td} tabular`}>{dinheiro(c.investimento)}</td>
                    <td className={`${td} min-w-[11rem]`}>
                      {metaInfo.percentual !== null ? (
                        <div>
                          <Progresso percentual={metaInfo.percentual} />
                          <span className="mt-1 block text-[0.7rem] text-cinza">
                            {metaInfo.rotulo}
                          </span>
                        </div>
                      ) : (
                        <Link
                          href={`/painel/contas?ficha=${c.id}&aba=resumo#metas-cliente`}
                          className="text-xs text-cinza underline-offset-4 hover:text-magenta-texto hover:underline"
                        >
                          Definir meta →
                        </Link>
                      )}
                    </td>
                    <td className={td}>
                      {op && (op.tarefasAtrasadas > 0 || op.projetosComAlteracao > 0) ? (
                        <span className="inline-flex items-center rounded-full border border-[#FB7185]/40 bg-[#FB7185]/10 px-2.5 py-1 text-xs font-semibold text-[#FB7185]">
                          {op.tarefasAtrasadas > 0
                            ? `${op.tarefasAtrasadas} atrasada(s)`
                            : `${op.projetosComAlteracao} alteração`}
                        </span>
                      ) : op && (op.tarefasAbertas > 0 || op.projetosAtivos > 0) ? (
                        <span className="text-xs text-neve">
                          {op.tarefasAbertas > 0 ? `${op.tarefasAbertas} tar.` : ''}
                          {op.tarefasAbertas > 0 && op.projetosAtivos > 0 ? ' · ' : ''}
                          {op.projetosAtivos > 0 ? `${op.projetosAtivos} proj.` : ''}
                        </span>
                      ) : (
                        <span className="text-xs text-cinza">Em dia</span>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      <div className="flex items-center justify-end gap-3">
                        <Link
                          href={`/painel/contas?ficha=${c.id}`}
                          className="inline-flex min-h-[24px] items-center text-sm font-semibold text-magenta-texto hover:underline"
                        >
                          Ficha 360° →
                        </Link>
                        {podeEscrever ? (
                          <BotaoExcluirCliente contaId={c.id} nomeCliente={c.nome} />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </Tabela>
      </Secao>
    </>
  );
}


/* ================================================================== */
/* Equipe                                                              */
/* ================================================================== */

export async function Equipe({ papel, meuId }: { papel: Papel; meuId: string | null }) {
  const [{ dados: equipe, procedencia }, { dados: contas }] = await Promise.all([
    listarEquipe(),
    listarContas(),
  ]);
  const podeEscrever = papel === 'administrador' && procedencia === 'banco';
  const listaLojas = contas.map((c) => ({ id: c.id, nome: c.nome }));

  return (
    <>
      <AvisoProcedencia procedencia={procedencia} />

      {podeEscrever ? (
        <div className="mt-8 grid gap-4">
          <FormNovoUsuario contas={listaLojas} />
          <FormTransferencia
            pessoas={equipe.map((p) => ({
              id: p.id,
              nome: p.nome,
              contas: p.contas.length,
            }))}
          />
        </div>
      ) : null}

      <Secao
        titulo="Pessoas com acesso"
        apoio="O papel decide quais MÓDULOS a pessoa enxerga. As lojas decidem quais LINHAS ela recebe, e isso é aplicado no banco."
      >
        <Tabela>
          <caption className="sr-only">
            Usuários da plataforma, papéis e lojas às quais têm acesso
          </caption>
          <thead>
            <tr>
              <th scope="col" className={th}>Nome</th>
              <th scope="col" className={th}>Papel</th>
              <th scope="col" className={th}>Lojas</th>
              <th scope="col" className={th}>Situação</th>
              <th scope="col" className={th}></th>
            </tr>
          </thead>
          <tbody>
            {equipe.map((p) => (
              <tr key={p.id}>
                <th scope="row" className={`${td} font-normal`}>
                  <span className="font-semibold text-branco">{p.nome}</span>
                  <span className="mt-1 block text-xs text-cinza">{p.email}</span>
                </th>
                <td className={td}>{rotuloPapel[p.papel as Papel] ?? p.papel}</td>
                <td className={`${td} min-w-[18rem]`}>
                  <LojasDaPessoa
                    usuarioId={p.id}
                    atuais={p.contas}
                    todas={listaLojas}
                    editavel={podeEscrever}
                  />
                </td>
                <td className={td}>
                  {/* Cor com FORMA junto: quem não distingue verde de
                      vermelho lê o símbolo e o texto. */}
                  <span
                    className="inline-flex items-center gap-2 font-medium"
                    style={{ color: p.ativo ? CORES_SITUACAO.saudavel : CORES_SITUACAO.sem_dado }}
                  >
                    <span aria-hidden className="text-[0.75rem]">{p.ativo ? '●' : '—'}</span>
                    {p.ativo ? 'Ativo' : 'Desativado'}
                  </span>
                </td>
                <td className={td}>
                  {podeEscrever ? (
                    <BotaoAcesso id={p.id} ativo={p.ativo} eVoce={p.id === meuId} />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </Tabela>
      </Secao>

      <Secao titulo="Como o acesso funciona">
        <div className="cartao space-y-4 p-6 text-sm leading-relaxed text-cinza">
          <p>
            O convite grava o papel e a loja em{' '}
            <code className="text-neve">app_metadata</code>, que o usuário não consegue
            editar, e um gatilho do banco cria o perfil no primeiro acesso. Por isso não
            existe cadastro aberto: quem se cadastrasse sozinho entraria sem papel e sem
            loja, e ficaria logado sem lugar nenhum.
          </p>
          <p>
            <strong className="text-neve">Desativar não apaga.</strong> O acesso é cortado
            na mesma sessão, sem esperar o próximo login, e o histórico da pessoa continua
            na auditoria. Excluir apagaria quem fez o quê.
          </p>
          <p>
            Um cliente precisa de ao menos uma loja. Tirar a última seria deixá-lo logado
            enxergando nada, então o sistema recusa e pede que você desative o acesso.
          </p>
        </div>
      </Secao>
    </>
  );
}

/* ================================================================== */
/* Auditoria                                                           */
/* ================================================================== */

/** Como um valor de banco vira algo legível numa linha de tabela. */
function valorLegivel(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'sim' : 'não';

  /*
    Coluna `jsonb` não vira texto legível, vira parede.

    O corpo de uma proposta tem nove chaves e várias listas dentro. Um
    `JSON.stringify` disso produzia uma linha de 367px que empurrava a
    página para 412px de largura, e era a única rota do painel que
    estourava a tela do celular.

    Pior: mesmo cabendo, ninguém lê um objeto serializado para descobrir
    o que mudou. Então o resumo diz o TAMANHO da mudança e nomeia os
    primeiros campos, que é a informação que a auditoria precisa dar:
    "mexeram no corpo, e mexeram nisto aqui".
  */
  if (typeof v === 'object') {
    if (Array.isArray(v)) return `${v.length} ${v.length === 1 ? 'item' : 'itens'}`;
    const chaves = Object.keys(v as Record<string, unknown>);
    if (chaves.length === 0) return 'vazio';
    const amostra = chaves.slice(0, 3).join(', ');
    return chaves.length > 3
      ? `${chaves.length} campos: ${amostra}…`
      : `${chaves.length} ${chaves.length === 1 ? 'campo' : 'campos'}: ${amostra}`;
  }

  const s = String(v);
  /* uuid inteiro numa célula empurra a tabela para o lado sem informar
     nada: os oito primeiros já servem para conferir. */
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s)) return `${s.slice(0, 8)}…`;

  /* Texto longo também empurra. 120 caracteres é o suficiente para
     reconhecer o que mudou sem transformar a linha num parágrafo. */
  return s.length > 120 ? `${s.slice(0, 120)}…` : s;
}

const ROTULO_ACAO: Record<string, string> = {
  insert: 'criou',
  update: 'alterou',
  delete: 'excluiu',
};

const ROTULO_TABELA: Record<string, string> = {
  conta: 'Loja',
  perfil: 'Usuário',
  acessos_conta: 'Acesso a loja',
  contrato: 'Contrato',
  fatura: 'Fatura',
  lancamento: 'Lançamento',
  proposta: 'Proposta',
  meta_conta: 'Meta',
  integracao: 'Integração',
};

const POR_PAGINA = 20;

export async function Auditoria({ pagina = 0 }: { pagina?: number }) {
  /* Pede UM a mais que a página para saber se existe próxima, sem
     gastar uma consulta de contagem. O extra é descartado antes de
     renderizar. */
  const { dados: bruto, procedencia } = await listarAuditoria(POR_PAGINA + 1, pagina);
  const temMais = bruto.length > POR_PAGINA;
  const registros = bruto.slice(0, POR_PAGINA);

  return (
    <>
      <AvisoProcedencia procedencia={procedencia} />

      <Secao
        titulo="Quem fez o quê"
        apoio="As tabelas sensíveis, da alteração mais recente para trás. O log não se altera nem se apaga: se desse para editar, não seria log."
      >
        {registros.length === 0 ? (
          <p className="cartao p-6 text-sm text-cinza">
            Nenhum registro ainda. A trilha começa na primeira alteração de contrato,
            fatura, acesso, integração ou meta.
          </p>
        ) : (
          <ol className="space-y-3">
            {registros.map((r) => (
              <li key={r.id} className="cartao p-5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-semibold text-branco">{r.autor ?? 'Sistema'}</span>
                  <span className="text-sm text-cinza">
                    {ROTULO_ACAO[r.acao] ?? r.acao}{' '}
                    <span className="text-neve">
                      {ROTULO_TABELA[r.tabela] ?? r.tabela}
                    </span>
                  </span>
                  <span className="ml-auto font-mono text-[0.75rem] uppercase tracking-[0.12em] text-cinza">
                    {new Date(r.em).toLocaleString('pt-BR', {
                      timeZone: 'America/Sao_Paulo',
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {/* `min-w-0` e `break-words` nos valores: sem os dois, um
                    texto sem espaço não quebra e empurra a linha inteira
                    para fora da tela, mesmo já resumido. */}
                {r.mudancas.length > 0 ? (
                  <ul className="mt-3 space-y-1.5 border-t border-fio pt-3">
                    {r.mudancas.slice(0, 6).map((m) => (
                      <li key={m.campo} className="flex flex-wrap items-baseline gap-2 text-xs">
                        <span className="flex-none font-mono uppercase tracking-[0.1em] text-cinza">
                          {m.campo}
                        </span>
                        <span className="min-w-0 break-words text-cinza line-through">
                          {valorLegivel(m.de)}
                        </span>
                        <span aria-hidden className="flex-none text-magenta-texto">→</span>
                        <span className="min-w-0 break-words text-neve">
                          {valorLegivel(m.para)}
                        </span>
                      </li>
                    ))}
                    {r.mudancas.length > 6 ? (
                      <li className="text-xs text-cinza">
                        e mais {r.mudancas.length - 6} campos
                      </li>
                    ) : null}
                  </ul>
                ) : null}
              </li>
            ))}
          </ol>
        )}

        {/* Navegação por página. Antes eram cem registros de uma vez, o
            que dava 27.711px de altura no celular e fazia desta a única
            rota do painel que estourava a largura da tela.

            Log não se lê rolando: se lê procurando uma alteração
            específica, e para isso a página precisa caber. */}
        {registros.length > 0 && (temMais || pagina > 0) ? (
          <nav
            aria-label="Páginas da auditoria"
            className="mt-5 flex items-center justify-between gap-4"
          >
            {pagina > 0 ? (
              <Link
                href={`/painel/auditoria?pagina=${pagina - 1}`}
                className="rounded-full border border-fio px-5 py-2.5 text-xs font-semibold text-neve transition-colors hover:bg-white/5"
              >
                ← Mais recentes
              </Link>
            ) : (
              <span />
            )}

            <span className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-cinza">
              página {pagina + 1}
            </span>

            {temMais ? (
              <Link
                href={`/painel/auditoria?pagina=${pagina + 1}`}
                className="rounded-full border border-fio px-5 py-2.5 text-xs font-semibold text-neve transition-colors hover:bg-white/5"
              >
                Mais antigos →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </Secao>
    </>
  );
}

/* ================================================================== */
/* Módulos ainda sem tela própria                                      */
/* ================================================================== */

export function EmConstrucao({ nome, itens }: { nome: string; itens: string[] }) {
  return (
    <Secao titulo={nome} apoio="Ainda não construído. O que vem aqui:">
      <ul className="grid gap-4 md:grid-cols-2">
        {itens.map((i) => (
          <li key={i} className="cartao px-6 py-5 text-neve">{i}</li>
        ))}
      </ul>
    </Secao>
  );
}
