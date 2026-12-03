-- Testes da migração de privacidade (20261125000000). Executar depois de 20_testar_consulta_publica.sql
\set ON_ERROR_STOP on
set client_min_messages = warning;

-- Funções auxiliares
do $$ begin
  assert public.sem_trechos('{"sintoma_principal":{"termo_tecnico":"Febre","trecho_original":"to com febre"},"resumo_tecnico":"x","inicio":{"descricao":"desde ontem","trecho_original":"desde ontem"}}'::jsonb)
       = '{"sintoma_principal":{"termo_tecnico":"Febre"},"inicio":{}}'::jsonb, 'sem_trechos deve remover trechos do relato';
  assert public.sem_trechos(null) is null;
end $$;

set role anon;
set request.headers = '{"x-forwarded-for": "177.7.7.7"}';
do $$
declare p bigint;
begin
  p := public.registrar_consulta_publica('estou com febre desde ontem', null, null,
        '{"sintoma_principal":{"termo_tecnico":"Febre","trecho_original":"febre"},"sintomas_associados":[],"negados":[]}',
        'regras', '{}', 'primaria', 'UBS', '{}');
  assert p is not null;
  -- visitante não alcança o sal nem a retenção
  begin
    perform 1 from privado.sal_ip_diario;
    raise exception 'anon não pode ler o sal';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.aplicar_retencao(1);
    raise exception 'anon não pode aplicar retenção';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

do $$ begin
  -- a interpretação gravada não tem trechos do relato
  assert (select count(*) from public.atendimentos where canal = 'site' and interpretacao::text like '%trecho_original%') = 0;
  -- o hash não usa mais a chave fixa e pública
  assert (select count(*) from public.atendimentos where ip_hash =
          encode(digest('177.7.7.7' || current_date::text || 'fluxosaude', 'sha256'), 'hex')) = 0,
    'hash do IP não pode ser reproduzível com a chave pública antiga';
  assert (select count(*) from privado.sal_ip_diario) = 1, 'um sal por dia';
  -- auditoria não copia relato, interpretação nem IP
  assert (select count(*) from public.auditoria where tabela = 'atendimentos'
          and (coalesce(depois, '{}') ?| array['relato', 'interpretacao', 'ip_hash']
               or coalesce(antes, '{}') ?| array['relato', 'interpretacao', 'ip_hash'])) = 0,
    'auditoria não deve guardar relato, interpretação ou IP';
  -- profissional continua obrigado a informar o destino
  begin
    insert into public.atendimentos (canal, created_by, unidade_origem_id, relato, destino_escolhido)
    select 'profissional', p.id, u.id, 'teste sem destino', null
    from public.perfis p, public.unidades u limit 1;
    raise exception 'atendimento de profissional sem destino deveria ser recusado';
  exception when check_violation then null;
  end;
end $$;

-- Retenção: hash some depois de 2 dias e consulta some depois do prazo
alter table public.atendimentos disable trigger proteger_atendimento;
update public.atendimentos set created_at = now() - interval '3 days'
 where protocolo = (select min(protocolo) from public.atendimentos where canal = 'site');
update public.atendimentos set created_at = now() - interval '400 days'
 where protocolo = (select max(protocolo) from public.atendimentos where canal = 'site');
alter table public.atendimentos enable trigger proteger_atendimento;
do $$
declare r record; total_antes bigint;
begin
  total_antes := (select count(*) from public.atendimentos where canal = 'site');
  select * into r from public.aplicar_retencao(180);
  assert r.hashes_apagados = 2, format('esperava 2 hashes apagados (3 e 400 dias), veio %s', r.hashes_apagados);
  assert r.consultas_apagadas = 1, format('esperava 1 consulta apagada, veio %s', r.consultas_apagadas);
  assert (select count(*) from public.atendimentos where canal = 'site') = total_antes - 1;
  assert (select count(*) from public.atendimentos where canal = 'profissional') > 0, 'retenção não apaga atendimentos de profissionais';
end $$;
\echo 'TODOS OS TESTES DE PRIVACIDADE PASSARAM'
