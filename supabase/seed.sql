insert into public.staff_users (name, email, password_hash, role)
values
  ('Admin Demo', 'admin@restaurant.id', extensions.crypt('admin123', extensions.gen_salt('bf', 12)), 'ADMIN'),
  ('Andi Waiter', 'waiter@restaurant.id', extensions.crypt('waiter123', extensions.gen_salt('bf', 12)), 'WAITER'),
  ('Citra Chef', 'chef@restaurant.id', extensions.crypt('chef1234', extensions.gen_salt('bf', 12)), 'CHEF'),
  ('Budi Kasir', 'cashier@restaurant.id', extensions.crypt('cashier123', extensions.gen_salt('bf', 12)), 'CASHIER')
on conflict (email) do nothing;

insert into public.restaurant_tables (table_number, capacity, status)
values
  (1, 2, 'AVAILABLE'),
  (2, 4, 'AVAILABLE'),
  (3, 4, 'AVAILABLE'),
  (4, 6, 'AVAILABLE')
on conflict (table_number) do nothing;

insert into public.menu_items (name, category, price, is_available, is_active)
select seed.name, seed.category, seed.price, seed.is_available, true
from (values
  ('Nasi Goreng', 'Makanan', 28000::numeric, true),
  ('Ayam Bakar', 'Makanan', 35000::numeric, true),
  ('Es Teh', 'Minuman', 8000::numeric, true)
) as seed(name, category, price, is_available)
where not exists (
  select 1 from public.menu_items existing where existing.name = seed.name
);
