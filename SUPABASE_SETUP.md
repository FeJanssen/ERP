# Supabase Setup für ERP System

## 1. Tabelle erstellen

Gehen Sie zu Ihrem Supabase Dashboard:
👉 https://supabase.com/dashboard/project/fpfnsuysdiurgrbyygvj

### SQL Editor öffnen
1. Klicken Sie links auf **SQL Editor**
2. Klicken Sie auf **+ New query**
3. Kopieren Sie diesen SQL-Code:

```sql
-- Customers Tabelle erstellen
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_number TEXT UNIQUE NOT NULL,
    company TEXT NOT NULL,
    contact_person TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    zip TEXT,
    city TEXT,
    angebotsnummer TEXT,
    ab_nummer TEXT,
    re_nummer TEXT,
    items JSONB DEFAULT '[]'::jsonb,
    total_amount DECIMAL(10,2) DEFAULT 0,
    vat_amount DECIMAL(10,2) DEFAULT 0,
    total_amount_gross DECIMAL(10,2) DEFAULT 0,
    phase TEXT DEFAULT 'angebot',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index für bessere Performance
CREATE INDEX idx_customers_phase ON customers(phase);
CREATE INDEX idx_customers_created_at ON customers(created_at DESC);

-- Row Level Security aktivieren
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Policy: Jeder kann alles (für Single-User-System)
CREATE POLICY "Enable all access for everyone" ON customers
    FOR ALL
    USING (true)
    WITH CHECK (true);
```

4. Klicken Sie auf **Run** (oder Strg/Cmd + Enter)
5. Fertig! ✅

## 2. Testen

Öffnen Sie einfach Ihre `index.html` im Browser - die App sollte jetzt automatisch mit Supabase verbunden sein!

## Was passiert jetzt?

✅ **Alle Daten werden in Supabase gespeichert**
✅ **Automatisches Backup in localStorage** (falls Supabase offline)
✅ **Daten werden beim Start geladen**
✅ **Echtzeitaktualisierung möglich** (kann später ergänzt werden)

## Vorhandene Daten migrieren?

Falls Sie bereits Kunden in localStorage haben, bleiben diese erhalten und werden beim nächsten Speichern automatisch nach Supabase synchronisiert.
