-- =====================================================================
-- 0055 - Gestão de recargas de mídia por cliente: responsável pelo
-- pagamento, forma habitual, frequência, valor padrão e antecedência
-- de segurança para a conta nunca parar de rodar.
-- =====================================================================

alter table public.conta
  add column if not exists recarga_midia jsonb not null default '{}'::jsonb;

comment on column public.conta.recarga_midia is
  'Regras operacionais de recarga de anúncios do cliente: responsável financeiro, WhatsApp, forma de pagamento (PIX/boleto/cartão), valor padrão, periodicidade e margem de segurança em dias.';
