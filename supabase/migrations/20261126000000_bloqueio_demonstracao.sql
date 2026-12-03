-- =====================================================================
-- Versão 1.2 (26/11/2026): bloqueio da demonstração pública NO SERVIDOR.
--
-- O modo da página pública passa a ser guardado no banco. Com o modo
-- "demonstracao" (padrão), a função registrar_consulta_publica recusa
-- qualquer chamada, mesmo que alguém altere o código do navegador ou chame
-- a API diretamente. Só um administrador do banco pode mudar para "estudo",
-- o que deve ocorrer apenas em estudo supervisionado e aprovado.
-- =====================================================================

create table if not exists public.configuracao_publica (
  id boolean primary key default true check (id),
  modo text not null default 'demonstracao' check (modo in ('demonstracao', 'estudo')),
  alterado_em timestamptz not null default now()
);
insert into public.configuracao_publica (id, modo) values (true, 'demonstracao') on conflict (id) do nothing;
alter table public.configuracao_publica enable row level security;
revoke all on public.configuracao_publica from public;
do $$ begin
  execute 'revoke all on public.configuracao_publica from anon, authenticated';
end $$;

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
  -- Demonstração pública: o servidor recusa qualquer registro (restrição técnica,
  -- não apenas um aviso na tela). Só o modo "estudo" aceita consultas.
  if coalesce((select modo from public.configuracao_publica where id), 'demonstracao') <> 'estudo' then
    raise exception 'demonstracao_sem_registro' using errcode = '42501';
  end if;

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
