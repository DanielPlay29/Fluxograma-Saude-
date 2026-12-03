-- =====================================================================
-- Revisão após a banca (nov/2026): resposta de incerteza e minimização
-- de dados.
--
-- 1. Relato sem correspondência ("indefinido") deixa de ser gravado como
--    UBS. Passa a ser registrado SEM destino (incerteza).
-- 2. Consultas do site deixam de guardar o texto livre e os trechos do
--    relato que estavam dentro da interpretação.
-- 3. O hash do IP passa a usar um sal SECRETO e diário, apagado no dia
--    seguinte (antes: chave fixa "fluxosaude", publicada no código, o que
--    permitia testar IPs por força bruta). O hash é apagado após 2 dias.
-- 4. A auditoria deixa de copiar o relato, a interpretação e o hash do IP
--    das linhas de atendimento (antes guardava uma cópia integral).
-- 5. Função de retenção para apagar consultas do site após um prazo.
--
-- Observação: estes controles reduzem riscos, mas NÃO equivalem a uma
-- declaração de conformidade com a LGPD. Ver docs/PRIVACIDADE.md.
-- =====================================================================

-- ---------------- 1. Destino opcional só para o canal "site" ----------------
alter table public.atendimentos alter column destino_escolhido drop not null;
alter table public.atendimentos drop constraint if exists destino_obrigatorio_profissional;
alter table public.atendimentos add constraint destino_obrigatorio_profissional
  check (canal = 'site' or destino_escolhido is not null);

-- ---------------- 2. Remover trechos do relato de um JSON ----------------
create or replace function public.sem_trechos(j jsonb)
returns jsonb language plpgsql immutable as $$
declare
  r jsonb;
  k text;
  v jsonb;
begin
  if j is null then return null; end if;
  case jsonb_typeof(j)
    when 'object' then
      r := '{}'::jsonb;
      for k, v in select * from jsonb_each(j) loop
        if k not in ('trecho_original', 'resumo_tecnico', 'descricao') then
          r := r || jsonb_build_object(k, public.sem_trechos(v));
        end if;
      end loop;
      return r;
    when 'array' then
      select coalesce(jsonb_agg(public.sem_trechos(e)), '[]'::jsonb) into r from jsonb_array_elements(j) e;
      return r;
    else
      return j;
  end case;
end $$;

-- ---------------- 3. Sal secreto e diário para o hash do IP ----------------
create schema if not exists privado;
revoke all on schema privado from public;
create table if not exists privado.sal_ip_diario (
  dia date primary key,
  sal bytea not null
);
revoke all on privado.sal_ip_diario from public;
do $$ begin
  execute 'revoke all on schema privado from anon, authenticated';
  execute 'revoke all on privado.sal_ip_diario from anon, authenticated';
end $$;

create or replace function privado.sal_de_hoje()
returns bytea language plpgsql security definer set search_path = privado, public, extensions as $$
declare v bytea;
begin
  delete from privado.sal_ip_diario where dia < current_date; -- sal antigo some: hashes antigos deixam de ser ligáveis
  select sal into v from privado.sal_ip_diario where dia = current_date;
  if v is null then
    insert into privado.sal_ip_diario (dia, sal) values (current_date, gen_random_bytes(32))
    on conflict (dia) do nothing;
    select sal into v from privado.sal_ip_diario where dia = current_date;
  end if;
  return v;
end $$;
revoke all on function privado.sal_de_hoje() from public;

-- ---------------- Consulta pública revisada ----------------
create or replace function public.registrar_consulta_publica(
  p_relato text,
  p_faixa_etaria text,
  p_intencao text,
  p_interpretacao jsonb,
  p_fonte text,
  p_alertas text[],
  p_nivel text,
  p_destino text,
  p_criterios text[]
) returns bigint
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_relato text := trim(coalesce(p_relato, ''));
  v_headers json;
  v_ip text;
  v_hash text;
  v_destino_esperado text;
  v_protocolo bigint;
begin
  -- Validação do conteúdo (o relato é validado, mas NÃO é armazenado)
  if char_length(v_relato) < 3 or char_length(v_relato) > 1000 then
    raise exception 'relato_tamanho_invalido' using errcode = '22023';
  end if;
  if v_relato ~ '(^|[^0-9])[0-9]{3}\.?[0-9]{3}\.?[0-9]{3}-?[0-9]{2}([^0-9]|$)' or v_relato ~ '[0-9]{15}' then
    raise exception 'documento_no_relato' using errcode = '22023';
  end if;
  if p_nivel not in ('primaria', 'secundaria', 'terciaria', 'emergencia', 'indefinido') then
    raise exception 'nivel_invalido' using errcode = '22023';
  end if;
  -- "indefinido" = nenhuma regra reconheceu o relato: registra SEM destino
  v_destino_esperado := case p_nivel
    when 'primaria' then 'UBS' when 'secundaria' then 'UPA' when 'terciaria' then 'HOSPITAL'
    when 'emergencia' then 'EMERGENCIA' else null end;
  if p_destino is distinct from v_destino_esperado then
    raise exception 'destino_incoerente' using errcode = '22023';
  end if;
  if p_intencao is not null and p_intencao not in ('UBS', 'UPA', 'HOSPITAL') then
    raise exception 'intencao_invalida' using errcode = '22023';
  end if;
  if coalesce(p_fonte, 'regras') not in ('ia', 'regras') then
    raise exception 'fonte_invalida' using errcode = '22023';
  end if;
  if coalesce(array_length(p_alertas, 1), 0) > 12 or coalesce(array_length(p_criterios, 1), 0) > 25
     or char_length(coalesce(p_interpretacao::text, '')) > 8000 then
    raise exception 'dados_excessivos' using errcode = '22023';
  end if;

  -- Limite anti-abuso: hash do IP com sal secreto do dia (o IP não é guardado)
  begin
    v_headers := current_setting('request.headers', true)::json;
  exception when others then
    v_headers := null;
  end;
  v_ip := coalesce(v_headers->>'cf-connecting-ip', v_headers->>'x-real-ip',
                   split_part(coalesce(v_headers->>'x-forwarded-for', ''), ',', 1), '');
  v_hash := encode(hmac(convert_to(coalesce(nullif(trim(v_ip), ''), 'desconhecido'), 'UTF8'), privado.sal_de_hoje(), 'sha256'), 'hex');

  if (select count(*) from public.atendimentos
      where canal = 'site' and ip_hash = v_hash and created_at > now() - interval '10 minutes') >= 6 then
    raise exception 'limite_excedido' using errcode = '54000';
  end if;
  if (select count(*) from public.atendimentos
      where canal = 'site' and created_at > now() - interval '1 hour') >= 3000 then
    raise exception 'limite_excedido' using errcode = '54000';
  end if;

  insert into public.atendimentos (
    canal, created_by, unidade_origem_id, faixa_etaria, tipo_atendimento, relato,
    interpretacao, interpretacao_fonte, alertas, nivel_recomendado, destino_recomendado,
    criterios, destino_escolhido, intencao_inicial, ip_hash
  ) values (
    'site', null, null,
    case when p_faixa_etaria in ('0-11', '12-17', '18-39', '40-59', '60+') then p_faixa_etaria else 'nao_informada' end,
    'orientacao', '[relato livre não armazenado]', public.sem_trechos(p_interpretacao), coalesce(p_fonte, 'regras'),
    coalesce((select array_agg(left(a, 80)) from unnest(p_alertas) a), '{}'),
    p_nivel::public.nivel_atencao, v_destino_esperado::public.tipo_unidade,
    coalesce((select array_agg(left(c, 300)) from unnest(p_criterios) c), '{}'),
    v_destino_esperado::public.tipo_unidade, p_intencao::public.tipo_unidade, v_hash
  ) returning protocolo into v_protocolo;

  return v_protocolo;
end $$;

revoke all on function public.registrar_consulta_publica(text, text, text, jsonb, text, text[], text, text, text[]) from public;
grant execute on function public.registrar_consulta_publica(text, text, text, jsonb, text, text[], text, text, text[]) to anon, authenticated;
revoke all on function public.sem_trechos(jsonb) from public;

-- ---------------- 4. Auditoria sem relato, interpretação e IP ----------------
create or replace function public.registrar_auditoria()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_id text;
  v_antes jsonb;
  v_depois jsonb;
begin
  v_id := coalesce(
    case when tg_op = 'DELETE' then to_jsonb(old)->>'id' else to_jsonb(new)->>'id' end,
    ''
  );
  v_antes := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_depois := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  if tg_table_name = 'atendimentos' then
    v_antes := v_antes - 'relato' - 'interpretacao' - 'ip_hash' - 'codigo_paciente';
    v_depois := v_depois - 'relato' - 'interpretacao' - 'ip_hash' - 'codigo_paciente';
  end if;
  insert into public.auditoria (usuario_id, tabela, registro_id, acao, antes, depois)
  values (auth.uid(), tg_table_name, v_id, tg_op, v_antes, v_depois);
  return coalesce(new, old);
end $$;

-- ---------------- 5. Retenção ----------------
-- Apaga o hash do IP após 2 dias e as consultas do site após p_dias.
-- Executar periodicamente (ex.: pg_cron no Supabase, ver GUIA_DE_CONFIGURACAO.md).
create or replace function public.aplicar_retencao(p_dias int default 180)
returns table (hashes_apagados bigint, consultas_apagadas bigint)
language plpgsql security definer set search_path = public as $$
declare a bigint; b bigint;
begin
  if p_dias < 1 then raise exception 'prazo_invalido' using errcode = '22023'; end if;
  alter table public.atendimentos disable trigger proteger_atendimento;
  update public.atendimentos set ip_hash = null
   where canal = 'site' and ip_hash is not null and created_at < now() - interval '2 days';
  get diagnostics a = row_count;
  alter table public.atendimentos enable trigger proteger_atendimento;
  delete from public.atendimentos where canal = 'site' and created_at < now() - make_interval(days => p_dias);
  get diagnostics b = row_count;
  delete from public.auditoria where tabela = 'atendimentos' and ocorrido_em < now() - make_interval(days => p_dias)
    and coalesce(depois, antes)->>'canal' = 'site';
  return query select a, b;
end $$;
revoke all on function public.aplicar_retencao(int) from public;
do $$ begin
  execute 'revoke all on function public.aplicar_retencao(int) from anon, authenticated';
end $$;

-- ---------------- Limpeza dos dados já gravados ----------------
alter table public.atendimentos disable trigger proteger_atendimento;
alter table public.atendimentos disable trigger auditar;
update public.atendimentos
   set relato = '[relato livre não armazenado]',
       interpretacao = public.sem_trechos(interpretacao),
       ip_hash = null
 where canal = 'site';
-- consultas antigas sem correspondência tinham sido gravadas como UBS
update public.atendimentos
   set destino_recomendado = null, destino_escolhido = null
 where canal = 'site' and nivel_recomendado = 'indefinido';
alter table public.atendimentos enable trigger auditar;
alter table public.atendimentos enable trigger proteger_atendimento;

update public.auditoria
   set antes = antes - 'relato' - 'interpretacao' - 'ip_hash' - 'codigo_paciente',
       depois = depois - 'relato' - 'interpretacao' - 'ip_hash' - 'codigo_paciente'
 where tabela = 'atendimentos';
