-- Mercado Pago pasó de Preferences a la API de Orders: cada pedido guarda su orden.
alter table public.pedidos add column mp_orden_id text unique;

create function public.jsf_guardar_orden(p_id uuid, p_orden text) returns void
language sql set search_path = '' as $$
  update public.pedidos set mp_orden_id = p_orden where id = p_id
$$;
revoke execute on function public.jsf_guardar_orden(uuid, text) from public, anon, authenticated;
grant execute on function public.jsf_guardar_orden(uuid, text) to service_role;
