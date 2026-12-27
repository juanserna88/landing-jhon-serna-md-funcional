-- Pagos de drjhonsernafuncional.com. Solo la función "pagos" (service_role) lee y escribe aquí.

create table public.catalogo (
  id text primary key,
  tipo text not null check (tipo in ('servicio','producto')),
  nombre text not null,
  usd numeric(10,2) check (usd > 0),   -- servicios: se cobra en pesos con la TRM del día
  cop integer check (cop > 0),         -- productos: precio fijo en pesos
  activo boolean not null default true,
  check ((tipo = 'servicio' and usd is not null and cop is null)
      or (tipo = 'producto' and cop is not null and usd is null))
);

insert into public.catalogo (id, tipo, nombre, usd, cop) values
  ('consulta',     'servicio', 'Valoración personalizada 1:1', 99,   null),
  ('integral',     'servicio', 'Atención integral',            199,  null),
  ('dv3',          'servicio', 'Digestión Vital · 3 meses',    949,  null),
  ('dv6',          'servicio', 'Digestión Vital · 6 meses',    1999, null),
  ('biometa',      'producto', 'Biometa',                      null, 265000),
  ('essenza',      'producto', 'Essenza',                      null, 265000),
  ('gulhel',       'producto', 'Gulhel',                       null, 265000),
  ('star-protect', 'producto', 'Star Protect DK',              null, 265000),
  ('prodermio',    'producto', 'Prodermio',                    null, 265000);

-- Descuento por número de cajas y tarifas de envío por departamento (pesos).
-- "otros" es la tarifa de los departamentos sin valor propio; null = por confirmar (no deja pagar).
create table public.tienda (
  id boolean primary key default true check (id),
  promos jsonb not null,
  envio jsonb not null
);
insert into public.tienda (promos, envio) values
  ('[{"desde":3,"pct":20},{"desde":2,"pct":10}]', '{"gratisDesde":2,"tarifas":{},"otros":null}');

create table public.trm (
  desde date primary key,
  hasta date not null,
  valor numeric(12,4) not null check (valor > 0)
);

create sequence public.pedidos_numero_seq start 1001;

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('JS-' || nextval('public.pedidos_numero_seq')),
  tipo text not null check (tipo in ('servicio','producto')),
  plan text references public.catalogo(id),
  items jsonb not null,
  nombre text not null,
  correo text not null,
  telefono text not null,
  departamento text,
  ciudad text,
  direccion text,
  total_usd numeric(10,2),
  trm numeric(12,4),
  descuento_cop integer not null default 0,
  envio_cop integer not null default 0,
  total_cop integer not null check (total_cop > 0),
  estado text not null default 'pendiente'
    check (estado in ('pendiente','en_proceso','rechazado','aprobado','devuelto')),
  mp_pago_id text,
  correo_enviado_at timestamptz,
  aprobado_at timestamptz,
  creado_at timestamptz not null default now()
);
create index pedidos_correo_idx on public.pedidos (correo, creado_at);
create index pedidos_plan_idx on public.pedidos (plan);

create table public.pagos (
  mp_pago_id text primary key,
  pedido_id uuid not null references public.pedidos(id),
  estado_mp text not null,
  detalle text,
  medio text,
  monto numeric(14,2) not null,
  moneda text not null,
  actualizado_at timestamptz not null default now()
);
create index pagos_pedido_idx on public.pagos (pedido_id);

alter table public.catalogo enable row level security;
alter table public.tienda enable row level security;
alter table public.trm enable row level security;
alter table public.pedidos enable row level security;
alter table public.pagos enable row level security;
revoke all on public.catalogo, public.tienda, public.trm, public.pedidos, public.pagos from public, anon, authenticated;
revoke all on sequence public.pedidos_numero_seq from public, anon, authenticated;
grant select, insert, update on public.catalogo, public.tienda, public.trm, public.pedidos, public.pagos to service_role;
grant usage on sequence public.pedidos_numero_seq to service_role;

create function public.jsf_catalogo() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'items', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from public.catalogo c where c.activo),
    'tienda', (select jsonb_build_object('promos', t.promos, 'envio', t.envio) from public.tienda t))
$$;

create function public.jsf_trm(p_dia date) returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(t) from public.trm t where t.desde <= p_dia order by t.desde desc limit 1
$$;

create function public.jsf_trm_guardar(p_desde date, p_hasta date, p_valor numeric) returns void
language sql set search_path = '' as $$
  insert into public.trm (desde, hasta, valor) values (p_desde, p_hasta, p_valor)
  on conflict (desde) do update set hasta = excluded.hasta, valor = excluded.valor
$$;

-- Devuelve null si ese correo ya creó demasiados pedidos en la última hora.
create function public.jsf_crear_pedido(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare r public.pedidos;
begin
  if (select count(*) from public.pedidos
      where correo = p->>'correo' and creado_at > now() - interval '1 hour') >= 15 then
    return null;
  end if;
  insert into public.pedidos (tipo, plan, items, nombre, correo, telefono, departamento, ciudad, direccion, total_usd, trm, descuento_cop, envio_cop, total_cop)
  values (p->>'tipo', p->>'plan', p->'items', p->>'nombre', p->>'correo', p->>'telefono', p->>'departamento', p->>'ciudad',
          p->>'direccion', (p->>'total_usd')::numeric, (p->>'trm')::numeric, (p->>'descuento_cop')::integer, (p->>'envio_cop')::integer, (p->>'total_cop')::integer)
  returning * into r;
  return to_jsonb(r);
end $$;

create function public.jsf_pedido(p_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(o) from public.pedidos o where o.id = p_id
$$;

-- Guarda lo que dice Mercado Pago de un pago y ajusta el pedido.
-- Un pedido aprobado solo cambia si se devuelve ese mismo pago.
create function public.jsf_registrar_pago(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  o public.pedidos;
  st text := p->>'estado_mp';
  pago text := p->>'mp_pago_id';
  valido boolean;
begin
  select * into o from public.pedidos where id = (p->>'pedido_id')::uuid for update;
  if not found then return null; end if;

  insert into public.pagos (mp_pago_id, pedido_id, estado_mp, detalle, medio, monto, moneda)
  values (pago, o.id, st, p->>'detalle', p->>'medio', (p->>'monto')::numeric, p->>'moneda')
  on conflict (mp_pago_id) do update
    set estado_mp = excluded.estado_mp, detalle = excluded.detalle, actualizado_at = now();

  valido := p->>'moneda' = 'COP' and (p->>'monto')::numeric >= o.total_cop;

  if st = 'approved' and valido and o.estado not in ('aprobado','devuelto') then
    update public.pedidos set estado = 'aprobado', mp_pago_id = pago, aprobado_at = now() where id = o.id returning * into o;
  elsif st in ('refunded','charged_back') and o.mp_pago_id = pago then
    update public.pedidos set estado = 'devuelto' where id = o.id returning * into o;
  elsif st in ('pending','in_process','authorized') and o.estado in ('pendiente','rechazado') then
    update public.pedidos set estado = 'en_proceso' where id = o.id returning * into o;
  elsif st in ('rejected','cancelled') and o.estado in ('pendiente','en_proceso')
    and not exists (select 1 from public.pagos g where g.pedido_id = o.id
                    and g.estado_mp in ('pending','in_process','authorized')) then
    update public.pedidos set estado = 'rechazado' where id = o.id returning * into o;
  end if;
  return to_jsonb(o);
end $$;

-- Reserva el envío del correo para que dos avisos simultáneos no lo manden dos veces.
create function public.jsf_correo_reservar(p_id uuid) returns boolean
language plpgsql set search_path = '' as $$
begin
  update public.pedidos set correo_enviado_at = now()
  where id = p_id and estado = 'aprobado' and correo_enviado_at is null;
  return found;
end $$;

create function public.jsf_correo_liberar(p_id uuid) returns void
language sql set search_path = '' as $$
  update public.pedidos set correo_enviado_at = null where id = p_id
$$;

revoke execute on function public.jsf_catalogo(), public.jsf_trm(date), public.jsf_trm_guardar(date,date,numeric),
  public.jsf_crear_pedido(jsonb), public.jsf_pedido(uuid), public.jsf_registrar_pago(jsonb),
  public.jsf_correo_reservar(uuid), public.jsf_correo_liberar(uuid) from public, anon, authenticated;
grant execute on function public.jsf_catalogo(), public.jsf_trm(date), public.jsf_trm_guardar(date,date,numeric),
  public.jsf_crear_pedido(jsonb), public.jsf_pedido(uuid), public.jsf_registrar_pago(jsonb),
  public.jsf_correo_reservar(uuid), public.jsf_correo_liberar(uuid) to service_role;
