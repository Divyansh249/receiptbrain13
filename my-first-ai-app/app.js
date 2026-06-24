// ReceiptBrain Application Script
// Reference Date for calculations (matches system metadata)
const TODAY = new Date('2026-06-23');

// Helper to parse database IDs safely (handles local integers and cloud UUIDs)
function parseId(id) {
    if (id === null || id === undefined) return id;
    return isNaN(Number(id)) ? id : Number(id);
}

// 1. DATABASE LAYER: IndexedDB Wrapper
class ReceiptBrainDB {
    constructor() {
        this.dbName = 'receipt_brain_db';
        this.dbVersion = 1;
        this.db = null;
    }

    init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = (e) => {
                console.error("IndexedDB error:", e);
                reject(e);
            };

            request.onsuccess = (e) => {
                this.db = e.target.result;
                resolve(this.db);
            };

            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('products')) {
                    const store = db.createObjectStore('products', { keyPath: 'id', autoIncrement: true });
                    store.createIndex('name', 'name', { unique: false });
                    store.createIndex('category', 'category', { unique: false });
                }
            };
        });
    }

    getAll() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readonly');
            const store = transaction.objectStore('products');
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    get(id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readonly');
            const store = transaction.objectStore('products');
            const request = store.get(parseId(id));
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    add(product) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readwrite');
            const store = transaction.objectStore('products');
            const request = store.add(product);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    update(product) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readwrite');
            const store = transaction.objectStore('products');
            const request = store.put(product);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    delete(id) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['products'], 'readwrite');
            const store = transaction.objectStore('products');
            const request = store.delete(parseId(id));
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
}

// Global Application Instance
const db = new ReceiptBrainDB();

// 2. MOCK GRAPHICS GENERATORS
// Renders beautiful SVGs dynamically to ensure no empty/broken assets
function getCategoryIconSvg(category) {
    switch (category) {
        case 'Electronics':
            return `<path d="M160,110 h80 a4,4 0 0,1 4,4 v25 a0,0 0 0,1 0,0 h-88 a0,0 0 0,1 0,0 v-25 a4,4 0 0,1 4,-4 z" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round"/>
                    <path d="M140,140 h120 a4,4 0 0,1 4,4 v4 a4,4 0 0,1 -4,4 h-120 a4,4 0 0,1 -4,-4 v-4 a4,4 0 0,1 4,-4 z" fill="white"/>`;
        case 'Accessories':
            return `<path d="M175,140 a25,25 0 0,1 50,0" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>
                    <rect x="170" y="135" width="10" height="15" rx="3" fill="white"/>
                    <rect x="220" y="135" width="10" height="15" rx="3" fill="white"/>`;
        case 'Furniture':
            return `<path d="M180,110 v30 h40 v-30 M170,140 h60 v6 M185,146 v20 M215,146 v20" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>`;
        case 'Mobile Devices':
            return `<rect x="180" y="100" width="40" height="70" rx="8" fill="none" stroke="white" stroke-width="4"/>
                    <circle cx="200" cy="158" r="3" fill="white"/>`;
        case 'Appliances':
            return `<rect x="175" y="100" width="50" height="70" rx="4" fill="none" stroke="white" stroke-width="4"/>
                    <line x1="175" y1="130" x2="225" y2="130" stroke="white" stroke-width="2"/>
                    <circle cx="200" cy="115" r="4" fill="white"/>`;
        case 'Vehicles':
            return `<rect x="170" y="125" width="60" height="20" rx="6" fill="white"/>
                    <circle cx="180" cy="148" r="6" fill="none" stroke="white" stroke-width="3"/>
                    <circle cx="220" cy="148" r="6" fill="none" stroke="white" stroke-width="3"/>
                    <path d="M180,125 l5,-15 h30 l5,15 z" fill="none" stroke="white" stroke-width="3"/>`;
        default:
            return `<polygon points="200,95 240,115 200,135 160,115" fill="none" stroke="white" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="160,115 200,135 200,165 160,145" fill="none" stroke="white" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="200,135 240,115 240,145 200,165" fill="none" stroke="white" stroke-width="3" stroke-linejoin="round"/>`;
    }
}

function generateSvgProductPhoto(name, category) {
    const hash = name.split('').reduce((acc, char) => char.charCodeAt(0) + (acc << 5) - acc, 0);
    const colors = [
        ['#4f46e5', '#818cf8'], // Indigo
        ['#0891b2', '#22d3ee'], // Cyan
        ['#059669', '#34d399'], // Emerald
        ['#dc2626', '#f87171'], // Red
        ['#d97706', '#fbbf24'], // Amber
        ['#7c3aed', '#a78bfa']  // Violet
    ];
    const pair = colors[Math.abs(hash) % colors.length];
    
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%" height="100%">
        <defs>
            <linearGradient id="grad-${Math.abs(hash)}" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${pair[0]}" />
                <stop offset="100%" stop-color="${pair[1]}" />
            </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#grad-${Math.abs(hash)})" />
        <circle cx="200" cy="130" r="50" fill="rgba(255,255,255,0.12)" />
        <g stroke-linecap="round" stroke-linejoin="round">
            ${getCategoryIconSvg(category)}
        </g>
        <text x="200" y="225" fill="white" font-family="'Plus Jakarta Sans', sans-serif" font-weight="bold" font-size="20" text-anchor="middle">${name}</text>
        <text x="200" y="250" fill="rgba(255,255,255,0.7)" font-family="'Inter', sans-serif" font-weight="500" font-size="12" text-anchor="middle">${category.toUpperCase()}</text>
    </svg>`;
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
}

function generateSvgReceipt(name, price, date, invoice) {
    const formattedPrice = Number(price).toLocaleString('en-IN');
    const tax = Math.round(price * 0.18);
    const subtotal = price - tax;
    
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 350 500" width="100%" height="100%">
        <rect width="100%" height="100%" fill="#f8fafc" />
        <rect x="10" y="10" width="330" height="480" rx="8" fill="white" stroke="#e2e8f0" stroke-width="2" />
        <text x="175" y="45" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="18" fill="#4f46e5" text-anchor="middle">RECEIPTBRAIN VAULT</text>
        <text x="175" y="65" font-family="'Inter', sans-serif" font-weight="600" font-size="9" fill="#94a3b8" text-anchor="middle">DIGITIZED WARRANTY PROOF</text>
        <line x1="25" y1="85" x2="325" y2="85" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="6,4" />
        
        <text x="30" y="115" font-family="'Inter', sans-serif" font-weight="700" font-size="10" fill="#64748b">INVOICE NUMBER:</text>
        <text x="160" y="115" font-family="'Inter', sans-serif" font-weight="700" font-size="10" fill="#0f172a">${invoice || 'INV-MOCK-8920'}</text>
        
        <text x="30" y="135" font-family="'Inter', sans-serif" font-weight="700" font-size="10" fill="#64748b">DATE OF SALE:</text>
        <text x="160" y="135" font-family="'Inter', sans-serif" font-weight="700" font-size="10" fill="#0f172a">${date}</text>
        
        <text x="30" y="155" font-family="'Inter', sans-serif" font-weight="700" font-size="10" fill="#64748b">PAYMENT SYSTEM:</text>
        <text x="160" y="155" font-family="'Inter', sans-serif" font-weight="700" font-size="10" fill="#0f172a">ONLINE GATEWAY / SECURE</text>
        
        <line x1="25" y1="180" x2="325" y2="180" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="6,4" />
        
        <text x="30" y="210" font-family="'Inter', sans-serif" font-weight="700" font-size="11" fill="#64748b">ITEM DESCRIPTION</text>
        <text x="320" y="210" font-family="'Inter', sans-serif" font-weight="700" font-size="11" fill="#64748b" text-anchor="end">TOTAL (INR)</text>
        
        <text x="30" y="240" font-family="'Inter', sans-serif" font-weight="700" font-size="13" fill="#0f172a">${name}</text>
        <text x="320" y="240" font-family="'Inter', sans-serif" font-weight="700" font-size="13" fill="#0f172a" text-anchor="end">₹${formattedPrice}</text>
        <text x="30" y="260" font-family="'Inter', sans-serif" font-size="9" fill="#94a3b8">Warranty Registered: Yes</text>
        
        <line x1="25" y1="290" x2="325" y2="290" stroke="#e2e8f0" stroke-width="1" />
        
        <text x="180" y="325" font-family="'Inter', sans-serif" font-weight="600" font-size="11" fill="#64748b" text-anchor="end">SUBTOTAL:</text>
        <text x="320" y="325" font-family="'Inter', sans-serif" font-weight="600" font-size="11" fill="#334155" text-anchor="end">₹${subtotal.toLocaleString('en-IN')}</text>
        
        <text x="180" y="345" font-family="'Inter', sans-serif" font-weight="600" font-size="11" fill="#64748b" text-anchor="end">GST (18%):</text>
        <text x="320" y="345" font-family="'Inter', sans-serif" font-weight="600" font-size="11" fill="#334155" text-anchor="end">₹${tax.toLocaleString('en-IN')}</text>
        
        <text x="180" y="375" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="14" fill="#0f172a" text-anchor="end">AMOUNT PAID:</text>
        <text x="320" y="375" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="14" fill="#4f46e5" text-anchor="end">₹${formattedPrice}</text>
        
        <line x1="25" y1="405" x2="325" y2="405" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="6,4" />
        
        <!-- Render Barcode Lines -->
        <g fill="#0f172a">
            <rect x="75" y="420" width="3" height="30" />
            <rect x="81" y="420" width="1" height="30" />
            <rect x="85" y="420" width="4" height="30" />
            <rect x="91" y="420" width="2" height="30" />
            <rect x="96" y="420" width="1" height="30" />
            <rect x="100" y="420" width="3" height="30" />
            <rect x="106" y="420" width="2" height="30" />
            <rect x="110" y="420" width="4" height="30" />
            <rect x="118" y="420" width="1" height="30" />
            <rect x="122" y="420" width="3" height="30" />
            <rect x="128" y="420" width="2" height="30" />
            <rect x="132" y="420" width="1" height="30" />
            
            <rect x="142" y="420" width="3" height="30" />
            <rect x="148" y="420" width="1" height="30" />
            <rect x="152" y="420" width="4" height="30" />
            <rect x="158" y="420" width="2" height="30" />
            
            <rect x="172" y="420" width="2" height="30" />
            <rect x="176" y="420" width="4" height="30" />
            <rect x="182" y="420" width="1" height="30" />
            <rect x="186" y="420" width="3" height="30" />
            <rect x="192" y="420" width="2" height="30" />
            <rect x="196" y="420" width="1" height="30" />
            <rect x="200" y="420" width="3" height="30" />
            <rect x="206" y="420" width="2" height="30" />
            <rect x="210" y="420" width="4" height="30" />
            <rect x="218" y="420" width="1" height="30" />
            <rect x="222" y="420" width="3" height="30" />
            <rect x="228" y="420" width="2" height="30" />
            <rect x="232" y="420" width="1" height="30" />
            <rect x="236" y="420" width="3" height="30" />
            <rect x="242" y="420" width="2" height="30" />
            <rect x="246" y="420" width="4" height="30" />
            <rect x="254" y="420" width="1" height="30" />
            <rect x="258" y="420" width="3" height="30" />
            <rect x="264" y="420" width="2" height="30" />
            <rect x="268" y="420" width="1" height="30" />
        </g>
        <text x="175" y="465" font-family="'Inter', sans-serif" font-size="8" fill="#94a3b8" text-anchor="middle">RECEIPT DATA EXTRACTION SECURE ID: 1751-29</text>
    </svg>`;
    return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
}

// 3. OCR SIMULATED PRESETS
const OCR_PRESETS = {
    airpods: {
        name: "Apple AirPods Pro (2nd Gen)",
        brand: "Apple",
        category: "Electronics",
        price: 24900,
        duration: 12,
        invoice: "INV-2901-A - Apple BKC Mumbai",
        purchaseDate: "2026-04-10",
        notes: "Activated AppleCare+ coverage. Serial Number: HMMX39210.",
        reminders: [90, 30, 15, 7, 1]
    },
    dell: {
        name: "Dell XPS 13 Laptop",
        brand: "Dell",
        category: "Electronics",
        price: 125000,
        duration: 24,
        invoice: "INV-8092-D - Dell Exclusive Delhi",
        purchaseDate: "2026-06-15",
        notes: "Premium Support Plus active. Service Tag: DST-89Y2-X3. Registered online.",
        reminders: [90, 30, 15, 7, 1]
    },
    chair: {
        name: "Ergonomic Office Chair",
        brand: "ErgoLite",
        category: "Furniture",
        price: 18500,
        duration: 36,
        invoice: "INV-7092-F - Featherlite India",
        purchaseDate: "2025-08-20",
        notes: "3-year structural warranty covers gas cylinder lift and castors.",
        reminders: [90, 30, 15, 7, 1]
    }
};

// Supabase Cloud Configuration (For developer hardcoding)
const DEFAULT_SUPABASE_URL = "";
const DEFAULT_SUPABASE_ANON_KEY = "";

let supabaseClient = null;

// Default Custom Categories
const DEFAULT_CATEGORIES = ['Electronics', 'Appliances', 'Furniture', 'Mobile Devices', 'Accessories', 'Vehicles', 'Home Products', 'Other'];

// 4. APP STATE MANAGEMENT
const AppState = {
    products: [],
    customCategories: [],
    activeView: 'view-dashboard',
    activeProductId: null,
    searchQuery: '',
    selectedCalendarDate: new Date(TODAY),
    currentCalendarMonth: new Date(TODAY),
    uploadedReceiptBase64: null,
    uploadedProductPhotoBase64: null,
    uploadedServiceAttachmentBase64: null,
    isGoogleLinked: false,
    isEmailLinked: false,
    isCloudActive: false,
    user: null,
    isSyncing: false
};

// 5. HELPER CALCULATORS
function getWarrantyInfo(purchaseDateStr, durationMonths) {
    const purchase = new Date(purchaseDateStr);
    const expiry = new Date(purchase);
    expiry.setMonth(expiry.getMonth() + Number(durationMonths));
    
    // Remaining time calculations relative to TODAY
    const timeDiff = expiry.getTime() - TODAY.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
    
    let status = 'Active';
    if (daysDiff <= 0) {
        status = 'Expired';
    } else if (daysDiff <= 30) {
        status = 'Expiring Soon';
    }

    return {
        expiryDate: expiry,
        expiryDateStr: expiry.toISOString().split('T')[0],
        daysRemaining: daysDiff,
        status: status
    };
}
// Supabase Integration Core Functions
function initSupabase() {
    let url = localStorage.getItem('receipt_brain_supabase_url') || DEFAULT_SUPABASE_URL;
    let key = localStorage.getItem('receipt_brain_supabase_key') || DEFAULT_SUPABASE_ANON_KEY;
    
    if (url && key && typeof supabase !== 'undefined') {
        try {
            supabaseClient = supabase.createClient(url, key);
            AppState.isCloudActive = true;
            console.log("Supabase Client initialized.");
            return true;
        } catch (err) {
            console.error("Supabase init error:", err);
            supabaseClient = null;
            AppState.isCloudActive = false;
            return false;
        }
    } else {
        supabaseClient = null;
        AppState.isCloudActive = false;
        return false;
    }
}

function setupSupabaseAuthListener() {
    if (!supabaseClient) return;
    
    supabaseClient.auth.onAuthStateChange(async (event, session) => {
        console.log("Supabase Auth Event:", event);
        if (session && session.user) {
            AppState.user = session.user;
            const statusText = document.getElementById('supabase-sync-status-text');
            if (statusText) statusText.textContent = "Synchronizing data...";
            await syncDataWithSupabase();
            if (statusText) statusText.textContent = "Cloud database synced & active.";
        } else {
            AppState.user = null;
        }
        updateSupabaseUIState();
        renderAllViews();
    });
}

function updateSupabaseUIState() {
    const offlineCard = document.getElementById('supabase-offline-card');
    const unauthCard = document.getElementById('supabase-unauth-card');
    const authCard = document.getElementById('supabase-auth-card');
    
    const configUrlInput = document.getElementById('sup-config-url');
    const configKeyInput = document.getElementById('sup-config-key');
    
    if (configUrlInput) configUrlInput.value = localStorage.getItem('receipt_brain_supabase_url') || DEFAULT_SUPABASE_URL;
    if (configKeyInput) configKeyInput.value = localStorage.getItem('receipt_brain_supabase_key') || DEFAULT_SUPABASE_ANON_KEY;

    if (!offlineCard || !unauthCard || !authCard) return;

    if (!supabaseClient) {
        offlineCard.classList.remove('hidden');
        unauthCard.classList.add('hidden');
        authCard.classList.add('hidden');
    } else {
        offlineCard.classList.add('hidden');
        if (AppState.user) {
            unauthCard.classList.add('hidden');
            authCard.classList.remove('hidden');
            const emailEl = document.getElementById('supabase-user-email');
            if (emailEl) emailEl.textContent = AppState.user.email;
        } else {
            unauthCard.classList.remove('hidden');
            authCard.classList.add('hidden');
        }
    }
}

async function syncDataWithSupabase() {
    if (!supabaseClient || !AppState.user) return;
    AppState.isSyncing = true;
    
    try {
        // 1. Fetch cloud products
        const { data: cloudProducts, error } = await supabaseClient
            .from('products')
            .select('*');
            
        if (error) throw error;
        
        // 2. Fetch local products
        const localProducts = await db.getAll();
        
        // 3. Migrate local products with integer IDs (offline items) to cloud
        for (const lp of localProducts) {
            if (!isNaN(Number(lp.id))) {
                const oldId = lp.id;
                delete lp.id; // Let Supabase assign UUID
                lp.user_id = AppState.user.id;
                
                const { data: newCp, error: insErr } = await supabaseClient
                    .from('products')
                    .insert(lp)
                    .select()
                    .single();
                    
                if (insErr) {
                    console.error("Sync migration error:", insErr);
                } else if (newCp) {
                    await db.delete(oldId);
                    await db.update(newCp);
                }
            }
        }
        
        // 4. Overwrite local IndexedDB with up-to-date cloud records
        if (cloudProducts && cloudProducts.length > 0) {
            for (const cp of cloudProducts) {
                await db.update(cp);
            }
        }
        
        console.log("Cloud synchronization completed.");
    } catch (err) {
        console.error("Cloud sync error:", err);
    } finally {
        AppState.isSyncing = false;
    }
}

// Email Dispatcher Core Functions (Web3Forms Integration)
function updateEmailUIState() {
    const dot = document.getElementById('email-sync-dot');
    const desc = document.getElementById('email-sync-status-desc');
    const disableBtn = document.getElementById('btn-clear-email-config');
    const saveBtn = document.getElementById('btn-save-email-config');
    
    const recipientInput = document.getElementById('email-recipient-input');
    const keyInput = document.getElementById('email-web3forms-key');
    
    const savedRecipient = localStorage.getItem('receipt_brain_email_recipient');
    const savedKey = localStorage.getItem('receipt_brain_email_key');

    if (recipientInput) recipientInput.value = savedRecipient || "";
    if (keyInput) keyInput.value = savedKey || "";

    if (!dot || !desc || !disableBtn || !saveBtn) return;

    if (savedRecipient && savedKey) {
        dot.style.backgroundColor = 'var(--color-active)';
        desc.textContent = `Email alert dispatcher active. Sending real warnings to ${savedRecipient}.`;
        disableBtn.disabled = false;
        saveBtn.textContent = "Connected";
    } else {
        dot.style.backgroundColor = 'var(--color-expiring)';
        desc.textContent = "Local mock dispatch. Configure your Web3Forms key below to send real emails.";
        disableBtn.disabled = true;
        saveBtn.textContent = "Enable Email Alerts";
    }
}

async function dispatchEmailReminder(product, daysRemaining, expiryDate) {
    const recipient = localStorage.getItem('receipt_brain_email_recipient');
    const key = localStorage.getItem('receipt_brain_email_key');

    // 1. Mock Dispatch Fallback (if no credentials are set)
    if (!recipient || !key) {
        console.log(`[Mock Email] Dispatching expiry warning for ${product.name} to registered inbox.`);
        
        // Push to local service timeline for audit trail
        const mockLog = {
            date: TODAY.toISOString().split('T')[0],
            cost: 0,
            center: "ReceiptBrain Email Dispatcher",
            desc: `[Mock Alert] Warranty expiry warning email dispatched to registered address. Expiry: ${expiryDate} (${daysRemaining} days remaining).`
        };
        
        if (!product.serviceHistory) product.serviceHistory = [];
        product.serviceHistory.push(mockLog);
        await db.update(product);
        
        if (supabaseClient && AppState.user) {
            product.user_id = AppState.user.id;
            await supabaseClient.from('products').upsert(product);
        }
        
        await syncProductsFromDB();
        renderDetails(product.id);
        
        alert(`✉️ Mock Email Dispatched!\n\nReceiptBrain simulated a warranty warning email for "${product.name}" to your inbox.\n\nA log has been added to your product's service history timeline.`);
        return;
    }

    // 2. Real Web3Forms HTTP Dispatch
    try {
        const payload = {
            access_key: key,
            name: "ReceiptBrain Vault Alert",
            email: recipient,
            subject: `[ReceiptBrain Alert] Warranty Expiry Reminder: ${product.name}`,
            message: `Hi there!\n\nThis is an automated warranty reminder from your secure ReceiptBrain Vault.\n\nProduct Details:\n- Name: ${product.name}\n- Brand: ${product.brand || 'N/A'}\n- Category: ${product.category}\n- Purchase Date: ${product.purchaseDate}\n- Price: ₹${product.price.toLocaleString('en-IN')}\n- Expiry Date: ${expiryDate}\n- Remaining Coverage: ${daysRemaining} days\n\nThis is a friendly reminder to inspect your device for any hardware defects or performance issues before your warranty coverage ends.\n\nSecurely stored in your ReceiptBrain Vault.`
        };

        const response = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (response.ok && result.success) {
            // Real Email Sent! Save log to audit trail
            const successLog = {
                date: TODAY.toISOString().split('T')[0],
                cost: 0,
                center: "ReceiptBrain Email Service (Web3Forms)",
                desc: `[Real Alert] Expiry warning email dispatched successfully to ${recipient} (Expiry: ${expiryDate}).`
            };
            
            if (!product.serviceHistory) product.serviceHistory = [];
            product.serviceHistory.push(successLog);
            await db.update(product);
            
            if (supabaseClient && AppState.user) {
                product.user_id = AppState.user.id;
                await supabaseClient.from('products').upsert(product);
            }
            
            await syncProductsFromDB();
            renderDetails(product.id);
            
            alert(`✉️ Real Email Dispatched!\n\nA physical warranty warning email has been sent to "${recipient}" for your product "${product.name}".\n\nAudit log added to the service timeline.`);
        } else {
            throw new Error(result.message || "Endpoint error response.");
        }
    } catch (err) {
        console.error("Web3Forms email dispatch failed:", err);
        alert(`⚠️ Real Email Dispatch Failed!\n\nError: ${err.message}\n\nPlease check your Web3Forms Access Key in Settings or your network connection.`);
    }
}

// 6. INITIALIZATION & SETUP
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await db.init();
        await loadCustomCategories();
        
        // One-time database reset to clear examples from previous launches
        if (!localStorage.getItem('receipt_brain_vault_cleaned_v2')) {
            const tempProducts = await db.getAll();
            for (const p of tempProducts) {
                await db.delete(p.id);
            }
            localStorage.setItem('receipt_brain_vault_cleaned_v2', 'true');
        }

        // Initialize Supabase Integration
        const isConnected = initSupabase();
        if (isConnected) {
            setupSupabaseAuthListener();
            try {
                const { data: { session } } = await supabaseClient.auth.getSession();
                if (session && session.user) {
                    AppState.user = session.user;
                    await syncDataWithSupabase();
                }
            } catch (authErr) {
                console.error("Auth session restore failed:", authErr);
            }
        }

        await syncProductsFromDB();
        // Database starts empty for user products
        
        setupTheme();
        bindEventListeners();
        renderCategoriesDropdown();
        renderCategoriesChips();
        
        // Navigation Initial Route
        navigateTo('view-dashboard');
        
        // Trigger simulated push notification after delay
        triggerSimulatedNotification();
        
    } catch (err) {
        console.error("Database boot failure:", err);
    }
});

// Load custom categories from local storage
async function loadCustomCategories() {
    const saved = localStorage.getItem('receipt_brain_custom_categories');
    if (saved) {
        AppState.customCategories = JSON.parse(saved);
    } else {
        AppState.customCategories = [];
    }
}

async function syncProductsFromDB() {
    AppState.products = await db.getAll();
}

async function insertMockProducts() {
    const mock1 = {
        name: "Dell Inspiron 15 Laptop",
        brand: "Dell",
        category: "Electronics",
        price: 85000,
        purchaseDate: "2026-06-15",
        duration: 12,
        expiryDate: "2027-06-15",
        invoice: "INV-2089 - Dell Exclusive Store",
        notes: "Registered on support.dell.com. Service code: 5F2G1H.",
        reminders: [90, 30, 15, 7, 1],
        productPhoto: generateSvgProductPhoto("Dell Inspiron 15", "Electronics"),
        receiptPhoto: generateSvgReceipt("Dell Inspiron 15 Laptop", 85000, "2026-06-15", "INV-2089"),
        serviceHistory: [
            {
                date: "2026-06-18",
                cost: 0,
                center: "Dell Care Centre, Bangalore",
                desc: "Initial system configuration and authorized installation of additional 8GB RAM module."
            }
        ]
    };

    const mock2 = {
        name: "Logitech G102 Gaming Mouse",
        brand: "Logitech",
        category: "Accessories",
        price: 1999,
        purchaseDate: "2026-01-12",
        duration: 6,
        expiryDate: "2026-07-12",
        invoice: "INV-90215 - Amazon Cloudtail",
        notes: "Bought during New Year tech sale. Model number L-G102.",
        reminders: [30, 15, 7, 1],
        productPhoto: generateSvgProductPhoto("Logitech G102", "Accessories"),
        receiptPhoto: generateSvgReceipt("Logitech G102 Mouse", 1999, "2026-01-12", "INV-90215"),
        serviceHistory: []
    };

    await db.add(mock1);
    await db.add(mock2);
}

// Render dynamic forms categories dropdown
function renderCategoriesDropdown() {
    const select = document.getElementById('form-category');
    if (!select) return;
    select.innerHTML = '';
    const all = [...DEFAULT_CATEGORIES, ...AppState.customCategories];
    all.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        select.appendChild(opt);
    });
}

// Render Custom Category chips in Settings
function renderCategoriesChips() {
    const container = document.getElementById('categories-chips-container');
    if (!container) return;
    container.innerHTML = '';
    
    // Default categories are static
    DEFAULT_CATEGORIES.forEach(cat => {
        const chip = document.createElement('span');
        chip.className = 'cat-chip';
        chip.textContent = cat;
        container.appendChild(chip);
    });

    // Custom categories can be deleted
    AppState.customCategories.forEach((cat, index) => {
        const chip = document.createElement('span');
        chip.className = 'cat-chip';
        chip.innerHTML = `${cat} <button class="cat-chip-delete" data-index="${index}">&times;</button>`;
        container.appendChild(chip);
    });

    // Bind chip deletes
    container.querySelectorAll('.cat-chip-delete').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const index = e.currentTarget.getAttribute('data-index');
            AppState.customCategories.splice(index, 1);
            localStorage.setItem('receipt_brain_custom_categories', JSON.stringify(AppState.customCategories));
            renderCategoriesChips();
            renderCategoriesDropdown();
            await syncProductsFromDB();
            renderAllViews();
        });
    });
}

// 7. ROUTING AND NAVIGATION
function navigateTo(viewId) {
    // Hide active detail views when switching tabs
    document.querySelectorAll('.app-view').forEach(view => {
        view.classList.remove('active');
    });
    const target = document.getElementById(viewId);
    if (target) {
        target.classList.add('active');
    }
    AppState.activeView = viewId;

    // Update bottom tab highlights
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
        // Match settings to 'tab-settings'
        if (viewId === 'view-settings' && tab.id === 'tab-settings') tab.classList.add('active');
        if (viewId === 'view-dashboard' && tab.id === 'tab-dashboard') tab.classList.add('active');
        if (viewId === 'view-gallery' && tab.id === 'tab-gallery') tab.classList.add('active');
        if (viewId === 'view-calendar' && tab.id === 'tab-calendar') tab.classList.add('active');
        if (viewId === 'view-analytics' && tab.id === 'tab-analytics') tab.classList.add('active');
    });

    renderAllViews();
}

// Re-render UI screens based on database changes
function renderAllViews() {
    if (AppState.activeView === 'view-dashboard') renderDashboard();
    if (AppState.activeView === 'view-gallery') renderGallery();
    if (AppState.activeView === 'view-calendar') renderCalendar();
    if (AppState.activeView === 'view-analytics') renderAnalytics();
    if (AppState.activeView === 'view-settings') renderSettings();
    if (AppState.activeView === 'view-details' && AppState.activeProductId) renderDetails(AppState.activeProductId);
}

// 8. THEME MANAGEMENT
function setupTheme() {
    const toggle = document.getElementById('theme-toggle');
    const sunIcon = toggle.querySelector('.sun-icon');
    const moonIcon = toggle.querySelector('.moon-icon');
    
    // Check saved theme
    const savedTheme = localStorage.getItem('receipt_brain_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    if (savedTheme === 'dark') {
        sunIcon.classList.add('hidden');
        moonIcon.classList.remove('hidden');
    } else {
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
    }

    toggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const target = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', target);
        localStorage.setItem('receipt_brain_theme', target);
        
        if (target === 'dark') {
            sunIcon.classList.add('hidden');
            moonIcon.classList.remove('hidden');
        } else {
            sunIcon.classList.remove('hidden');
            moonIcon.classList.add('hidden');
        }
    });
}

// 9. EVENT BINDING LAYER
function bindEventListeners() {
    // Navigation Tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            const targetView = e.currentTarget.getAttribute('data-view');
            navigateTo(targetView);
        });
    });

    // Add Product Float
    document.getElementById('fab-add-product').addEventListener('click', () => {
        openAddProductModal();
    });

    // Search Bar handlers
    const searchInput = document.getElementById('global-search');
    const clearBtn = document.getElementById('clear-search');
    searchInput.addEventListener('input', (e) => {
        AppState.searchQuery = e.target.value.toLowerCase().trim();
        if (AppState.searchQuery) {
            clearBtn.classList.remove('hidden');
        } else {
            clearBtn.classList.add('hidden');
        }
        renderDashboard();
    });
    
    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        AppState.searchQuery = '';
        clearBtn.classList.add('hidden');
        renderDashboard();
    });

    // Photo input clicks
    document.getElementById('box-receipt').addEventListener('click', () => {
        document.getElementById('input-receipt').click();
    });
    document.getElementById('box-product').addEventListener('click', () => {
        document.getElementById('input-product').click();
    });

    // Base64 upload file inputs convertors
    document.getElementById('input-receipt').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            document.getElementById('file-name-receipt').textContent = file.name;
            const reader = new FileReader();
            reader.onload = (event) => {
                AppState.uploadedReceiptBase64 = event.target.result;
                triggerOcrSimulatedScanning(file.name);
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('input-product').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            document.getElementById('file-name-product').textContent = file.name;
            const reader = new FileReader();
            reader.onload = (event) => {
                AppState.uploadedProductPhotoBase64 = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    // Preset OCR selector clicks
    document.querySelectorAll('.demo-ocr-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const presetKey = e.currentTarget.getAttribute('data-preset');
            const data = OCR_PRESETS[presetKey];
            if (data) {
                applyOcrPresetToForm(data);
            }
        });
    });

    // Custom expiry calculation relative to duration and purchase date
    const purchaseInput = document.getElementById('form-purchase-date');
    const durationInput = document.getElementById('form-duration');
    const expiryInput = document.getElementById('form-expiry-date');

    const updateExpiryField = () => {
        if (purchaseInput.value && durationInput.value) {
            const calc = getWarrantyInfo(purchaseInput.value, durationInput.value);
            expiryInput.value = calc.expiryDateStr;
        }
    };
    purchaseInput.addEventListener('change', updateExpiryField);
    durationInput.addEventListener('input', updateExpiryField);

    // Cancel modal
    document.getElementById('btn-add-cancel').addEventListener('click', () => {
        closeAddProductModal();
    });
    document.getElementById('modal-add-close-btn').addEventListener('click', () => {
        closeAddProductModal();
    });

    // Form save submission
    document.getElementById('product-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveProductFromForm();
    });

    // Calendar navigations
    document.getElementById('prev-month-btn').addEventListener('click', () => {
        AppState.currentCalendarMonth.setMonth(AppState.currentCalendarMonth.getMonth() - 1);
        renderCalendar();
    });
    document.getElementById('next-month-btn').addEventListener('click', () => {
        AppState.currentCalendarMonth.setMonth(AppState.currentCalendarMonth.getMonth() + 1);
        renderCalendar();
    });

    // Settings category creations
    document.getElementById('btn-add-category').addEventListener('click', () => {
        const input = document.getElementById('new-category-input');
        const val = input.value.trim();
        if (val && !DEFAULT_CATEGORIES.includes(val) && !AppState.customCategories.includes(val)) {
            AppState.customCategories.push(val);
            localStorage.setItem('receipt_brain_custom_categories', JSON.stringify(AppState.customCategories));
            input.value = '';
            renderCategoriesChips();
            renderCategoriesDropdown();
        }
    });

    // Supabase Cloud Configuration Handlers
    document.getElementById('btn-save-supabase-config').addEventListener('click', () => {
        const url = document.getElementById('sup-config-url').value.trim();
        const key = document.getElementById('sup-config-key').value.trim();
        
        if (!url || !key) {
            alert("Please enter both the Supabase Project URL and Anon Public Key.");
            return;
        }
        
        localStorage.setItem('receipt_brain_supabase_url', url);
        localStorage.setItem('receipt_brain_supabase_key', key);
        
        const ok = initSupabase();
        if (ok) {
            setupSupabaseAuthListener();
            updateSupabaseUIState();
            alert("Supabase Cloud Sync connected successfully! You can now log in using Email or Google.");
        } else {
            alert("Failed to initialize Supabase client. Please double check your credentials.");
        }
    });

    document.getElementById('btn-clear-supabase-config').addEventListener('click', () => {
        if (confirm("Disconnect from Supabase? This will clear your credentials and set the app back to local-only offline mode.")) {
            localStorage.removeItem('receipt_brain_supabase_url');
            localStorage.removeItem('receipt_brain_supabase_key');
            
            supabaseClient = null;
            AppState.isCloudActive = false;
            AppState.user = null;
            
            updateSupabaseUIState();
            alert("Cloud credentials cleared. ReceiptBrain is back in Offline Local Mode.");
        }
    });

    // Real Authentication Action Bindings
    const emailForm = document.getElementById('supabase-email-login-form');
    if (emailForm) {
        emailForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!supabaseClient) return;
            
            const email = document.getElementById('supabase-email-input').value.trim();
            const btn = document.getElementById('btn-supabase-email-login');
            btn.disabled = true;
            btn.textContent = "Sending...";
            
            try {
                const { error } = await supabaseClient.auth.signInWithOtp({
                    email: email,
                    options: {
                        emailRedirectTo: window.location.origin + window.location.pathname
                    }
                });
                if (error) throw error;
                alert(`Magic Link sent to ${email}! Please check your inbox and click the link to log in.`);
            } catch (err) {
                alert(`Authentication error: ${err.message}`);
            } finally {
                btn.disabled = false;
                btn.textContent = "Login";
            }
        });
    }

    document.getElementById('btn-supabase-google-login').addEventListener('click', async () => {
        if (!supabaseClient) return;
        try {
            const { error } = await supabaseClient.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: window.location.origin + window.location.pathname
                }
            });
            if (error) throw error;
        } catch (err) {
            alert(`Google login error: ${err.message}`);
        }
    });

    document.getElementById('btn-supabase-logout').addEventListener('click', async () => {
        if (!supabaseClient) return;
        if (confirm("Are you sure you want to sign out? Your locally cached files will be cleared from this device for security reasons.")) {
            try {
                await supabaseClient.auth.signOut();
                
                // Clear IndexedDB for security on signout
                for (const p of AppState.products) {
                    await db.delete(p.id);
                }
                AppState.user = null;
                
                await syncProductsFromDB();
                updateSupabaseUIState();
                renderAllViews();
                alert("You have signed out and your local vault cache has been cleared.");
            } catch (err) {
                console.error("Signout error:", err);
            }
        }
    });

    // Initialize UI layout based on current credentials state on start
    updateSupabaseUIState();

    // Email Reminders Settings Bindings
    document.getElementById('btn-save-email-config').addEventListener('click', () => {
        const recipient = document.getElementById('email-recipient-input').value.trim();
        const key = document.getElementById('email-web3forms-key').value.trim();
        
        if (!recipient || !key) {
            alert("Please enter both the notification recipient email and your Web3Forms Access Key.");
            return;
        }
        
        localStorage.setItem('receipt_brain_email_recipient', recipient);
        localStorage.setItem('receipt_brain_email_key', key);
        
        updateEmailUIState();
        alert("Real email alerts configured successfully! You can now send real notifications to your inbox.");
    });

    document.getElementById('btn-clear-email-config').addEventListener('click', () => {
        if (confirm("Disable email notifications? This will clear your Web3Forms API key.")) {
            localStorage.removeItem('receipt_brain_email_recipient');
            localStorage.removeItem('receipt_brain_email_key');
            
            updateEmailUIState();
            alert("Email reminders disabled. Reverted to local mock dispatches.");
        }
    });

    // Test Email Dispatch from Product Details Page
    document.getElementById('btn-send-test-email').addEventListener('click', async (e) => {
        e.stopPropagation();
        const prod = AppState.products.find(p => p.id === AppState.activeProductId);
        if (!prod) return;
        
        const calc = getWarrantyInfo(prod.purchaseDate, prod.duration);
        const btn = document.getElementById('btn-send-test-email');
        
        btn.disabled = true;
        btn.textContent = "✉️ Sending...";
        
        await dispatchEmailReminder(prod, calc.daysRemaining, prod.expiryDate);
        
        btn.disabled = false;
        btn.textContent = "✉️ Test Email Alert";
    });

    // Initialize Email UI state on startup
    updateEmailUIState();

    // Details page back button
    document.getElementById('details-back-btn').addEventListener('click', () => {
        navigateTo('view-dashboard');
    });

    // Edit Product Click
    document.getElementById('btn-edit-product').addEventListener('click', () => {
        openEditProductModal(AppState.activeProductId);
    });

    // Delete Product Click
    document.getElementById('btn-delete-product').addEventListener('click', async () => {
        if (confirm("Are you sure you want to permanently delete this product and warranty record? This action cannot be undone.")) {
            const deleteId = AppState.activeProductId;
            
            await db.delete(deleteId);
            
            if (supabaseClient && AppState.user) {
                const { error } = await supabaseClient.from('products').delete().eq('id', deleteId);
                if (error) console.error("Supabase cloud delete error:", error);
            }

            AppState.activeProductId = null;
            await syncProductsFromDB();
            navigateTo('view-dashboard');
        }
    });

    // View full receipt image zoom modal
    const viewReceiptBtn = document.getElementById('btn-view-receipt-full');
    const thumbBox = document.getElementById('receipt-thumbnail-container');
    const imageCloseBtn = document.getElementById('btn-image-close');
    const imgModal = document.getElementById('modal-image-previewer');

    const triggerImageZoom = () => {
        const prod = AppState.products.find(p => p.id === AppState.activeProductId);
        if (prod) {
            document.getElementById('image-preview-title').textContent = `${prod.name} - Proof of Purchase`;
            const target = document.getElementById('image-zoom-target');
            target.src = prod.receiptPhoto || generateSvgReceipt(prod.name, prod.price, prod.purchaseDate, prod.invoice);
            imgModal.classList.remove('hidden');
        }
    };
    viewReceiptBtn.addEventListener('click', triggerImageZoom);
    thumbBox.addEventListener('click', triggerImageZoom);
    imageCloseBtn.addEventListener('click', () => {
        imgModal.classList.add('hidden');
    });

    // Full product photo view
    document.getElementById('btn-full-photo').addEventListener('click', () => {
        const prod = AppState.products.find(p => p.id === AppState.activeProductId);
        if (prod) {
            document.getElementById('image-preview-title').textContent = `${prod.name} - High-Res Product Photo`;
            const target = document.getElementById('image-zoom-target');
            target.src = prod.productPhoto || generateSvgProductPhoto(prod.name, prod.category);
            imgModal.classList.remove('hidden');
        }
    });

    // Share mock buttons
    const triggerMockShare = () => {
        alert("ReceiptBrain Vault Link shared! Receipt details and OCR metadata package copied to clipboard.");
    };
    document.getElementById('btn-share-product').addEventListener('click', triggerMockShare);
    document.getElementById('btn-image-share-mock').addEventListener('click', triggerMockShare);
    document.getElementById('btn-image-download-mock').addEventListener('click', () => {
        alert("File download initiated! Original PNG backup format downloaded local.");
    });

    // Service History Add modal triggers
    document.getElementById('btn-add-service-modal-trigger').addEventListener('click', () => {
        openServiceModal();
    });
    document.getElementById('modal-service-close-btn').addEventListener('click', () => {
        closeServiceModal();
    });
    document.getElementById('btn-service-cancel').addEventListener('click', () => {
        closeServiceModal();
    });

    document.getElementById('box-service-attachment').addEventListener('click', () => {
        document.getElementById('input-service-attachment').click();
    });

    document.getElementById('input-service-attachment').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                AppState.uploadedServiceAttachmentBase64 = event.target.result;
                document.getElementById('box-service-attachment').innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" class="text-success"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg><span>Attachment uploaded</span>`;
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('service-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveServiceRecord();
    });

    // Backup import / export buttons
    document.getElementById('btn-export-data').addEventListener('click', () => {
        exportBackupData();
    });
    document.getElementById('btn-import-trigger').addEventListener('click', () => {
        document.getElementById('import-data-file').click();
    });
    document.getElementById('import-data-file').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            importBackupData(file);
        }
    });

    document.getElementById('btn-clear-database').addEventListener('click', async () => {
        if (confirm("Are you sure you want to permanently wipe all products, receipts, and service logs from this browser? This action cannot be undone.")) {
            for (const p of AppState.products) {
                await db.delete(p.id);
            }
            await syncProductsFromDB();
            navigateTo('view-dashboard');
            alert("Database cleared successfully. Your vault is now completely empty.");
        }
    });

    // Push notification banner tap opens product detail page
    document.getElementById('notification-banner').addEventListener('click', (e) => {
        if (e.target.id === 'notification-close-btn') return;
        
        // Find expiring product (Logitech G102 in mock)
        const logi = AppState.products.find(p => p.name.includes("Logitech"));
        if (logi) {
            AppState.activeProductId = logi.id;
            navigateTo('view-details');
            document.getElementById('notification-banner').classList.add('hidden');
        }
    });

    document.getElementById('notification-close-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById('notification-banner').classList.add('hidden');
    });
}

// 10. MOCK SCANNER ANIMATION ENGINE
function triggerOcrSimulatedScanning(filename) {
    const overlay = document.getElementById('ocr-loading-overlay');
    overlay.classList.remove('hidden');
    
    // Simulate parsing the name to autofill preset content
    let preset = OCR_PRESETS.dell; // default fallback
    const lowerFn = filename.toLowerCase();
    if (lowerFn.includes('airpod') || lowerFn.includes('headphone') || lowerFn.includes('apple')) {
        preset = OCR_PRESETS.airpods;
    } else if (lowerFn.includes('chair') || lowerFn.includes('office') || lowerFn.includes('furniture')) {
        preset = OCR_PRESETS.chair;
    }
    
    setTimeout(() => {
        applyOcrPresetToForm(preset);
        overlay.classList.add('hidden');
    }, 2200);
}

function applyOcrPresetToForm(preset) {
    document.getElementById('form-name').value = preset.name;
    document.getElementById('form-brand').value = preset.brand;
    document.getElementById('form-category').value = preset.category;
    document.getElementById('form-price').value = preset.price;
    document.getElementById('form-duration').value = preset.duration;
    document.getElementById('form-invoice').value = preset.invoice;
    document.getElementById('form-notes').value = preset.notes;
    
    // Set custom purchase date relative to now or standard date
    document.getElementById('form-purchase-date').value = preset.purchaseDate;
    
    // Expiry calculation
    const calc = getWarrantyInfo(preset.purchaseDate, preset.duration);
    document.getElementById('form-expiry-date').value = calc.expiryDateStr;
    
    // Custom checkable reminders
    document.getElementById('chk-reminder-90').checked = preset.reminders.includes(90);
    document.getElementById('chk-reminder-30').checked = preset.reminders.includes(30);
    document.getElementById('chk-reminder-15').checked = preset.reminders.includes(15);
    document.getElementById('chk-reminder-7').checked = preset.reminders.includes(7);
    document.getElementById('chk-reminder-1').checked = preset.reminders.includes(1);
    
    // Generate base64 placeholder files automatically if nothing uploaded
    if (!AppState.uploadedProductPhotoBase64) {
        AppState.uploadedProductPhotoBase64 = generateSvgProductPhoto(preset.name, preset.category);
    }
    if (!AppState.uploadedReceiptBase64) {
        AppState.uploadedReceiptBase64 = generateSvgReceipt(preset.name, preset.price, preset.purchaseDate, preset.invoice);
    }
}

// 11. FORM DIALOG CONTROLLERS
function openAddProductModal() {
    document.getElementById('modal-title').textContent = "Add New Product";
    document.getElementById('product-form').reset();
    document.getElementById('form-product-id').value = '';
    document.getElementById('file-name-receipt').textContent = 'No file selected';
    document.getElementById('file-name-product').textContent = 'No file selected';
    
    AppState.uploadedReceiptBase64 = null;
    AppState.uploadedProductPhotoBase64 = null;
    
    // Default form date is TODAY
    document.getElementById('form-purchase-date').value = TODAY.toISOString().split('T')[0];
    
    document.getElementById('modal-add-product').classList.remove('hidden');
}

function openEditProductModal(id) {
    const prod = AppState.products.find(p => p.id === parseId(id));
    if (!prod) return;

    document.getElementById('modal-title').textContent = "Edit Product Record";
    document.getElementById('form-product-id').value = prod.id;
    document.getElementById('form-name').value = prod.name;
    document.getElementById('form-brand').value = prod.brand;
    document.getElementById('form-category').value = prod.category;
    document.getElementById('form-purchase-date').value = prod.purchaseDate;
    document.getElementById('form-price').value = prod.price;
    document.getElementById('form-duration').value = prod.duration;
    document.getElementById('form-expiry-date').value = prod.expiryDate;
    document.getElementById('form-invoice').value = prod.invoice || '';
    document.getElementById('form-notes').value = prod.notes || '';
    
    // Reminders check settings
    const rems = prod.reminders || [30, 15, 7, 1];
    document.getElementById('chk-reminder-90').checked = rems.includes(90);
    document.getElementById('chk-reminder-30').checked = rems.includes(30);
    document.getElementById('chk-reminder-15').checked = rems.includes(15);
    document.getElementById('chk-reminder-7').checked = rems.includes(7);
    document.getElementById('chk-reminder-1').checked = rems.includes(1);
    
    // Retain old images
    AppState.uploadedReceiptBase64 = prod.receiptPhoto;
    AppState.uploadedProductPhotoBase64 = prod.productPhoto;
    
    document.getElementById('file-name-receipt').textContent = prod.receiptPhoto ? 'Existing Receipt' : 'No file selected';
    document.getElementById('file-name-product').textContent = prod.productPhoto ? 'Existing Photo' : 'No file selected';
    
    document.getElementById('modal-add-product').classList.remove('hidden');
}

function closeAddProductModal() {
    document.getElementById('modal-add-product').classList.add('hidden');
}

async function saveProductFromForm() {
    const id = document.getElementById('form-product-id').value;
    const name = document.getElementById('form-name').value;
    const brand = document.getElementById('form-brand').value;
    const category = document.getElementById('form-category').value;
    const purchaseDate = document.getElementById('form-purchase-date').value;
    const price = Number(document.getElementById('form-price').value);
    const duration = Number(document.getElementById('form-duration').value);
    const expiryDate = document.getElementById('form-expiry-date').value;
    const invoice = document.getElementById('form-invoice').value;
    const notes = document.getElementById('form-notes').value;

    // Build active reminders list
    const reminders = [];
    if (document.getElementById('chk-reminder-90').checked) reminders.push(90);
    if (document.getElementById('chk-reminder-30').checked) reminders.push(30);
    if (document.getElementById('chk-reminder-15').checked) reminders.push(15);
    if (document.getElementById('chk-reminder-7').checked) reminders.push(7);
    if (document.getElementById('chk-reminder-1').checked) reminders.push(1);

    // Auto-generate placeholder graphic arrays if still empty
    const productPhoto = AppState.uploadedProductPhotoBase64 || generateSvgProductPhoto(name, category);
    const receiptPhoto = AppState.uploadedReceiptBase64 || generateSvgReceipt(name, price, purchaseDate, invoice);

    const productPayload = {
        name,
        brand,
        category,
        purchaseDate,
        price,
        duration,
        expiryDate,
        invoice,
        notes,
        reminders,
        productPhoto,
        receiptPhoto
    };

    if (id) {
        // Edit mode
        const parsedIdVal = parseId(id);
        const existing = AppState.products.find(p => p.id === parsedIdVal);
        productPayload.id = parsedIdVal;
        productPayload.serviceHistory = existing ? existing.serviceHistory : [];
        
        await db.update(productPayload);
        
        if (supabaseClient && AppState.user) {
            productPayload.user_id = AppState.user.id;
            const { error } = await supabaseClient.from('products').upsert(productPayload);
            if (error) console.error("Supabase cloud update error:", error);
        }
    } else {
        // Create mode
        productPayload.serviceHistory = [];
        
        if (supabaseClient && AppState.user) {
            productPayload.user_id = AppState.user.id;
            // Insert to cloud first, which returns the newly created row with a UUID
            const { data, error } = await supabaseClient.from('products').insert(productPayload).select().single();
            if (error) {
                console.error("Supabase cloud insert error, falling back to local:", error);
                await db.add(productPayload);
            } else if (data) {
                // Save the exact cloud row (with UUID) into local IndexedDB
                await db.update(data);
            }
        } else {
            // Local offline mode
            await db.add(productPayload);
        }
    }

    await syncProductsFromDB();
    closeAddProductModal();
    navigateTo('view-dashboard');
}

// 12. SERVICE DIALOG CONTROLLERS
function openServiceModal() {
    document.getElementById('service-form').reset();
    document.getElementById('service-product-id').value = AppState.activeProductId;
    document.getElementById('service-date').value = TODAY.toISOString().split('T')[0];
    document.getElementById('box-service-attachment').innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg><span>Add job attachment</span>`;
    AppState.uploadedServiceAttachmentBase64 = null;
    document.getElementById('modal-add-service').classList.remove('hidden');
}

function closeServiceModal() {
    document.getElementById('modal-add-service').classList.add('hidden');
}

async function saveServiceRecord() {
    const prodId = parseId(document.getElementById('service-product-id').value);
    const date = document.getElementById('service-date').value;
    const cost = Number(document.getElementById('service-cost').value || 0);
    const center = document.getElementById('service-center').value;
    const desc = document.getElementById('service-desc').value;
    
    const record = {
        date,
        cost,
        center,
        desc,
        attachment: AppState.uploadedServiceAttachmentBase64
    };

    const prod = AppState.products.find(p => p.id === prodId);
    if (prod) {
        if (!prod.serviceHistory) prod.serviceHistory = [];
        prod.serviceHistory.push(record);
        await db.update(prod);
        
        if (supabaseClient && AppState.user) {
            prod.user_id = AppState.user.id;
            const { error } = await supabaseClient.from('products').upsert(prod);
            if (error) console.error("Supabase service update error:", error);
        }

        await syncProductsFromDB();
        renderDetails(prodId);
    }
    
    closeServiceModal();
}

// 13. RENDER CONTROLLER: DASHBOARD
function renderDashboard() {
    const listContainer = document.getElementById('products-list');
    const emptyState = document.getElementById('dashboard-empty-state');
    
    if (!listContainer) return;
    listContainer.innerHTML = '';

    // Filter products on Global Search
    const query = AppState.searchQuery;
    const filtered = AppState.products.filter(p => {
        if (!query) return true;
        return p.name.toLowerCase().includes(query) ||
               p.brand.toLowerCase().includes(query) ||
               p.category.toLowerCase().includes(query) ||
               (p.invoice && p.invoice.toLowerCase().includes(query));
    });

    // Update Stats Card dynamic elements
    let totalVal = 0;
    let activeCnt = 0;
    let expiringCnt = 0;
    let expiredCnt = 0;

    AppState.products.forEach(p => {
        const info = getWarrantyInfo(p.purchaseDate, p.duration);
        if (info.status === 'Active') {
            activeCnt++;
            totalVal += p.price;
        } else if (info.status === 'Expiring Soon') {
            expiringCnt++;
            totalVal += p.price;
        } else {
            expiredCnt++;
        }
    });

    document.getElementById('stat-total-value').textContent = `₹${totalVal.toLocaleString('en-IN')}`;
    document.getElementById('stat-active').textContent = activeCnt;
    document.getElementById('stat-expiring').textContent = expiringCnt;
    document.getElementById('stat-expired').textContent = expiredCnt;
    
    document.getElementById('dashboard-product-count').textContent = `${AppState.products.length} Products`;

    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
        listContainer.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        listContainer.classList.remove('hidden');

        filtered.forEach(p => {
            const info = getWarrantyInfo(p.purchaseDate, p.duration);
            const card = document.createElement('div');
            card.className = 'product-card';
            card.setAttribute('data-id', p.id);
            
            let statusBadgeClass = 'badge-active';
            let statusBadgeText = 'Active';
            let daysClass = 'status-active';
            let remainingText = `${info.daysRemaining} Days`;

            if (info.status === 'Expiring Soon') {
                statusBadgeClass = 'badge-expiring';
                statusBadgeText = 'Soon';
                daysClass = 'status-expiring';
            } else if (info.status === 'Expired') {
                statusBadgeClass = 'badge-expired';
                statusBadgeText = 'Expired';
                daysClass = 'status-expired';
                remainingText = 'Expired';
            }

            card.innerHTML = `
                <img class="product-card-thumb" src="${p.productPhoto || generateSvgProductPhoto(p.name, p.category)}" alt="Thumb">
                <div class="product-card-info">
                    <div class="product-card-header">
                        <div>
                            <h4 class="product-card-title">${p.name}</h4>
                            <span class="product-card-brand">${p.brand || p.category}</span>
                        </div>
                        <span class="product-card-badge ${statusBadgeClass}">${statusBadgeText}</span>
                    </div>
                    <div class="product-card-meta">
                        <div class="product-card-expiry">
                            <span class="expiry-lbl">WARRANTY REMAINING</span>
                            <span class="expiry-days-text ${daysClass}">${remainingText}</span>
                        </div>
                        <div class="product-card-expiry text-right" style="text-align: right;">
                            <span class="expiry-lbl">PURCHASED</span>
                            <span style="font-weight: 600;">${p.purchaseDate}</span>
                        </div>
                    </div>
                </div>
            `;

            card.addEventListener('click', () => {
                AppState.activeProductId = p.id;
                navigateTo('view-details');
            });

            listContainer.appendChild(card);
        });
    }

    renderVaultHealthScore();
}

// Gamified completeness checklists (Feature 12)
function renderVaultHealthScore() {
    const list = document.getElementById('vault-health-checklist');
    const badge = document.getElementById('vault-score-badge');
    const bar = document.getElementById('vault-score-bar');
    const section = document.getElementById('vault-health-section');

    if (!list) return;
    list.innerHTML = '';

    if (AppState.products.length === 0) {
        section.style.display = 'block';
        badge.textContent = '100%';
        bar.style.width = '100%';
        list.innerHTML = `<div class="checklist-item fixed"><span class="checklist-icon">🎉</span> Vault is clean! Add your first item to build completeness.</div>`;
        return;
    }

    let totalWeight = 0;
    let earnedWeight = 0;
    const requirements = [];

    AppState.products.forEach(p => {
        // Product Photo = 40%, Receipt Photo = 30%, Warranty duration = 30%
        totalWeight += 100;
        
        let pPhotoOk = p.productPhoto && !p.productPhoto.startsWith('data:image/svg+xml');
        let pReceiptOk = p.receiptPhoto && !p.receiptPhoto.startsWith('data:image/svg+xml');
        let pWarrantyOk = p.duration > 0;

        if (pPhotoOk) earnedWeight += 40;
        else requirements.push({ id: p.id, type: 'photo', text: `Missing real product photo for ${p.name}` });

        if (pReceiptOk) earnedWeight += 30;
        else requirements.push({ id: p.id, type: 'receipt', text: `Missing paper receipt photo for ${p.name}` });

        if (pWarrantyOk) earnedWeight += 30;
        else requirements.push({ id: p.id, type: 'warranty', text: `No warranty info linked for ${p.name}` });
    });

    const score = Math.round((earnedWeight / totalWeight) * 100);
    badge.textContent = `${score}%`;
    bar.style.width = `${score}%`;

    if (requirements.length === 0) {
        list.innerHTML = `<div class="checklist-item"><span class="checklist-icon">💯</span> Perfect vault completeness score! Keep it up.</div>`;
    } else {
        // Display top 3 tasks to fix
        requirements.slice(0, 3).forEach(req => {
            const div = document.createElement('div');
            div.className = 'checklist-item';
            div.style.cursor = 'pointer';
            div.innerHTML = `<span class="checklist-icon">⚠️</span> <span>${req.text}</span>`;
            
            div.addEventListener('click', () => {
                openEditProductModal(req.id);
            });
            list.appendChild(div);
        });
    }
}

// 14. RENDER CONTROLLER: GALLERY GRID
function renderGallery() {
    const grid = document.getElementById('gallery-grid');
    const empty = document.getElementById('gallery-empty-state');
    if (!grid) return;
    grid.innerHTML = '';

    if (AppState.products.length === 0) {
        empty.classList.remove('hidden');
        grid.classList.add('hidden');
    } else {
        empty.classList.add('hidden');
        grid.classList.remove('hidden');

        AppState.products.forEach(p => {
            const info = getWarrantyInfo(p.purchaseDate, p.duration);
            const card = document.createElement('div');
            card.className = 'gallery-card';
            
            let statusClass = 'badge-active';
            if (info.status === 'Expiring Soon') statusClass = 'badge-expiring';
            else if (info.status === 'Expired') statusClass = 'badge-expired';

            card.innerHTML = `
                <div class="gallery-img-container">
                    <img class="gallery-img" src="${p.productPhoto || generateSvgProductPhoto(p.name, p.category)}" alt="${p.name}">
                    <span class="gallery-overlay-badge product-card-badge ${statusClass}">${info.status === 'Active' ? 'Active' : info.status === 'Expiring Soon' ? 'Soon' : 'Expired'}</span>
                </div>
                <div class="gallery-info">
                    <div class="gallery-name">${p.name}</div>
                    <div class="gallery-sub">${p.brand || p.category} • ${info.daysRemaining > 0 ? info.daysRemaining + 'd remaining' : 'Expired'}</div>
                </div>
            `;

            card.addEventListener('click', () => {
                AppState.activeProductId = p.id;
                navigateTo('view-details');
            });
            grid.appendChild(card);
        });
    }
}

// 15. RENDER CONTROLLER: CALENDAR
function renderCalendar() {
    const grid = document.getElementById('calendar-days-grid');
    const monthLabel = document.getElementById('calendar-month-year');
    if (!grid) return;
    grid.innerHTML = '';

    const currentYear = AppState.currentCalendarMonth.getFullYear();
    const currentMonth = AppState.currentCalendarMonth.getMonth();
    
    // Set text label
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    monthLabel.textContent = `${months[currentMonth]} ${currentYear}`;

    // Get calendar grids parameters
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    // Fill blank initial spaces
    for (let i = 0; i < firstDay; i++) {
        const space = document.createElement('div');
        space.className = 'calendar-day empty';
        grid.appendChild(space);
    }

    // Render active monthly calendar blocks
    for (let day = 1; day <= daysInMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day';
        dayDiv.textContent = day;

        const currentIterDate = new Date(currentYear, currentMonth, day);
        const iterDateStr = currentIterDate.toISOString().split('T')[0];

        // Is today?
        const isTodayCell = currentIterDate.toDateString() === TODAY.toDateString();
        if (isTodayCell) dayDiv.classList.add('today');

        // Is selected?
        const isSelectedCell = currentIterDate.toDateString() === AppState.selectedCalendarDate.toDateString();
        if (isSelectedCell) dayDiv.classList.add('selected');

        // Calculate and render indicator dots
        const dotsContainer = document.createElement('div');
        dotsContainer.className = 'calendar-dots';

        const daysEvents = getEventsForDate(currentIterDate);
        if (daysEvents.expiry.length > 0) {
            const dot = document.createElement('span');
            dot.className = 'cal-dot expiry';
            dotsContainer.appendChild(dot);
        }
        if (daysEvents.purchase.length > 0) {
            const dot = document.createElement('span');
            dot.className = 'cal-dot purchase';
            dotsContainer.appendChild(dot);
        }
        if (daysEvents.service.length > 0) {
            const dot = document.createElement('span');
            dot.className = 'cal-dot service';
            dotsContainer.appendChild(dot);
        }
        
        dayDiv.appendChild(dotsContainer);

        // Click handler updates date picker
        dayDiv.addEventListener('click', () => {
            AppState.selectedCalendarDate = new Date(currentIterDate);
            renderCalendar();
            renderSelectedDayEvents(currentIterDate);
        });

        grid.appendChild(dayDiv);
    }

    // Update selected date listing titles on startup
    renderSelectedDayEvents(AppState.selectedCalendarDate);
}

// Scan database lists and collect matches for a given calendar date
function getEventsForDate(date) {
    const exp = [];
    const pur = [];
    const ser = [];
    const dateStr = date.toISOString().split('T')[0];

    AppState.products.forEach(p => {
        // Expiry Date matches exact day
        if (p.expiryDate === dateStr) {
            exp.push(p);
        }
        
        // Purchase Anniversary matches month & day
        const pDate = new Date(p.purchaseDate);
        if (pDate.getMonth() === date.getMonth() && pDate.getDate() === date.getDate()) {
            pur.push(p);
        }

        // Service logs matching date
        if (p.serviceHistory) {
            p.serviceHistory.forEach(s => {
                if (s.date === dateStr) {
                    ser.push({ product: p, details: s });
                }
            });
        }
    });

    return { expiry: exp, purchase: pur, service: ser };
}

function renderSelectedDayEvents(date) {
    const label = document.getElementById('selected-date-title');
    const container = document.getElementById('calendar-events-list');
    if (!container) return;
    container.innerHTML = '';

    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    label.textContent = `Events on ${date.toLocaleDateString('en-US', options)}`;

    const events = getEventsForDate(date);
    const totalCount = events.expiry.length + events.purchase.length + events.service.length;

    if (totalCount === 0) {
        container.innerHTML = `<div class="text-muted" style="font-size:12px; padding: 10px 0;">No expirations or service log records scheduled on this day.</div>`;
        return;
    }

    // Expirations
    events.expiry.forEach(p => {
        const item = document.createElement('div');
        item.className = 'event-item';
        item.style.borderColor = 'var(--color-expired)';
        item.innerHTML = `
            <div class="event-item-info">
                <span class="event-title">${p.name} Warranty Expiry</span>
                <span class="event-subtitle">${p.brand || p.category} • Completed ${p.duration}m duration</span>
            </div>
            <span class="event-tag expiry-tag">Expired</span>
        `;
        item.addEventListener('click', () => { AppState.activeProductId = p.id; navigateTo('view-details'); });
        container.appendChild(item);
    });

    // Purchase anniversaries
    events.purchase.forEach(p => {
        const item = document.createElement('div');
        item.className = 'event-item';
        item.style.borderColor = 'var(--color-active)';
        
        // Calculate years since purchase
        const pYear = new Date(p.purchaseDate).getFullYear();
        const diff = date.getFullYear() - pYear;

        item.innerHTML = `
            <div class="event-item-info">
                <span class="event-title">${p.name} purchase Anniversary</span>
                <span class="event-subtitle">Purchased in ${pYear} (${diff} year${diff !== 1 ? 's' : ''} ago)</span>
            </div>
            <span class="event-tag purchase-tag">Purchased</span>
        `;
        item.addEventListener('click', () => { AppState.activeProductId = p.id; navigateTo('view-details'); });
        container.appendChild(item);
    });

    // Repairs
    events.service.forEach(ev => {
        const item = document.createElement('div');
        item.className = 'event-item';
        item.style.borderColor = '#3b82f6';
        item.innerHTML = `
            <div class="event-item-info">
                <span class="event-title">Service: ${ev.details.desc}</span>
                <span class="event-subtitle">${ev.product.name} • Cost: ₹${ev.details.cost}</span>
            </div>
            <span class="event-tag service-tag">Service</span>
        `;
        item.addEventListener('click', () => { AppState.activeProductId = ev.product.id; navigateTo('view-details'); });
        container.appendChild(item);
    });
}

// 16. RENDER CONTROLLER: ANALYTICS
function renderAnalytics() {
    let totalValue = 0;
    let activeCount = 0;
    let categoriesTotals = {};
    let totalAgeDays = 0;
    let countWithAges = 0;
    let withReminders = 0;

    AppState.products.forEach(p => {
        const info = getWarrantyInfo(p.purchaseDate, p.duration);
        
        // Financial Protected Values (Only actively covered items)
        if (info.status !== 'Expired') {
            totalValue += p.price;
            activeCount++;
        }

        // Categories aggregation
        if (!categoriesTotals[p.category]) categoriesTotals[p.category] = 0;
        categoriesTotals[p.category] += p.price;

        // Age math
        const purDate = new Date(p.purchaseDate);
        const ageTime = TODAY.getTime() - purDate.getTime();
        const ageDays = Math.ceil(ageTime / (1000 * 3600 * 24));
        totalAgeDays += ageDays;
        countWithAges++;

        // Reminder settings schedules
        if (p.reminders && p.reminders.length > 0) {
            withReminders++;
        }
    });

    document.getElementById('analytics-total-value').textContent = `₹${totalValue.toLocaleString('en-IN')}`;
    document.getElementById('analytics-active-count').textContent = `${activeCount} Active Warranties`;

    // Average Product Age
    const avgAgeEl = document.getElementById('analytics-avg-age');
    if (countWithAges > 0) {
        const avgMonths = Math.round((totalAgeDays / countWithAges) / 30.4);
        avgAgeEl.textContent = `${avgMonths} month${avgMonths !== 1 ? 's' : ''}`;
    } else {
        avgAgeEl.textContent = `0 months`;
    }

    // Reminders Coverage Score
    const reminderScoreEl = document.getElementById('analytics-alert-coverage');
    if (AppState.products.length > 0) {
        const score = Math.round((withReminders / AppState.products.length) * 100);
        reminderScoreEl.textContent = `${score}%`;
    } else {
        reminderScoreEl.textContent = `0%`;
    }

    // Render category visual layout bars
    const barContainer = document.getElementById('analytics-category-bars');
    if (!barContainer) return;
    barContainer.innerHTML = '';

    // Find max value for scaling widths
    const maxVal = Math.max(...Object.values(categoriesTotals), 1);

    Object.keys(categoriesTotals).forEach(cat => {
        const sum = categoriesTotals[cat];
        const percent = Math.round((sum / maxVal) * 100);
        
        const row = document.createElement('div');
        row.className = 'cat-bar-item';
        row.innerHTML = `
            <div class="cat-bar-header">
                <span class="cat-bar-name">${cat}</span>
                <span class="cat-bar-val">₹${sum.toLocaleString('en-IN')}</span>
            </div>
            <div class="cat-bar-track">
                <div class="cat-bar-fill" style="width: ${percent}%;"></div>
            </div>
        `;
        barContainer.appendChild(row);
    });

    if (Object.keys(categoriesTotals).length === 0) {
        barContainer.innerHTML = `<p class="text-muted text-center" style="font-size:12px; padding: 20px 0;">No active product categories cataloged yet.</p>`;
    }
}

// 17. RENDER CONTROLLER: SETTINGS
function renderSettings() {
    renderCategoriesChips();
}

// 18. RENDER CONTROLLER: PRODUCT DETAILS
function renderDetails(productId) {
    const loading = document.getElementById('details-loading');
    const content = document.getElementById('details-content');
    if (!content) return;

    loading.classList.remove('hidden');
    content.classList.add('hidden');

    const p = AppState.products.find(item => item.id === parseId(productId));
    if (!p) {
        navigateTo('view-dashboard');
        return;
    }

    const calc = getWarrantyInfo(p.purchaseDate, p.duration);

    // Apply values to details page
    document.getElementById('detail-product-photo').src = p.productPhoto || generateSvgProductPhoto(p.name, p.category);
    document.getElementById('detail-receipt-photo').src = p.receiptPhoto || generateSvgReceipt(p.name, p.price, p.purchaseDate, p.invoice);
    document.getElementById('detail-brand').textContent = p.brand || p.category.toUpperCase();
    document.getElementById('detail-name').textContent = p.name;
    document.getElementById('detail-category-badge').textContent = p.category;
    document.getElementById('detail-purchase-date').textContent = p.purchaseDate;
    document.getElementById('detail-price').textContent = `₹${p.price.toLocaleString('en-IN')}`;
    document.getElementById('detail-duration').textContent = `${p.duration} Months`;
    document.getElementById('detail-expiry-date').textContent = p.expiryDate;
    
    // Reminders string listing
    const rems = p.reminders || [];
    document.getElementById('detail-reminders-list').textContent = rems.length > 0 ? 
        `${rems.join(', ')} Days Expiry Alerts` : 
        'No active reminders enabled';
    
    document.getElementById('detail-notes').textContent = p.notes || "No detailed notes entered for this product.";

    // Render Countdown bar styles
    const bar = document.getElementById('detail-timeline-bar');
    const daysLabel = document.getElementById('detail-days-remaining');
    const statusBadge = document.getElementById('detail-status-badge');

    // Calculate percentage bar remaining
    const totalWarrDays = p.duration * 30.4;
    const progressPercent = Math.max(0, Math.min(100, Math.round((calc.daysRemaining / totalWarrDays) * 100)));

    bar.style.width = `${progressPercent}%`;
    bar.className = 'warranty-progress-bar'; // reset class
    
    if (calc.status === 'Active') {
        bar.classList.add('active');
        daysLabel.textContent = `${calc.daysRemaining} Days Remaining`;
        daysLabel.style.color = 'var(--color-active)';
        statusBadge.textContent = 'Active';
        statusBadge.style.color = 'var(--color-active)';
    } else if (calc.status === 'Expiring Soon') {
        bar.classList.add('expiring');
        daysLabel.textContent = `${calc.daysRemaining} Days (Expiring Soon)`;
        daysLabel.style.color = 'var(--color-expiring)';
        statusBadge.textContent = 'Expiring Soon';
        statusBadge.style.color = 'var(--color-expiring)';
    } else {
        bar.classList.add('expired');
        daysLabel.textContent = `Expired`;
        daysLabel.style.color = 'var(--color-expired)';
        statusBadge.textContent = 'Expired';
        statusBadge.style.color = 'var(--color-expired)';
    }

    // Render Service Timelines
    const timeline = document.getElementById('detail-service-timeline');
    timeline.innerHTML = '';
    const logs = p.serviceHistory || [];

    if (logs.length === 0) {
        timeline.innerHTML = `<p class="text-muted" style="font-size:11px; padding: 5px 0;">No repair details or service center records logged.</p>`;
    } else {
        // Sort service history by date descending
        const sortedLogs = [...logs].sort((a, b) => new Date(b.date) - new Date(a.date));
        
        sortedLogs.forEach(s => {
            const node = document.createElement('div');
            node.className = 'service-node';
            node.innerHTML = `
                <div class="service-node-header">
                    <span>${s.date}</span>
                    <span class="service-node-cost">₹${s.cost.toLocaleString('en-IN')}</span>
                </div>
                <div class="service-node-body">${s.desc}</div>
                <div class="service-node-center">${s.center || 'Authorized Centre'}</div>
                ${s.attachment ? `<div class="service-attachment-tag" data-src="${s.attachment}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg> View Attachment</div>` : ''}
            `;
            
            // View attachment click
            if (s.attachment) {
                node.querySelector('.service-attachment-tag').addEventListener('click', (e) => {
                    e.stopPropagation();
                    const src = e.currentTarget.getAttribute('data-src');
                    const imgModal = document.getElementById('modal-image-previewer');
                    document.getElementById('image-preview-title').textContent = `${p.name} - Service Job Sheet`;
                    document.getElementById('image-zoom-target').src = src;
                    imgModal.classList.remove('hidden');
                });
            }

            timeline.appendChild(node);
        });
    }

    // Done rendering
    setTimeout(() => {
        loading.classList.add('hidden');
        content.classList.remove('hidden');
    }, 150);
}

// 19. BACKUP UTILITIES: EXPORT & IMPORT DATA
function exportBackupData() {
    if (AppState.products.length === 0) {
        alert("Your ReceiptBrain Vault is currently empty! Add a product before exporting.");
        return;
    }
    const dataStr = JSON.stringify(AppState.products, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `receiptbrain_backup_${TODAY.toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    
    // Clean up
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importBackupData(file) {
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!Array.isArray(data)) {
                throw new Error("Invalid format structure - Expected a JSON array.");
            }
            
            if (confirm(`Do you want to restore ${data.length} products to your vault? This will replace your local items.`)) {
                // Clear and repopulate IndexedDB
                for (const p of AppState.products) {
                    await db.delete(p.id);
                }
                
                for (const p of data) {
                    delete p.id; // autoIncrement will assign new unique indices
                    await db.add(p);
                }

                await syncProductsFromDB();
                renderAllViews();
                alert("Vault restore completed successfully!");
            }
        } catch (err) {
            alert(`Restore failure: ${err.message}`);
        }
    };
    reader.readAsText(file);
}

// 20. PUSH NOTIFICATION SIMULATOR (Feature 6)
function triggerSimulatedNotification() {
    setTimeout(() => {
        // Logitech Mouse is expiring in 19 days in our mock database
        const logi = AppState.products.find(p => p.name.includes("Logitech"));
        if (logi) {
            const banner = document.getElementById('notification-banner');
            const text = document.getElementById('notification-text');
            if (banner && text) {
                text.textContent = `Your Logitech G102 warranty expires in 19 days. Check your device for issues before coverage ends.`;
                banner.classList.remove('hidden');
                
                // Auto hide after 8 seconds
                setTimeout(() => {
                    banner.classList.add('hidden');
                }, 8000);
            }
        }
    }, 3000);
}
