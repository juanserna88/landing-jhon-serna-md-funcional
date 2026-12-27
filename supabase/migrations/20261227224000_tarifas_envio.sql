-- Envío de una sola caja desde Manizales, en pesos. Valores propuestos con las tarifas públicas de 1 kg de
-- Coordinadora e Interrapidísimo (diciembre de 2026) más el seguro. "otros" cubre el resto de departamentos.
update public.tienda set envio = '{
  "gratisDesde": 2,
  "tarifas": {
    "Caldas": 15000, "Risaralda": 15000, "Quindío": 15000,
    "Arauca": 32000, "Caquetá": 32000, "Chocó": 32000, "Guaviare": 32000, "La Guajira": 32000, "Putumayo": 32000,
    "Amazonas": 45000, "Guainía": 45000, "San Andrés y Providencia": 45000, "Vaupés": 45000, "Vichada": 45000
  },
  "otros": 22000
}'::jsonb;
