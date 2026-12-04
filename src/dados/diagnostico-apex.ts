import 'server-only';

export type PrintAuditoria = {
  id: string;
  aba: string;
  titulo: string;
  arquivo: string;
  aspecto: 'retrato' | 'paisagem';
  gravidade: 'Crítico' | 'Alta prioridade';
  onde: string;
  problema: string;
  impacto: string;
  correcao: string;
  marcadores: { x: number; y: number; numero: string; legenda: string }[];
};

export type RoteiroUgc = {
  id: string;
  aba: string;
  titulo: string;
  perfilCriador: string;
  objetivo: string;
  etapas: { tempo: string; bloco: string; fala: string }[];
  entregavel: string;
};

export const dadosDiagnosticoApex = {
  cliente: 'Apex Nutrition',
  dominio: 'apexnutricao.com.br',
  instagram: '@apex_nutritionbr',
  cidade: 'Blumenau · SC',
  emitidaEm: '2026-12-04',
  validadeDias: 15,
  feeMensal: 'R$ 1.500',
  resumoCapa:
    'Auditoria técnica do site e do Instagram, validação do modelo UAU Box adaptado para nutrição personalizada e plano completo de assessoria em influência, UGC e tráfego pago.',

  prints: [
    {
      id: 'mobile-home',
      aba: '01 · Celular (Home)',
      titulo: 'Botões sobrepostos cobrindo o título e a chamada principal',
      arquivo: '/imagens/diagnosticos/apex/home-mobile-colisao.jpg',
      aspecto: 'retrato',
      gravidade: 'Alta prioridade',
      onde: 'apexnutricao.com.br no celular (390×844)',
      problema:
        'A aba fixa lateral "10% OFF" invade o texto principal ("LEVE SEU CORPO [A]O SEU ÁPICE"), enquanto o ícone do WhatsApp fica em cima da barra inferior "QUERO MINHA BOX". Cinco botões verdes disputam o clique na mesma tela.',
      impacto:
        'Mais de 85% dos cliques vindos de influenciadores e Instagram Ads chegam pelo celular. A poluição visual reduz a percepção de marca premium logo nos primeiros 3 segundos.',
      correcao:
        'Limpar elementos flutuantes concorrentes no mobile, deixar um único CTA principal fixo no rodapé e acionar o cupom de 10% OFF no momento certo de saída ou no remarketing.',
      marcadores: [
        { x: 14, y: 50, numero: '1', legenda: 'Aba 10% OFF corta a palavra "AO"' },
        { x: 86, y: 93, numero: '2', legenda: 'WhatsApp sobreposto à barra fixa' },
      ],
    },
    {
      id: 'quiz-pixel',
      aba: '02 · Quiz & Pixel Cego',
      titulo: 'Pixel desligado em /box/montar e 13 etapas sem capturar WhatsApp',
      arquivo: '/imagens/diagnosticos/apex/quiz-mobile-atrito.jpg',
      aspecto: 'retrato',
      gravidade: 'Crítico',
      onde: 'apexnutricao.com.br/box/montar (Anamnese Digital)',
      problema:
        'O código atual bloqueia o Meta Pixel (1468758344687760) e o GA4 exatamente nas rotas /box/montar e /conta. Além disso, a anamnese tem 13 etapas, aba lateral cobrindo o campo "Seu primeiro nome", exige criar login e não captura o WhatsApp no início.',
      impacto:
        'Qualquer campanha paga hoje roda 100% no escuro: a Meta não sabe quem abriu o quiz, quem concluiu e quem pagou a Box, e quem desiste na etapa 5 é perdido sem contato.',
      correcao:
        'Liberar eventos do Pixel e API de Conversões em todo o funil (QuizStart, Lead e Purchase), capturar nome + WhatsApp logo no passo inicial e acelerar o fechamento consultivo.',
      marcadores: [
        { x: 48, y: 21, numero: '1', legenda: '13 etapas e Pixel bloqueado na rota' },
        { x: 16, y: 50, numero: '2', legenda: 'Aba cobre o campo de nome' },
      ],
    },
    {
      id: 'instagram-marca',
      aba: '03 · Instagram Atual',
      titulo: '3 dos 4 vídeos ainda exibem a marca antiga (Protein Maxxing)',
      arquivo: '/imagens/diagnosticos/apex/instagram-grid.jpg',
      aspecto: 'paisagem',
      gravidade: 'Crítico',
      onde: 'instagram.com/apex_nutritionbr (67 seguidores · 0 Destaques)',
      problema:
        'Apenas o Reel mais recente traz a identidade Apex Nutrition. Os outros 3 vídeos da grade mostram caixas e chamadas da marca antiga ("Protein Maxxing" / proteinmaxxing.com.br), assim como os links de TikTok e Reclame Aqui no rodapé do site, sem Destaques explicativos.',
      impacto:
        'Suplemento exige confiança máxima. Quando o público frio clica no anúncio para conferir o perfil e vê dois nomes de empresa diferentes e zero Destaques de clientes ou CRN, ele trava a compra.',
      correcao:
        'Arquivar peças da marca antiga, estruturar os 5 Destaques oficiais de confiança, corrigir links do rodapé e rodar Anúncios de Parceria (Collab) pelo perfil dos influenciadores e do nutricionista.',
      marcadores: [
        { x: 40, y: 62, numero: '1', legenda: 'Caixa e chamada Protein Maxxing' },
        { x: 76, y: 65, numero: '2', legenda: '75% da grade ainda na marca antiga' },
      ],
    },
    {
      id: 'desktop-dobra',
      aba: '04 · Desktop & Oferta',
      titulo: 'Botões cortados na dobra inicial e Kits prontos com desconto 0%',
      arquivo: '/imagens/diagnosticos/apex/home-desktop-dobra.jpg',
      aspecto: 'paisagem',
      gravidade: 'Alta prioridade',
      onde: 'apexnutricao.com.br e /kits',
      problema:
        'No computador, o topo duplo e o título gigante empurram os botões "MONTAR MINHA BOX" para fora da tela inicial. Já na página /kits, o Kit Apex Sleep exibe "Desconto do kit: 0%" e sai R$ 204,63 no Pix contra R$ 200,18 comprando separado.',
      impacto:
        'Perda de cliques imediatos na abertura do site e quebra de coerência comercial justamente nos Kits prontos, que deveriam ser a porta de compra rápida.',
      correcao:
        'Compactar a altura da primeira dobra para exibir os CTAs sem rolagem, recalibrar o desconto real dos 4 Kits (8% a 15% OFF) e explicitar "Entrega grátis em Blumenau/SC" na barra superior.',
      marcadores: [
        { x: 26, y: 18, numero: '1', legenda: 'Barra diz "toda a cidade" sem citar Blumenau' },
        { x: 35, y: 92, numero: '2', legenda: 'Botão principal cortado fora da primeira tela' },
      ],
    },
  ] satisfies PrintAuditoria[],

  comparativoUauBox: [
    {
      eixo: 'Porta de entrada',
      uauBox: 'Assinatura mensal surpresa guiada por quiz de perfil de beleza.',
      apex: 'Dupla conversão sem surpresa cega: Prescrição gratuita por nutricionista (CRN) + 4 Kits Prontos para compra imediata.',
    },
    {
      eixo: 'Motor de influência',
      uauBox: 'Rede pulverizada de micro e nanoinfluenciadoras com comissão recorrente.',
      apex: 'Apex Squad: microinfluenciadores de corrida, crossfit, beach tennis e rotina saudável + personais e nutricionistas parceiros.',
    },
    {
      eixo: 'Combustível de anúncios',
      uauBox: 'Vídeos reais de abertura da caixa (UGC) reduzindo o custo por aquisição.',
      apex: 'Unboxing da caixa personalizada com nome na etiqueta rodando em Anúncios de Parceria (Collab) no Meta Ads.',
    },
    {
      eixo: 'Retenção e recompra',
      uauBox: 'Cobrança recorrente sustentada pela personalização de dados.',
      apex: 'Ciclo natural de 30 dias do suplemento: régua consultiva e remarketing no Dia 23 para reposição mensal da Box.',
    },
  ],

  roteiros: [
    {
      id: 'desperdicio',
      aba: 'Roteiro 01 · Dor do Desperdício',
      titulo: '“Parei de jogar dinheiro fora comprando suplemento no escuro”',
      perfilCriador: 'Microinfluenciador de rotina real / treino (3 mil a 25 mil seguidores)',
      objetivo: 'Gerar alto volume de anamneses qualificadas e conversas no WhatsApp',
      etapas: [
        {
          tempo: '00s a 03s · Gancho',
          bloco: 'Quebra de padrão visual',
          fala: 'Mostra 2 ou 3 potes parados em casa: "Eu gastava mais de R$ 300 por mês em suplemento por dica de internet e não via metade do resultado."',
        },
        {
          tempo: '03s a 14s · Mecanismo',
          bloco: 'Apresentação da Apex',
          fala: 'Mostra respondendo no celular e abrindo a caixa branca da Apex: "Descobri a Apex Nutrition: um nutricionista com CRN avalia minha rotina de graça e monta minha Box exata."',
        },
        {
          tempo: '14s a 23s · Prova tangível',
          bloco: 'Unboxing personalizado',
          fala: 'Mostra etiqueta com o próprio nome e os itens (ex.: Creatina + Whey + Magnésio): "Sem assinatura presa: você aprova a proposta antes e paga só pelos produtos."',
        },
        {
          tempo: '23s a 30s · Chamada',
          bloco: 'Oferta + Cupom rastreável',
          fala: '"Clica aqui embaixo para fazer sua avaliação gratuita com o nutri e usa meu cupom de 10% OFF na primeira Box."',
        },
      ],
      entregavel: '1 Reel em Collab + 3 Stories sequenciais + liberação de código para Partnership Ads.',
    },
    {
      id: 'autoridade',
      aba: 'Roteiro 02 · Autoridade CRN & Kits',
      titulo: '“O protocolo exato para Energia, Sono ou Hipertrofia sem pagar consulta”',
      perfilCriador: 'Nutricionista parceiro (@gabriel_oliani) ou Personal Trainer local',
      objetivo: 'Transferir credibilidade clínica imediata e vender Kits Prontos no Pix/Cartão',
      etapas: [
        {
          tempo: '00s a 03s · Gancho',
          bloco: 'Pergunta direta de dor',
          fala: '"Toma só creatina ou só whey e sente que o treino e o sono continuam travados?"',
        },
        {
          tempo: '03s a 15s · Educação rápida',
          bloco: 'Combinação inteligente',
          fala: 'Abre a Box na bancada mostrando a sinergia de 3 suplementos para um objetivo claro (ex.: Performance ou Longevidade) e por que funcionam melhor juntos.',
        },
        {
          tempo: '15s a 24s · Quebra de preço',
          bloco: 'Ancoragem de economia',
          fala: '"Na Apex você pode escolher um Kit pronto com desconto real ou pedir nossa avaliação nutricional gratuita para montar o seu sob medida."',
        },
        {
          tempo: '24s a 30s · Chamada',
          bloco: 'Ação imediata',
          fala: '"Toque em Saiba Mais, escolha seu objetivo em 2 minutos e receba em casa."',
        },
      ],
      entregavel: 'Criativo campeão para público frio + vídeo fixado no topo do perfil @apex_nutritionbr.',
    },
    {
      id: 'regional',
      aba: 'Roteiro 03 · Dominância Blumenau',
      titulo: '“Mora em Blumenau e região? Sua Box prescrita por nutri com entrega grátis”',
      perfilCriador: 'Criadores de corrida de rua, academias, crossfit e beach tennis em Blumenau/SC',
      objetivo: 'Gerar caixa rápido, CAC baixo e colher os primeiros 30 depoimentos reais',
      etapas: [
        {
          tempo: '00s a 03s · Gancho local',
          bloco: 'Chamada geográfica direta',
          fala: '"Se você treina aqui em Blumenau, para de esperar 10 dias de frete comprando suplemento no escuro."',
        },
        {
          tempo: '03s a 15s · Diferencial local',
          bloco: 'Velocidade + Curadoria',
          fala: 'Mostra recebendo a Box Apex em casa no mesmo dia/dia seguinte: "A Apex é daqui de Blumenau, tem nutricionista avaliando seu objetivo de graça e entrega grátis na cidade."',
        },
        {
          tempo: '15s a 25s · Chamada',
          bloco: 'Conversão via WhatsApp ou Site',
          fala: '"Chama no link aqui da tela, monta sua Box personalizada ou garante seu Kit com 10% OFF na primeira compra."',
        },
      ],
      entregavel: 'Anúncio geolocalizado em raio de alta renda/academias em Blumenau e Vale do Itajaí.',
    },
  ] satisfies RoteiroUgc[],

  camadasTrafego: [
    {
      camada: 'Camada 01 · 50% da verba',
      nome: 'Tração de Influência & Partnership Ads (Topo/Meio)',
      detalhe:
        'Impulsionamento dos melhores vídeos de Unboxing e rotina direto pelo perfil dos microinfluenciadores e do nutricionista em Collab com a @apex_nutritionbr. Começa concentrado em Blumenau e SC (frete grátis/rápido) e expande para públicos fitness qualificados.',
      meta: 'Baixar o custo por clique, ganhar seguidores reais e alimentar o funil todos os dias.',
    },
    {
      camada: 'Camada 02 · 30% da verba',
      nome: 'Conversão Direta: Kits Prontos & Anamnese WhatsApp',
      detalhe:
        'Campanhas de vendas com Pixel corrigido testando dois caminhos em paralelo: compra imediata dos Kits reformulados (ticket próximo ou acima de R$ 259) e entrada rápida na Anamnese com atendimento consultivo ativo no WhatsApp.',
      meta: 'Transformar interesse em pedidos pagos no mesmo dia sem deixar o lead esfriar.',
    },
    {
      camada: 'Camada 03 · 20% da verba',
      nome: 'Remarketing de Confiança & Recompra Dia 23 (LTV)',
      detalhe:
        'Anúncios de quebra de objeção (avaliações reais, bastidores da montagem da Box e cupom 10% OFF) para quem visitou o site nos últimos 14 dias, somados ao lembrete de reposição aos 23 dias para quem já comprou.',
      meta: 'Recuperar carrinhos/anamneses abertas e transformar a 1ª compra em receita mensal estilo UAU Box.',
    },
  ],

  escopoAssessoria: [
    {
      frente: '01 · Destravamento Técnico, Site & Vitrine',
      itens: [
        'Mapa técnico exato para liberar Meta Pixel, API de Conversões e GA4 em /box/montar e /conta',
        'Checklist de ajustes mobile (remoção de sobreposições) e correção de preços/descontos em /kits',
        'Padronização completa do @apex_nutritionbr: limpeza da marca antiga, nova bio e 5 Destaques estratégicos',
      ],
    },
    {
      frente: '02 · Playbook de Influência & UGC (Modelo UAU Box)',
      itens: [
        'Critérios de seleção do Apex Squad (microinfluenciadores locais/nicho, personais e nutricionistas)',
        'Scripts prontos de abordagem, acordo de permuta + cupom comissionado + cessão para anúncios',
        'Briefings e roteiros detalhados de Unboxing para que cada parceiro grave vídeos que vendem de verdade',
      ],
    },
    {
      frente: '03 · Gestão Completa de Tráfego Pago',
      itens: [
        'Estruturação, subida e otimização contínua das campanhas no Meta Ads (Reels, Stories e Feed)',
        'Configuração de Anúncios de Parceria (Whitelisting/Collab) usando a autoridade dos criadores',
        'Testes constantes de ganchos criativos, públicos (Blumenau, SC e Brasil) e destinos de conversão',
      ],
    },
    {
      frente: '04 · Assessoria Comercial WhatsApp & Recorrência',
      itens: [
        'Script comercial de fechamento ágil para converter a anamnese do nutricionista em pagamento no mesmo dia',
        'Estruturação da régua do Dia 23 para renovação mensal da Box antes do suplemento acabar',
        'Acompanhamento próximo em grupo de WhatsApp, reuniões estratégicas e relatório claro de CAC e vendas',
      ],
    },
  ],

  cronograma90Dias: [
    {
      fase: 'Dias 01 a 15',
      titulo: 'Arrumação de Casa & Primeiras Campanhas',
      entrega:
        'Destravamento do Pixel no quiz, revisão dos Kits e mobile, nova vitrine do Instagram, entrega do kit de prospecção/roteiros de influenciadores e ativação das primeiras campanhas locais e consultivas.',
    },
    {
      fase: 'Dias 16 a 45',
      titulo: 'Motor UAU Box em Campo (UGC + Ads)',
      entrega:
        'Envio das primeiras Boxes para microinfluenciadores selecionados, colheita dos vídeos reais de Unboxing, subida dos Partnership Ads com os melhores criadores e inserção de prova social real no site.',
    },
    {
      fase: 'Dias 46 a 90',
      titulo: 'Escala dos Campeões & Recompra Mensal',
      entrega:
        'Concentração de verba nos ângulos e influenciadores com menor custo por venda, expansão geográfica gradual e ativação da régua de reposição do Dia 23 sobre toda a base compradora.',
    },
  ],
};
