-- GST rate per order line (25 Dec 2026): brown and white boxes can have different rates in one order.
-- null = the order's rate (orders.tax_pct), so every order made before this keeps its totals.
-- sync_push / sync_pull read the table's columns, so they need no change. Production views leave it out (no money there).

alter table public.order_items
  add column if not exists tax_pct numeric(5, 2) check (tax_pct between 0 and 100);

-- web_create_order: keep the GST rate of each line (rest unchanged from migration 13)
create or replace function public.web_create_order(
  p_org uuid, p_user uuid, p_items jsonb, p_delivery jsonb default '{}', p_tax_pct numeric default 5, p_notes text default '',
  p_artwork jsonb default '{}')
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_customer uuid;
  v_order uuid := gen_random_uuid();
  v_no text;
  v_n bigint;
  v_item jsonb;
  v_pos int := 0;
  v_product uuid;
begin
  select id into v_customer from customers where org_id = p_org and user_id = p_user and deleted_at is null;
  if v_customer is null then raise exception 'buyer is not linked to this business (call buyer_link first)'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then raise exception 'no items'; end if;
  if jsonb_typeof(coalesce(p_artwork, '{}')) is distinct from 'object' then raise exception 'artwork must be an object'; end if;

  insert into counters as c (org_id, kind, period, next) values (p_org, 'order', 'all', 2)
  on conflict (org_id, kind, period) do update set next = c.next + 1
  returning c.next - 1 into v_n;
  select s.order_prefix || lpad(v_n::text, 4, '0') into v_no from org_settings s where s.org_id = p_org;

  insert into orders (id, org_id, number, customer_id, date, status, tax_pct, notes, delivery, source, artwork)
    values (v_order, p_org, v_no, v_customer, current_date, 'quote', p_tax_pct, coalesce(p_notes, ''), coalesce(p_delivery, '{}'), 'web',
            coalesce(p_artwork, '{}'));
  for v_item in select value from jsonb_array_elements(p_items) loop
    if coalesce((v_item ->> 'qty')::numeric, 0) <= 0 or coalesce((v_item ->> 'rate')::numeric, -1) < 0 then
      raise exception 'bad item %', v_item;
    end if;
    v_product := null;
    if v_item ? 'product_id' then
      select id into v_product from products where id = (v_item ->> 'product_id')::uuid and org_id = p_org;
    end if;
    insert into order_items (org_id, order_id, position, description, qty, rate, hsn, unit, spec, product_id, pack_qty, tax_pct)
      values (p_org, v_order, v_pos, coalesce(v_item ->> 'description', ''), (v_item ->> 'qty')::numeric, (v_item ->> 'rate')::numeric,
              v_item ->> 'hsn', v_item ->> 'unit', v_item -> 'spec', v_product,
              case when v_product is not null then nullif((v_item ->> 'pack_qty')::int, 0) end,
              (v_item ->> 'tax_pct')::numeric);
    v_pos := v_pos + 1;
  end loop;
  return jsonb_build_object('id', v_order, 'number', v_no, 'customer_id', v_customer);
end;
$$;
revoke execute on function public.web_create_order(uuid, uuid, jsonb, jsonb, numeric, text, jsonb) from public, anon, authenticated;
grant execute on function public.web_create_order(uuid, uuid, jsonb, jsonb, numeric, text, jsonb) to service_role;
