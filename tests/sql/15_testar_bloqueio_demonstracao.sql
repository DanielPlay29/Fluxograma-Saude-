-- Bloqueio da demonstração no servidor (migração 20261126000000).
-- Executar antes de 20_testar_consulta_publica.sql: ao final, libera o modo "estudo" para os testes seguintes.
\set ON_ERROR_STOP on
set client_min_messages = warning;

do $$ begin
  assert (select modo from public.configuracao_publica) = 'demonstracao', 'o padrão deve ser demonstração';
end $$;

set role anon;
set request.headers = '{"x-forwarded-for": "10.0.0.1"}';
do $$ begin
  -- 1. registro recusado no modo demonstração, mesmo com dados válidos
  begin
    perform public.registrar_consulta_publica('estou com febre', null, null, null, 'regras', '{}', 'primaria', 'UBS', '{}');
    raise exception 'registro deveria ser recusado na demonstração';
  exception when insufficient_privilege then null;
  end;
  -- 2. visitante não lê nem altera a configuração
  begin
    perform 1 from public.configuracao_publica;
    raise exception 'anon não pode ler a configuração';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.configuracao_publica set modo = 'estudo';
    raise exception 'anon não pode mudar o modo';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

do $$ begin
  -- 3. nada foi gravado
  assert (select count(*) from public.atendimentos where canal = 'site') = 0, 'nenhuma consulta pode ser gravada na demonstração';
  -- 4. só existe uma linha de configuração
  begin
    insert into public.configuracao_publica (id, modo) values (false, 'estudo');
    raise exception 'só pode haver uma configuração';
  exception when check_violation then null;
  end;
end $$;

-- Libera o modo "estudo" para os testes da consulta pública
update public.configuracao_publica set modo = 'estudo', alterado_em = now();
\echo 'TODOS OS TESTES DO BLOQUEIO DA DEMONSTRAÇÃO PASSARAM'
