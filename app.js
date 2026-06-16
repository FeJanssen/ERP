// Supabase Konfiguration
const SUPABASE_URL = 'https://fpfnsuysdiurgrbyygvj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZwZm5zdXlzZGl1cmdyYnl5Z3ZqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2MjQ5MDIsImV4cCI6MjA5NzIwMDkwMn0.dFVLoS6joz3CC9djw8RGnIHPpkht9xrnYEr_CSCHkbc';

// Supabase Client initialisieren
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Datenstruktur für Kunden und Aufträge
let customers = [];
let currentCustomerId = null;

// Initialisierung
document.addEventListener('DOMContentLoaded', function() {
    initSupabase();
    initEventListeners();
});

// Supabase initialisieren und Daten laden
async function initSupabase() {
    try {
        // Prüfen ob Tabelle existiert, sonst erstellen
        await createTableIfNotExists();
        // Daten laden
        await loadCustomers();
        renderCustomerTable();
    } catch (error) {
        console.error('Fehler bei Supabase-Initialisierung:', error);
        // Fallback zu localStorage
        loadCustomersFromLocalStorage();
        renderCustomerTable();
    }
}

// Tabelle erstellen falls nicht vorhanden
async function createTableIfNotExists() {
    // Prüfen ob wir Daten abrufen können
    const { data, error } = await supabaseClient
        .from('customers')
        .select('*')
        .limit(1);
    
    if (error && error.code === '42P01') {
        // Tabelle existiert nicht - Info ausgeben
        console.log('Bitte erstellen Sie die Tabelle "customers" in Supabase');
        console.log('SQL Query für Table Editor:');
        console.log(`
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
        `);
        throw new Error('Tabelle muss erstellt werden');
    }
}

// Event Listeners initialisieren
function initEventListeners() {
    // Neuer Kunde Button
    document.getElementById('newCustomerBtn').addEventListener('click', openNewCustomerModal);
    
    // Modal schließen
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            this.closest('.modal').style.display = 'none';
        });
    });
    
    // Modal außerhalb klicken
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    });
    
    // Formular abbrechen
    document.getElementById('cancelBtn').addEventListener('click', function() {
        document.getElementById('customerModal').style.display = 'none';
    });
    
    // Formular absenden
    document.getElementById('customerForm').addEventListener('submit', handleFormSubmit);
    
    // Position hinzufügen
    document.getElementById('addItemBtn').addEventListener('click', addItemRow);
    
    // Filter
    document.getElementById('phaseFilter').addEventListener('change', renderCustomerTable);
    
    // Erste Position hinzufügen
    addItemRow();
}

// Neuer Kunde Modal öffnen
function openNewCustomerModal() {
    currentCustomerId = null;
    document.getElementById('modalTitle').textContent = 'Neuer Kunde/Auftrag';
    document.getElementById('customerForm').reset();
    document.getElementById('itemsList').innerHTML = '';
    addItemRow();
    document.getElementById('customerModal').style.display = 'block';
}

// Position zur Positionen-Liste hinzufügen
function addItemRow() {
    const itemsList = document.getElementById('itemsList');
    const itemRow = document.createElement('div');
    itemRow.className = 'item-row';
    itemRow.innerHTML = `
        <input type="text" class="item-description" placeholder="Beschreibung" required>
        <input type="number" class="item-quantity" placeholder="Menge" value="1" min="1" required>
        <input type="number" class="item-price" placeholder="Einzelpreis (€)" step="0.01" min="0" required>
        <input type="number" class="item-total" placeholder="Gesamt (€)" step="0.01" readonly>
        <button type="button" class="remove-item-btn">×</button>
    `;
    
    itemsList.appendChild(itemRow);
    
    // Event Listeners für Berechnung
    const quantityInput = itemRow.querySelector('.item-quantity');
    const priceInput = itemRow.querySelector('.item-price');
    const totalInput = itemRow.querySelector('.item-total');
    
    function calculateItemTotal() {
        const quantity = parseFloat(quantityInput.value) || 0;
        const price = parseFloat(priceInput.value) || 0;
        totalInput.value = (quantity * price).toFixed(2);
        calculateTotalAmount();
    }
    
    quantityInput.addEventListener('input', calculateItemTotal);
    priceInput.addEventListener('input', calculateItemTotal);
    
    // Entfernen Button
    itemRow.querySelector('.remove-item-btn').addEventListener('click', function() {
        if (itemsList.children.length > 1) {
            itemRow.remove();
            calculateTotalAmount();
        } else {
            alert('Mindestens eine Position erforderlich!');
        }
    });
}

// Gesamtbetrag berechnen
function calculateTotalAmount() {
    let netto = 0;
    document.querySelectorAll('.item-total').forEach(input => {
        netto += parseFloat(input.value) || 0;
    });
    
    const vat = netto * 0.19;
    const brutto = netto + vat;
    
    document.getElementById('totalAmount').value = netto.toFixed(2);
    document.getElementById('vatAmount').value = vat.toFixed(2);
    document.getElementById('totalAmountGross').value = brutto.toFixed(2);
}

// Formular absenden
function handleFormSubmit(e) {
    e.preventDefault();
    
    const items = [];
    document.querySelectorAll('.item-row').forEach(row => {
        items.push({
            description: row.querySelector('.item-description').value,
            quantity: parseFloat(row.querySelector('.item-quantity').value),
            price: parseFloat(row.querySelector('.item-price').value),
            total: parseFloat(row.querySelector('.item-total').value)
        });
    });
    
    const customer = {
        id: currentCustomerId || null,
        customerNumber: currentCustomerId ? 
            customers.find(c => c.id === currentCustomerId).customerNumber : 
            'K' + (customers.length + 1).toString().padStart(5, '0'),
        company: document.getElementById('company').value,
        contactPerson: document.getElementById('contactPerson').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        address: document.getElementById('address').value,
        zip: document.getElementById('zip').value,
        city: document.getElementById('city').value,
        description: document.getElementById('description').value,
        items: items,
        totalAmount: parseFloat(document.getElementById('totalAmount').value) || 0,
        vatAmount: parseFloat(document.getElementById('vatAmount').value) || 0,
        totalAmountGross: parseFloat(document.getElementById('totalAmountGross').value) || 0,
        phase: currentCustomerId ? 
            customers.find(c => c.id === currentCustomerId).phase : 
            'angebot',
        orderDate: currentCustomerId ? 
            customers.find(c => c.id === currentCustomerId).orderDate : 
            new Date().toLocaleDateString('de-DE'),
        createdAt: currentCustomerId ? 
            customers.find(c => c.id === currentCustomerId).createdAt : 
            new Date().toISOString()
    };
    
    if (currentCustomerId) {
        // Bestehenden Kunden aktualisieren
        const index = customers.findIndex(c => c.id === currentCustomerId);
        customers[index] = customer;
    } else {
        // Neuen Kunden hinzufügen
        customers.push(customer);
    }
    
    // In Supabase speichern
    saveCustomer(customer).then(() => {
        loadCustomers().then(() => {
            renderCustomerTable();
            document.getElementById('customerModal').style.display = 'none';
        });
    });
    
    alert(`Kunde gespeichert! Angebot kann nun generiert werden.`);
}

// Kunden in Supabase speichern
async function saveCustomers() {
    // Auch in localStorage als Backup
    localStorage.setItem('erpCustomers', JSON.stringify(customers));
}

// Einzelnen Kunden speichern oder aktualisieren
async function saveCustomer(customer) {
    try {
        const customerData = {
            customer_number: customer.customerNumber,
            company: customer.company,
            contact_person: customer.contactPerson,
            email: customer.email,
            phone: customer.phone,
            address: customer.address,
            zip: customer.zip,
            city: customer.city,
            angebotsnummer: customer.angebotsnummer,
            ab_nummer: customer.abNummer,
            re_nummer: customer.reNummer,
            items: customer.items,
            total_amount: customer.totalAmount,
            vat_amount: customer.vatAmount,
            total_amount_gross: customer.totalAmountGross,
            phase: customer.phase,
            updated_at: new Date().toISOString()
        };
        
        if (customer.id) {
            // Update
            const { data, error } = await supabaseClient
                .from('customers')
                .update(customerData)
                .eq('id', customer.id)
                .select();
            
            if (error) throw error;
            console.log('Kunde aktualisiert:', data);
        } else {
            // Insert
            const { data, error } = await supabaseClient
                .from('customers')
                .insert([customerData])
                .select();
            
            if (error) throw error;
            customer.id = data[0].id;
            console.log('Kunde erstellt:', data);
        }
        
        // Backup in localStorage
        saveCustomers();
        
        return true;
    } catch (error) {
        console.error('Fehler beim Speichern:', error);
        alert('Fehler beim Speichern in Datenbank. Änderung nur lokal gespeichert.');
        // Nur lokal speichern
        saveCustomers();
        return false;
    }
}

// Kunden aus Supabase laden
async function loadCustomers() {
    try {
        const { data, error } = await supabaseClient
            .from('customers')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        customers = data.map(customer => ({
            id: customer.id,
            customerNumber: customer.customer_number,
            company: customer.company,
            contactPerson: customer.contact_person,
            email: customer.email,
            phone: customer.phone,
            address: customer.address,
            zip: customer.zip,
            city: customer.city,
            angebotsnummer: customer.angebotsnummer,
            abNummer: customer.ab_nummer,
            reNummer: customer.re_nummer,
            items: customer.items || [],
            totalAmount: parseFloat(customer.total_amount) || 0,
            vatAmount: parseFloat(customer.vat_amount) || 0,
            totalAmountGross: parseFloat(customer.total_amount_gross) || 0,
            phase: customer.phase || 'angebot'
        }));
        
        console.log('Kunden erfolgreich geladen:', customers.length);
    } catch (error) {
        console.error('Fehler beim Laden der Kunden:', error);
        // Fallback zu localStorage
        loadCustomersFromLocalStorage();
    }
}

// Fallback: Kunden aus localStorage laden
function loadCustomersFromLocalStorage() {
    const stored = localStorage.getItem('erpCustomers');
    if (stored) {
        customers = JSON.parse(stored);
        console.log('Kunden aus localStorage geladen');
    }
}

// Kundentabelle rendern
function renderCustomerTable() {
    const tbody = document.getElementById('customerTableBody');
    const filter = document.getElementById('phaseFilter').value;
    
    tbody.innerHTML = '';
    
    const filteredCustomers = filter === 'all' ? 
        customers : 
        customers.filter(c => c.phase === filter);
    
    if (filteredCustomers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 30px; color: #999;">
                    Keine Kunden vorhanden. Klicken Sie auf "+ Neuer Kunde/Auftrag" um zu starten.
                </td>
            </tr>
        `;
        return;
    }
    
    filteredCustomers
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .forEach(customer => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${customer.customerNumber}</td>
                <td>${customer.contactPerson}</td>
                <td>${customer.company}</td>
                <td>${customer.orderDate}</td>
                <td><span class="phase-badge phase-${customer.phase}">${getPhaseLabel(customer.phase)}</span></td>
                <td>${(customer.totalAmountGross || 0).toFixed(2)} €</td>
                <td>
                    <button class="action-btn" onclick="openActionModal('${customer.id}')">Verwalten</button>
                </td>
            `;
            tbody.appendChild(row);
        });
}

// Phasen-Label
function getPhaseLabel(phase) {
    const labels = {
        'angebot': 'Angebot',
        'auftragsbestätigung': 'AB',
        'rechnung': 'Rechnung',
        'abgeschlossen': 'Abgeschlossen'
    };
    return labels[phase] || phase;
}

// Aktions-Modal öffnen
function openActionModal(customerId) {
    currentCustomerId = customerId;
    const customer = customers.find(c => c.id === customerId);
    
    document.getElementById('actionModalTitle').textContent = 
        `Auftrag ${customer.customerNumber} - ${customer.company}`;
    
    // Event Listeners für Aktionen
    document.getElementById('viewDetailsBtn').onclick = () => viewDetails(customerId);
    document.getElementById('previewDocBtn').onclick = () => showPdfPreview(customerId);
    document.getElementById('nextPhaseBtn').onclick = () => moveToNextPhase(customerId);
    document.getElementById('deleteOrderBtn').onclick = () => deleteOrder(customerId);
    
    // Nächste Phase Button anpassen
    const nextPhaseBtn = document.getElementById('nextPhaseBtn');
    if (customer.phase === 'abgeschlossen') {
        nextPhaseBtn.style.display = 'none';
    } else {
        nextPhaseBtn.style.display = 'block';
        nextPhaseBtn.textContent = `Weiter zu ${getNextPhaseLabel(customer.phase)}`;
    }
    
    document.getElementById('actionModal').style.display = 'block';
}

// Nächste Phase Label
function getNextPhaseLabel(currentPhase) {
    const nextPhases = {
        'angebot': 'Auftragsbestätigung',
        'auftragsbestätigung': 'Rechnung',
        'rechnung': 'Abgeschlossen'
    };
    return nextPhases[currentPhase] || '';
}

// Details anzeigen
function viewDetails(customerId) {
    const customer = customers.find(c => c.id === customerId);
    
    let itemsHtml = customer.items.map(item => `
        <tr>
            <td>${item.description}</td>
            <td>${item.quantity}</td>
            <td>${item.price.toFixed(2)} €</td>
            <td>${item.total.toFixed(2)} €</td>
        </tr>
    `).join('');
    
    const detailsHtml = `
        <div style="max-width: 600px;">
            <h3>${customer.company}</h3>
            <p><strong>Ansprechpartner:</strong> ${customer.contactPerson}</p>
            <p><strong>E-Mail:</strong> ${customer.email}</p>
            <p><strong>Telefon:</strong> ${customer.phone}</p>
            <p><strong>Adresse:</strong> ${customer.address}, ${customer.zip} ${customer.city}</p>
            <hr style="margin: 20px 0;">
            <p><strong>Auftragsbeschreibung:</strong> ${customer.description}</p>
            <h4>Positionen:</h4>
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #f0f0f0;">
                        <th style="padding: 8px; text-align: left;">Beschreibung</th>
                        <th style="padding: 8px; text-align: right;">Menge</th>
                        <th style="padding: 8px; text-align: right;">Preis</th>
                        <th style="padding: 8px; text-align: right;">Gesamt</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
                <tfoot>
                    <tr style="font-weight: bold; background: #f9f9f9;">
                        <td colspan="3" style="padding: 8px; text-align: right;">Nettobetrag:</td>
                        <td style="padding: 8px; text-align: right;">${customer.totalAmount.toFixed(2)} €</td>
                    </tr>
                    <tr style="background: #f9f9f9;">
                        <td colspan="3" style="padding: 8px; text-align: right;">MwSt. (19%):</td>
                        <td style="padding: 8px; text-align: right;">${customer.vatAmount.toFixed(2)} €</td>
                    </tr>
                    <tr style="font-weight: bold; background: #e8f5e9;">
                        <td colspan="3" style="padding: 8px; text-align: right;">Bruttobetrag:</td>
                        <td style="padding: 8px; text-align: right;">${customer.totalAmountGross.toFixed(2)} €</td>
                    </tr>
                </tfoot>
            </table>
        </div>
    `;
    
    document.getElementById('actionContent').innerHTML = detailsHtml;
}

// PDF Vorschau anzeigen
function showPdfPreview(customerId) {
    const customer = customers.find(c => c.id === customerId);
    
    // Dokument-Typ basierend auf Phase
    const docTypes = {
        'angebot': 'Angebot',
        'auftragsbestätigung': 'Auftragsbestätigung',
        'rechnung': 'Rechnung',
        'abgeschlossen': 'Rechnung'
    };
    
    const docType = docTypes[customer.phase];
    const docNumber = `${docType.substring(0, 3).toUpperCase()}-${customer.customerNumber}`;
    
    // PDF Vorschau Titel
    document.getElementById('pdfPreviewTitle').textContent = `${docType} - ${customer.company}`;
    
    // Zusätzliche Texte je nach Dokumenttyp
    const docTexts = {
        'angebot': {
            greeting: 'Sehr geehrte Damen und Herren,',
            intro: 'vielen Dank für Ihre Anfrage. Gerne unterbreiten wir Ihnen folgendes Angebot:',
            validity: 'Dieses Angebot ist 30 Tage gültig.',
            closing: 'Wir freuen uns auf Ihre Rückmeldung und stehen für Rückfragen gerne zur Verfügung.'
        },
        'auftragsbestätigung': {
            greeting: 'Sehr geehrte Damen und Herren,',
            intro: 'vielen Dank für Ihren Auftrag. Wir bestätigen Ihnen hiermit folgende Leistungen:',
            validity: 'Die Lieferung erfolgt innerhalb von 14 Werktagen.',
            closing: 'Wir danken für Ihr Vertrauen und werden die Leistungen wie vereinbart erbringen.'
        },
        'rechnung': {
            greeting: 'Sehr geehrte Damen und Herren,',
            intro: 'vielen Dank für Ihr Vertrauen in FJ Marketing. Hiermit stellen wir Ihnen folgende Leistungen in Rechnung.',
            validity: 'Zahlbar innerhalb von 14 Tagen ohne Abzug.',
            closing: 'Vielen Dank für Ihr Vertrauen und die angenehme Zusammenarbeit.'
        },
        'abgeschlossen': {
            greeting: 'Sehr geehrte Damen und Herren,',
            intro: 'vielen Dank für Ihr Vertrauen in FJ Marketing. Hiermit stellen wir Ihnen folgende Leistungen in Rechnung.',
            validity: 'Zahlbar innerhalb von 14 Tagen ohne Abzug.',
            closing: 'Vielen Dank für Ihr Vertrauen und die angenehme Zusammenarbeit.'
        }
    };
    
    const texts = docTexts[customer.phase];
    
    // PDF Inhalt generieren
    const pdfContent = document.getElementById('pdfContent');
    pdfContent.innerHTML = `
        <div class="pdf-page" id="pdfPage">
            <div class="pdf-header-section">
                <div class="pdf-header-content">
                    <div>
                        <div class="pdf-logo-text" style="font-size: 24px; font-weight: 700; color: white;">FJ Marketing</div>
                    </div>
                    <div class="pdf-header-info">
                        <div class="pdf-title">${docType}</div>
                        <div class="pdf-number">${docNumber}</div>
                        <div class="pdf-number">Datum: ${new Date().toLocaleDateString('de-DE')}</div>
                    </div>
                </div>
            </div>
            
            <div class="pdf-body-content">
                <div class="pdf-addresses">
                    <div class="pdf-address-block">
                        <h4>Rechnungsempfänger</h4>
                        <p>${customer.company}</p>
                        <p>${customer.contactPerson}</p>
                        <p>${customer.address}</p>
                        <p>${customer.zip} ${customer.city}</p>
                        <p style="margin-top: 12px; color: #5f6368; font-size: 13px;">
                            ${customer.email}<br>
                            ${customer.phone}
                        </p>
                    </div>
                    <div class="pdf-address-block">
                        <h4>Absender</h4>
                        <p>FJ Marketing</p>
                        <p>Holzgasse 11</p>
                        <p>86978 Hohenfurch</p>
                        <p style="margin-top: 12px; color: #5f6368; font-size: 13px;">
                            office@fj-marketing.com<br>
                            0160 90805016<br>
                            www.fj-marketing.com
                        </p>
                    </div>
                </div>
                
                <div style="margin: 30px 0 20px 0; line-height: 1.6; color: #1a1a1a; font-size: 12px;">
                    <p style="margin-bottom: 10px;">${texts.greeting}</p>
                    <p>${texts.intro}</p>
                </div>
                
                <table class="pdf-items-table">
                    <thead>
                        <tr>
                            <th style="width: 60px;">Pos.</th>
                            <th>Beschreibung</th>
                            <th class="text-right" style="width: 80px;">Menge</th>
                            <th class="text-right" style="width: 100px;">Einzelpreis</th>
                            <th class="text-right" style="width: 120px;">Gesamtpreis</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${customer.items.map((item, index) => `
                            <tr>
                                <td class="position-number">${index + 1}</td>
                                <td>${item.description}</td>
                                <td class="text-right">${item.quantity}</td>
                                <td class="text-right">${item.price.toFixed(2)} €</td>
                                <td class="text-right">${item.total.toFixed(2)} €</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                
                <div class="pdf-total-section">
                    <table class="pdf-total-table">
                        <tr class="subtotal-row">
                            <td>Zwischensumme (netto):</td>
                            <td>${customer.totalAmount.toFixed(2)} €</td>
                        </tr>
                        <tr>
                            <td>zzgl. MwSt. (19%):</td>
                            <td>${customer.vatAmount.toFixed(2)} €</td>
                        </tr>
                        <tr class="total-row">
                            <td>Gesamtbetrag (brutto):</td>
                            <td>${customer.totalAmountGross.toFixed(2)} €</td>
                        </tr>
                    </table>
                </div>
                
                <div class="pdf-notes">
                    <h4>Hinweise</h4>
                    <p>${texts.validity}</p>
                    ${customer.phase === 'rechnung' || customer.phase === 'abgeschlossen' ? `
                        <p style="margin-top: 10px;">
                            <strong>Bankverbindung:</strong><br>
                            Bank: Raiffeisenbank Pfaffenwinkel<br>
                            IBAN: DE31 7016 9509 0000 9282 83<br>
                            BIC: GENODEF1PEI<br>
                            Verwendungszweck: ${docNumber}
                        </p>
                    ` : ''}
                </div>
                
                <div style="margin: 20px 0; line-height: 1.6; color: #1a1a1a; font-size: 12px;">
                    <p>${texts.closing}</p>
                    <p style="margin-top: 15px;">Mit freundlichen Grüßen<br><strong>Ihr Team von FJ Marketing</strong></p>
                </div>
            </div>
            
            <div class="pdf-footer">
                <div class="pdf-footer-content">
                    <p>Vielen Dank für Ihr Vertrauen!</p>
                    <p>
                        FJ Marketing • Holzgasse 11 • 86978 Hohenfurch<br>
                        Tel: 0160 90805016 • E-Mail: office@fj-marketing.com • www.fj-marketing.com
                    </p>
                    <p class="footer-details">
                        Geschäftsführer: Felix Janßen • Steuer-Nr.: 168/232/90016
                    </p>
                </div>
            </div>
            
            <!-- AGB Section -->
            <div class="pdf-agb-section">
                <h2 class="pdf-agb-title">Allgemeine Geschäftsbedingungen (AGB)</h2>
                <div class="pdf-agb-company">
                    <strong>FJ Marketing</strong><br>
                    Holzgasse 11<br>
                    86978 Hohenfurch<br>
                    Deutschland
                </div>
                
                <div class="pdf-agb-content">
                    <h3>§ 1 Geltungsbereich</h3>
                    <p>(1) Diese Allgemeinen Geschäftsbedingungen gelten für alle Verträge zwischen FJ Marketing (nachfolgend „Agentur") und ihren Kunden über die Erbringung von Marketing-, Design-, Entwicklungs- und Beratungsdienstleistungen.</p>
                    <p>(2) Die AGB gelten sowohl gegenüber Verbrauchern (§ 13 BGB) als auch gegenüber Unternehmern (§ 14 BGB), sofern nicht ausdrücklich anders geregelt.</p>
                    <p>(3) Entgegenstehende oder abweichende Bedingungen des Kunden werden nur Vertragsbestandteil, wenn die Agentur deren Geltung ausdrücklich schriftlich zustimmt.</p>
                    
                    <h3>§ 2 Leistungen der Agentur</h3>
                    <p>Die Agentur bietet insbesondere folgende Leistungen an:</p>
                    <ul>
                        <li>Grafikdesign</li>
                        <li>Videoproduktion</li>
                        <li>Videoschnitt (Video Editing)</li>
                        <li>Webdesign</li>
                        <li>Webentwicklung</li>
                        <li>Softwareentwicklung</li>
                        <li>Social-Media-Marketing</li>
                        <li>Suchmaschinenoptimierung (SEO)</li>
                        <li>Marketingberatung</li>
                        <li>Weitere individuell vereinbarte Dienstleistungen</li>
                    </ul>
                    <p>Der konkrete Leistungsumfang ergibt sich ausschließlich aus dem jeweiligen Angebot, Vertrag oder der Auftragsbestätigung.</p>
                    
                    <h3>§ 3 Angebote und Vertragsschluss</h3>
                    <p>(1) Sämtliche Angebote der Agentur sind freibleibend und unverbindlich.</p>
                    <p>(2) Durch die Annahme eines Angebots durch den Kunden entsteht noch kein Vertrag.</p>
                    <p>(3) Nach Annahme des Angebots durch den Kunden erstellt die Agentur eine Auftragsbestätigung.</p>
                    <p>(4) Erst mit Zugang der Auftragsbestätigung beim Kunden kommt ein verbindlicher Vertrag zustande.</p>
                    <p>(5) Mündliche Nebenabreden bedürfen zu ihrer Wirksamkeit der schriftlichen Bestätigung durch die Agentur.</p>
                    
                    <h3>§ 4 Mitwirkungspflichten des Kunden</h3>
                    <p>(1) Der Kunde stellt sämtliche zur Durchführung des Projekts erforderlichen Informationen, Zugangsdaten, Inhalte, Bilder, Logos, Texte und sonstigen Materialien rechtzeitig zur Verfügung.</p>
                    <p>(2) Verzögerungen aufgrund fehlender Mitwirkung des Kunden verlängern vereinbarte Fristen entsprechend.</p>
                    <p>(3) Entsteht der Agentur durch verspätete oder fehlerhafte Mitwirkung ein Mehraufwand, kann dieser gesondert berechnet werden.</p>
                    
                    <h3>§ 5 Vergütung</h3>
                    <p>(1) Die Vergütung ergibt sich aus dem jeweiligen Angebot oder der Auftragsbestätigung.</p>
                    <p>(2) Die Agentur bietet sowohl einmalige Projektleistungen als auch laufende Dienstleistungen auf monatlicher Basis an.</p>
                    <p>(3) Rechnungen sind innerhalb von 14 Tagen nach Rechnungsdatum ohne Abzug zahlbar, sofern nichts anderes vereinbart wurde.</p>
                    <p>(4) Die Agentur ist berechtigt, bei größeren Projekten oder nach individueller Vereinbarung eine angemessene Anzahlung zu verlangen.</p>
                    <p>(5) Bei Zahlungsverzug gelten die gesetzlichen Verzugsregelungen.</p>
                    
                    <h3>§ 6 Leistungsfristen</h3>
                    <p>(1) Angegebene Termine und Fristen stellen grundsätzlich unverbindliche Zieltermine dar, sofern sie nicht ausdrücklich schriftlich als verbindlich vereinbart wurden.</p>
                    <p>(2) Verzögerungen aufgrund höherer Gewalt oder fehlender Mitwirkung des Kunden verlängern vereinbarte Fristen angemessen.</p>
                    
                    <h3>§ 7 Änderungswünsche</h3>
                    <p>(1) Änderungs- oder Erweiterungswünsche nach Beginn der Leistungserbringung sind gesondert zu vergüten.</p>
                    <p>(2) Die Agentur erstellt auf Wunsch ein Nachtragsangebot über die zusätzlichen Leistungen.</p>
                    
                    <h3>§ 8 Abnahme</h3>
                    <p>(1) Soweit die Leistung abnahmefähig ist, insbesondere bei Webseiten, Softwareentwicklungen oder Designprojekten, hat der Kunde die Leistung unverzüglich zu prüfen.</p>
                    <p>(2) Erfolgt innerhalb von 14 Kalendertagen nach Übergabe keine schriftliche Mängelanzeige, gilt die Leistung als abgenommen.</p>
                    <p>(3) Unwesentliche Mängel berechtigen nicht zur Verweigerung der Abnahme.</p>
                    
                    <h3>§ 9 Nutzungsrechte und Rohdaten</h3>
                    <p>(1) Nach vollständiger Bezahlung erhält der Kunde die vereinbarten Nutzungsrechte an den erstellten Arbeitsergebnissen.</p>
                    <p>(2) Die Nutzungsrechte gehen erst nach vollständiger Zahlung sämtlicher Forderungen aus dem jeweiligen Auftrag auf den Kunden über.</p>
                    <p>(3) Der Kunde erhält sowohl die Endprodukte als auch die vorhandenen Rohdateien, sofern nicht ausdrücklich etwas anderes vereinbart wurde.</p>
                    <p>(4) Die Agentur bleibt Urheber sämtlicher urheberrechtlich geschützter Werke.</p>
                    
                    <h3>§ 10 Referenznutzung</h3>
                    <p>(1) Die Agentur ist berechtigt, den Namen des Kunden, das Firmenlogo sowie die erstellten Projekte zu Referenzzwecken zu verwenden.</p>
                    <p>(2) Die Referenznutzung darf insbesondere erfolgen auf: der Website der Agentur, Social-Media-Kanälen, Präsentationen, Angebotsunterlagen und Werbematerialien.</p>
                    <p>(3) Der Kunde kann einer Referenznutzung aus berechtigtem Interesse schriftlich widersprechen.</p>
                    
                    <h3>§ 11 Gewährleistung</h3>
                    <p>(1) Es gelten die gesetzlichen Gewährleistungsrechte.</p>
                    <p>(2) Der Kunde hat offensichtliche Mängel unverzüglich nach Kenntnis mitzuteilen.</p>
                    <p>(3) Die Agentur hat das Recht zur Nachbesserung.</p>
                    
                    <h3>§ 12 Haftung</h3>
                    <p>(1) Die Agentur haftet uneingeschränkt für Schäden aus Vorsatz oder grober Fahrlässigkeit.</p>
                    <p>(2) Bei leichter Fahrlässigkeit haftet die Agentur nur bei Verletzung wesentlicher Vertragspflichten und beschränkt auf den vorhersehbaren, vertragstypischen Schaden.</p>
                    <p>(3) Eine Haftung für entgangenen Gewinn, mittelbare Schäden oder Folgeschäden ist ausgeschlossen, soweit gesetzlich zulässig.</p>
                    <p>(4) Die Agentur übernimmt keine Garantie für bestimmte wirtschaftliche Erfolge, insbesondere nicht für: Umsatzsteigerungen, Leadzahlen, Suchmaschinenrankings, Reichweiten, Werbeerfolge oder Social-Media-Wachstum.</p>
                    
                    <h3>§ 13 Vertragslaufzeiten und Kündigung</h3>
                    <p>(1) Vertragslaufzeiten ergeben sich aus dem jeweiligen Angebot, Vertrag oder der Auftragsbestätigung.</p>
                    <p>(2) Sofern nichts anderes vereinbart wurde, endet ein Projektvertrag automatisch mit vollständiger Leistungserbringung.</p>
                    <p>(3) Laufende Verträge können nach den jeweils vereinbarten Kündigungsfristen gekündigt werden.</p>
                    <p>(4) Das Recht zur außerordentlichen Kündigung aus wichtigem Grund bleibt unberührt.</p>
                    
                    <h3>§ 14 Vertraulichkeit</h3>
                    <p>Beide Vertragsparteien verpflichten sich, sämtliche vertraulichen Informationen der jeweils anderen Partei geheim zu halten und nicht an Dritte weiterzugeben.</p>
                    
                    <h3>§ 15 Schlussbestimmungen</h3>
                    <p>(1) Es gilt das Recht der Bundesrepublik Deutschland unter Ausschluss des UN-Kaufrechts.</p>
                    <p>(2) Ist der Kunde Kaufmann, juristische Person des öffentlichen Rechts oder öffentlich-rechtliches Sondervermögen, ist Gerichtsstand der Sitz der Agentur.</p>
                    <p>(3) Sollten einzelne Bestimmungen dieser AGB ganz oder teilweise unwirksam sein oder werden, bleibt die Wirksamkeit der übrigen Bestimmungen unberührt.</p>
                </div>
            </div>
        </div>
    `;
    
    // Event Listener für Download Button
    document.getElementById('downloadPdfBtn').onclick = () => downloadPdf(customer, docType, docNumber);
    
    // Modals wechseln
    document.getElementById('actionModal').style.display = 'none';
    document.getElementById('pdfPreviewModal').style.display = 'block';
    
    // Close Button für PDF Preview
    document.getElementById('closePdfPreview').onclick = function() {
        document.getElementById('pdfPreviewModal').style.display = 'none';
    };
}

// PDF Download
function downloadPdf(customer, docType, docNumber) {
    const element = document.getElementById('pdfPage');
    
    const opt = {
        margin: [10, 10, 10, 10],
        filename: `${docNumber}_${customer.company.replace(/\s/g, '_')}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false
        },
        jsPDF: { 
            unit: 'mm', 
            format: 'a4', 
            orientation: 'portrait'
        },
        pagebreak: { mode: 'css', before: '.pdf-agb-section' }
    };
    
    // PDF erstellen und downloaden
    html2pdf().set(opt).from(element).save().then(() => {
        console.log('PDF erfolgreich erstellt');
    }).catch(err => {
        console.error('Fehler beim PDF-Download:', err);
        alert('Fehler beim PDF-Download. Bitte versuchen Sie es erneut.');
    });
}

// E-Mail senden Funktion entfernt - wird nicht mehr benötigt

// Zur nächsten Phase wechseln
async function moveToNextPhase(customerId) {
    const customer = customers.find(c => c.id === customerId);
    const phases = ['angebot', 'auftragsbestätigung', 'rechnung', 'abgeschlossen'];
    const currentIndex = phases.indexOf(customer.phase);
    
    if (currentIndex < phases.length - 1) {
        customer.phase = phases[currentIndex + 1];
        
        // In Supabase speichern
        await saveCustomer(customer);
        await loadCustomers();
        
        renderCustomerTable();
        document.getElementById('actionModal').style.display = 'none';
        alert(`Auftrag wurde zu "${getPhaseLabel(customer.phase)}" verschoben.`);
    }
}

// Auftrag löschen
async function deleteOrder(customerId) {
    if (confirm('Möchten Sie diesen Auftrag wirklich löschen?')) {
        const customer = customers.find(c => c.id === customerId);
        
        // Aus Supabase löschen
        if (customer.id) {
            try {
                const { error } = await supabaseClient
                    .from('customers')
                    .delete()
                    .eq('id', customer.id);
                
                if (error) throw error;
                console.log('Kunde aus Datenbank gelöscht');
            } catch (error) {
                console.error('Fehler beim Löschen:', error);
                alert('Fehler beim Löschen aus Datenbank. Nur lokal entfernt.');
            }
        }
        
        // Lokal löschen
        customers = customers.filter(c => c.id !== customerId);
        saveCustomers();
        renderCustomerTable();
        document.getElementById('actionModal').style.display = 'none';
        alert('Auftrag wurde gelöscht.');
    }
}
