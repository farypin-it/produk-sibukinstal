// ==========================================
// KONFIGURASI MULTI-TENANT (BANYAK SEKOLAH)
// ==========================================

// 1. Buat "Buku Alamat" untuk masing-masing sekolah
const tenantConfig = {
    "sekolahdigital": "https://script.google.com/macros/s/AKfycbxxbiB3UylHGf_mzeQXbJ0gbHT25p_UQsHtbczftCXeQdFR2yJlPXRhRlv_926M4zGh0w/exec",
    "sman15tebo": "https://script.google.com/macros/s/AKfycby5PVY4y0xvlQfN7IyOg_vayzuyVGJGL1WQD396KLezGfNmsbz3ZqnASyT_tmEVj7BEvw/exec",

    "smkn1kotaternate": "https://script.google.com/macros/s/AKfycbyDL_fJqlLCZ5xe3zZ0ZJyjhzuMNCzKvGlLa-9a-yPEfVK9bJmXC3ujW5JEXlZP-CSz/exec",
    "sman1tebo": "https://script.google.com/macros/s/AKfycbzryQD4yzMj-2aUbmfaxpJRg0qR6tCdtCxfz8fL0P3HfOQ2I015dWTfwAWEWGzi439gfg/exec",
    "sman2tebo": "https://script.google.com/macros/s/AKfycbzdrJTOYHIW4Bhc1Nv864hR5s1ORdDhXA3V9LDwB6VqEBV5ZEe58vRBF_Pk0Oa-c_gs/exec",
    "sman5tebo": "https://script.google.com/macros/s/AKfycbyKtxhkCdB7j4j5ymbcZTO3wGFGPkLUth6REA7OK1cTEUpi7Lh3zghI7cTkvMF2Ssh6Dw/exec",
    "sman17tebo": "https://script.google.com/macros/s/AKfycbwfLI_MzsgsRLGkK4LpYJ0Q5nBQ8rWklEFDcfC5S4D-vckZWQuS4Nz5CEMgIwGJJw6x9A/exec",
    "sman19tebo": "https://script.google.com/macros/s/AKfycbwfO7WrgsCiGU9693fpsbiczVeSxHV1jdzp49jXOSsFXCW4b3S1RFq_yiSBV3_em0A9/exec",
    "smkn1tebo": "https://script.google.com/macros/s/AKfycbzkaaaNT9z__nnK4pzvTLPUppRUzTqx-geobRvzuXCCudqFZsWwxXdPR4ngwdQWdPjc/exec",
    "smkn2tebo": "https://script.google.com/macros/s/AKfycbzlckDXPe_bod-KkVPJ6ir1N_Mi1gwVH_WQL87yZLzcZNBpIqXDF_dKMf-4EYE6xizg/exec",
    "smkn4tebo": "https://script.google.com/macros/s/AKfycbxQA9gDIaQ-h7Ck8_OCYdwFotFHk11LpceKwzthNl1IplLCPbrA90Imh1nc2FyJmqE/exec",
    "slbntebo": "https://script.google.com/macros/s/AKfycbzym3yJb7bSy0MRWjQ_GbfRwM_LD2LLYrwBaa3tCz8BsQ0PYUOZD5fpVnfsuG3acZ6xzQ/exec",
    "sekolah1..": ""
    // Tambahkan sekolah lain di sini sesuai kebutuhan
};

// ==========================================
// FUNGSI PENGACAK KEAMANAN (XOR CIPHER)
// ==========================================

// HELPER: Mencegah injeksi script jahat (XSS) pada tampilan HTML
function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>"']/g, function (m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m];
    });
}

// HELPER: Mencegah injeksi pada argumen string di dalam atribut onclick="fn('...')"
function escapeJsAttr(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r/g, '')
        .replace(/\n/g, '\\n')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// HELPER: Validasi ketat hanya URL Web App resmi Google Apps Script
function isTrustedGasUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{25,}\/exec(?:\?.*)?$/.test(url.trim());
}


const KUNCI_SESI = "S1M1ST3RB1N_S3CUR3_2026"; // Jangan beritahu siapapun

// Pemulihan otomatis sisi browser untuk Nama Ibu 4/8/12/16 huruf (seperti Aina, Sulastri, Wartinem, Purwaningsih)
// agar di Web Online pun langsung tampil bersih meskipun server GAS lama belum sempat dideploy ulang!
function pulihkanNamaIbuKlien_(str) {
    if (!str || typeof str !== 'string') return str;
    if (str === '-' || str.indexOf('enc2$') === 0) return str;
    if (/^[A-Za-z\s.,'`’\-()\/]+$/.test(str)) return str;
    for (let i = 0; i < str.length; i++) {
        if (str.charCodeAt(i) > 255) return str;
    }
    const wsCandidates = [null, 10, 32, 13, 9, 12, 11, 160];
    const matches = [];
    for (let lIdx = 0; lIdx < wsCandidates.length; lIdx++) {
        const lead = wsCandidates[lIdx];
        for (let tIdx = 0; tIdx < wsCandidates.length; tIdx++) {
            const trail = wsCandidates[tIdx];
            if (lead !== null && trail !== null && (str.length + 2) % 3 !== 0) continue;
            const len = str.length + (lead !== null ? 1 : 0) + (trail !== null ? 1 : 0);
            if (len === 0 || len % 3 !== 0) continue;
            let bin = '';
            let pos = 0;
            if (lead !== null) {
                bin += String.fromCharCode((lead ^ KUNCI_SESI.charCodeAt(pos % KUNCI_SESI.length)) & 0xff);
                pos++;
            }
            for (let i = 0; i < str.length; i++) {
                bin += String.fromCharCode(((str.charCodeAt(i) & 0xff) ^ KUNCI_SESI.charCodeAt(pos % KUNCI_SESI.length)) & 0xff);
                pos++;
            }
            if (trail !== null) {
                bin += String.fromCharCode((trail ^ KUNCI_SESI.charCodeAt(pos % KUNCI_SESI.length)) & 0xff);
                pos++;
            }
            let b64 = '';
            try { b64 = btoa(bin); } catch (_) { b64 = ''; }
            if (/^[A-Za-z]{4,40}$/.test(b64)) {
                let score = 0;
                if (/^[A-Z][a-z]+$/.test(b64)) score += 100;
                else if (/^[A-Z]+$/.test(b64)) score += 90;
                else if (/^[a-z]+$/.test(b64)) score += 80;
                else if (/^[A-Z][a-z]+[A-Z][a-z]+$/.test(b64)) score += 70;
                if (lead === null && trail === null) score += 50;
                if (/[aiueoAIUEO]/.test(b64)) score += 20;
                matches.push({ b64, score });
            }
        }
    }
    if (matches.length > 0) {
        matches.sort((a, b) => b.score - a.score);
        return matches[0].b64;
    }
    return str;
}

function sanitasiNamaIbuPadaRespons_(actionName, res) {
    if (!res) return res;
    const healRow = (r) => {
        if (Array.isArray(r) && r.length > 23 && r[23]) {
            r[23] = pulihkanNamaIbuKlien_(String(r[23]));
        }
        return r;
    };
    if (actionName === 'getStudents' || actionName === 'getSiswa' || actionName === 'getAlumniByTahun' || actionName === 'getSiswaKeluarByTahun' || actionName === 'getDaftarUlang') {
        if (Array.isArray(res)) res.forEach(healRow);
        else if (res && Array.isArray(res.data)) res.data.forEach(healRow);
    } else if (actionName === 'getTranskripData' && res.siswa) {
        healRow(res.siswa);
    } else if (actionName === 'login' && res.data && res.data.ibu) {
        res.data.ibu = pulihkanNamaIbuKlien_(String(res.data.ibu));
    }
    return res;
}

function enkripsiLokal(teks) {
    let result = "";
    for (let i = 0; i < teks.length; i++) {
        result += String.fromCharCode(teks.charCodeAt(i) ^ KUNCI_SESI.charCodeAt(i % KUNCI_SESI.length));
    }
    return btoa(result);
}

function dekripsiLokal(b64) {
    if (!b64) return "";
    try {
        let teks = atob(b64);
        let result = "";
        for (let i = 0; i < teks.length; i++) {
            result += String.fromCharCode(teks.charCodeAt(i) ^ KUNCI_SESI.charCodeAt(i % KUNCI_SESI.length));
        }
        return result;
    } catch (e) {
        return b64;
    }
}


// 2. Deteksi Tenant & Backend API Secara Aman (Support ?id= dari daftar resmi tenantConfig)
// KEAMANAN: Parameter ?exec= dari URL publik DINONAKTIFKAN untuk mencegah phishing / pembelokan login!
const urlParams = new URLSearchParams(window.location.search);
let tenantId = urlParams.get('id');
let API_URL = "";

// Prioritas 1: Parameter URL ?id=... (Eksplisit diutamakan sebelum cache)
if (!API_URL && tenantId) {
    const cleanId = tenantId.trim().toLowerCase();
    if (tenantConfig[cleanId]) {
        API_URL = tenantConfig[cleanId];
        localStorage.setItem('sibukinstal_tenant_id', cleanId);
    }
}

// Prioritas 2: Deteksi dari Hostname / Domain Web (misal: sibukinstal.sman15tebo.sch.id)
if (!API_URL && typeof window !== 'undefined' && window.location && window.location.hostname) {
    const host = window.location.hostname.toLowerCase();
    for (const key of Object.keys(tenantConfig)) {
        if (key && key !== 'sekolah1..' && host.includes(key)) {
            API_URL = tenantConfig[key];
            tenantId = key;
            localStorage.setItem('sibukinstal_tenant_id', key);
            break;
        }
    }
}

// Prioritas 3: Link Exec Kustom dari Pengaturan Sekolah (wajib tervalidasi domain Google Apps Script resmi)
if (!API_URL) {
    const customUrl = localStorage.getItem('sibukinstal_custom_api_url') || localStorage.getItem('customSyncLink');
    if (customUrl && isTrustedGasUrl(customUrl)) {
        API_URL = customUrl.trim();
    } else if (customUrl) {
        localStorage.removeItem('sibukinstal_custom_api_url');
        localStorage.removeItem('customSyncLink');
    }
}

// Prioritas 4: Deteksi dari Memori Tenant Terakhir / Nama Sekolah
if (!API_URL) {
    const savedTenant = localStorage.getItem('sibukinstal_tenant_id');
    if (savedTenant && tenantConfig[savedTenant]) {
        API_URL = tenantConfig[savedTenant];
    } else {
        try {
            const conf = JSON.parse(localStorage.getItem('globalConf') || localStorage.getItem('appSettings') || '{}');
            const schoolName = conf.namaSekolah || conf.nama_sekolah || '';
            if (schoolName) {
                const slug = schoolName.toLowerCase().replace(/[^a-z0-9]/g, '');
                if (tenantConfig[slug]) {
                    API_URL = tenantConfig[slug];
                    localStorage.setItem('sibukinstal_tenant_id', slug);
                }
            }
        } catch (e) { }
    }
}

// Prioritas 5: Fallback Default (Prioritas sman15tebo lalu demo)
if (!API_URL) {
    API_URL = tenantConfig[tenantId] || tenantConfig["sman15tebo"] || tenantConfig["demo"] || Object.values(tenantConfig)[0] || "";
}

if (!API_URL) {
    document.addEventListener("DOMContentLoaded", function () {
        document.body.innerHTML = `
            <div style="display:flex; justify-content:center; align-items:center; height:100vh; background:#f0f2f5; font-family:sans-serif;">
                <div style="text-align:center; padding:30px; background:white; border-radius:10px; box-shadow:0 4px 10px rgba(0,0,0,0.1);">
                    <h2 style="color:#e74a3b;">Akses Ditolak!</h2>
                    <p style="color:#858796;">Link sekolah tidak valid atau URL backend belum ditentukan.</p>
                </div>
            </div>`;
    });
    throw new Error("Tenant ID atau Backend URL tidak ditemukan.");
}

// ==========================================
// VARIABEL GLOBAL APLIKASI
// ==========================================
let globalConf = {}; // Menampung pengaturan sekolah
let globalSiswa = [], curSmt = 1, cropper, cropTarget, curPage = 'dash';
let globalMapel = [];
let chartGender, chartStatus, chartAlumni;
let globalDaftarUlang = [];
let globalKelas = [];
let scanner = null;

function getSessionStorageKey() {
    if (window.SibukSession && typeof window.SibukSession.resolveSessionStorageKey === 'function') {
        return window.SibukSession.resolveSessionStorageKey(tenantId);
    }

    const activeTenant = (typeof tenantId !== 'undefined' && tenantId && String(tenantId).trim())
        || (localStorage.getItem('sibukinstal_tenant_id') || '').trim()
        || 'demo';
    return `simisterbin_session_${activeTenant}`;
}

// ==========================================
// DETEKSI LINGKUNGAN: DESKTOP (OFFLINE) vs BROWSER (ONLINE)
// Flag ini digunakan di seluruh aplikasi untuk menyesuaikan perilaku
// ==========================================
const IS_DESKTOP = (typeof window !== 'undefined' && typeof window.electronAPI !== 'undefined');

function getActiveAuthMeta_() {
    try {
        const sessionKey = getSessionStorageKey();
        let session = localStorage.getItem(sessionKey);
        if (!session && window.SibukSession && typeof window.SibukSession.readSession === 'function') {
            const fb = window.SibukSession.readSession(tenantId);
            if (fb && fb.value) session = fb.value;
        }
        if (!session) return { token: '', username: '' };
        const parsed = JSON.parse(dekripsiLokal(session));
        return {
            token: (parsed && parsed.token) ? String(parsed.token) : '',
            username: (parsed && parsed.username) ? String(parsed.username) : ''
        };
    } catch (_) {
        return { token: '', username: '' };
    }
}

// ==========================================
// FUNGSI PUSAT PENGHUBUNG FRONTEND KE BACKEND
// Otomatis menggunakan jalur yang benar sesuai lingkungan
// ==========================================
async function callAPI(actionName, payloadData = {}) {

    // ===== MODE DESKTOP (Offline — Electron + SQLite) =====
    if (IS_DESKTOP) {
        const authMeta = getActiveAuthMeta_();
        // Intercept: ambil gambar dari storage lokal
        if (actionName === 'getImage') {
            if (!payloadData.id) return null;
            if (String(payloadData.id).startsWith('data:')) return payloadData.id;
            try {
                const localFoto = await window.electronAPI.getFoto(payloadData.id);
                if (localFoto) return localFoto;
            } catch (e) { }
            return null;
        }
        // Intercept: simpan gambar ke folder lokal
        if (actionName === 'uploadBase64') {
            const { base64, filename, folderType, nis } = payloadData;
            const nisKey = nis || (filename ? filename.split('_')[1] : null) || 'unknown';
            const tipe = folderType || 'foto';
            try {
                const result = await window.electronAPI.saveFoto(base64, nisKey, tipe, filename, authMeta);
                return result.status === 'success' ? { status: 'success', id: result.path } : { status: 'error', message: result.message || 'Gagal menyimpan file lokal.' };
            } catch (e) { return { status: 'error', message: e.message || 'Gagal menyimpan file lokal.' }; }
        }
        // Intercept: kartu pelajar — ambil beberapa gambar sekaligus
        if (actionName === 'getSemuaGambarKartu') {
            const { fotoId, bgDepan, bgBelakang, logoInstansi, logoSekolah } = payloadData;
            const getImg = async (p) => {
                if (!p) return '';
                if (String(p).startsWith('data:')) return p;
                try {
                    const lf = await window.electronAPI.getFoto(p);
                    if (lf) return lf;
                    return `https://lh3.googleusercontent.com/d/${p}`;
                } catch (e) { return `https://lh3.googleusercontent.com/d/${p}`; }
            };
            return {
                foto: await getImg(fotoId), bg1: await getImg(bgDepan), bg2: await getImg(bgBelakang),
                logo1: await getImg(logoInstansi), logo2: await getImg(logoSekolah)
            };
        }
        // Semua action lain → SQLite via Electron IPC (dengan verifikasi sesi)
        if (actionName !== 'getImage') {
            try {
                const res = await window.electronAPI.dbAction(actionName, payloadData, authMeta);
                if (res && res.status === 'expired') {
                    if (window.SibukSession && typeof window.SibukSession.clearSessionStorage === 'function') {
                        window.SibukSession.clearSessionStorage(tenantId);
                    } else {
                        localStorage.removeItem(getSessionStorageKey());
                    }
                    if (typeof showCoolAlert === 'function') {
                        showCoolAlert('Sesi Berakhir', res.message || 'Sesi Anda telah berakhir, silakan login ulang.', 'warning');
                    }
                    setTimeout(() => location.reload(), 1500);
                    return { status: 'error', message: 'Sesi berakhir.' };
                }
                return sanitasiNamaIbuPadaRespons_(actionName, res);
            } catch (error) {
                console.error('[DESKTOP] callAPI error:', actionName, error);
                return { status: 'error', message: error.message || 'Terjadi kesalahan pada database lokal.' };
            }
        }
    }

    // ===== MODE ONLINE (Browser — Google Apps Script) ATAU FALLBACK DESKTOP =====
    window.memoryImgCache = window.memoryImgCache || {};
    if (actionName === 'getImage' && payloadData && payloadData.id) {
        let imgId = String(payloadData.id);
        if (imgId.startsWith('data:')) return imgId;
        if (imgId.startsWith('http')) return imgId; // Already a URL

        // CACHING SEMENTARA (HANYA SELAMA HALAMAN DIBUKA)
        if (window.memoryImgCache[imgId]) return window.memoryImgCache[imgId];
    }

    // Kompatibilitas Backend: pastikan aksi getStudents selalu menyertakan { page: 1 }
    // agar backend Google Apps Script lama yang membaca data.page tidak melempar TypeError
    if (actionName === 'getStudents') {
        payloadData = Object.assign({ page: 1 }, payloadData || {});
    }

    // Aksi BACA aman diulang & digabung. Aksi TULIS tidak pernah diulang otomatis (hindari data dobel).
    const bolehUlang = API_AKSI_BACA.has(actionName);
    let kunciGabung = null;
    if (bolehUlang && actionName !== 'login') {
        try { kunciGabung = actionName + '|' + JSON.stringify(payloadData || {}); } catch (_) { kunciGabung = null; }
    }
    if (kunciGabung && API_INFLIGHT.has(kunciGabung)) return API_INFLIGHT.get(kunciGabung);

    const job = (async () => {
        const maxPercobaan = bolehUlang ? 2 : 1;
        let hasil;
        for (let percobaan = 1; percobaan <= maxPercobaan; percobaan++) {
            hasil = await callAPIOnline(actionName, payloadData);
            if (!hasil || !hasil.transient) {
                hasil = sanitasiNamaIbuPadaRespons_(actionName, hasil);
                try {
                    if (typeof window.mirrorLocalActivityFromApi_ === 'function') {
                        window.mirrorLocalActivityFromApi_(actionName, payloadData, hasil);
                    }
                } catch (_) { }
                return hasil;
            }
            if (percobaan < maxPercobaan) {
                console.warn(`[API] ${actionName} gagal sementara (${hasil.message}). Mengulang otomatis...`);
                await new Promise(r => setTimeout(r, 1500));
            }
        }
        return hasil;
    })();

    if (kunciGabung) {
        API_INFLIGHT.set(kunciGabung, job);
        job.finally(() => API_INFLIGHT.delete(kunciGabung)).catch(() => { });
    }
    return job;
}

// Aksi yang hanya membaca data (aman diulang otomatis & digabung bila identik)
const API_AKSI_BACA = new Set([
    'login', 'getSettings', 'getPublicStats', 'getActivityLogs', 'getAdminAccounts', 'getStudents', 'getDashboardStats', 'getMapel', 'getKelas', 'getImage',
    'getTahunAlumni', 'getAlumniByTahun', 'getTahunKeluar', 'getSiswaKeluarByTahun', 'getDaftarUlang',
    'getNilaiSiswa', 'getTranskripData', 'getAllNilaiBySemester', 'getRataRataNilai',
    'getSemuaGambarKartu', 'cekValidasiSiswa', 'cariDataAlumniPublic', 'setupDatabase'
]);
const API_INFLIGHT = new Map();

// Batas waktu per aksi (ms). Google Apps Script bisa butuh 10-30 detik saat "cold start" atau data besar.
function getApiTimeout(actionName) {
    if (actionName === 'login') return 60000;
    const berat = ['getStudents', 'getAlumniByTahun', 'getSiswaKeluarByTahun', 'getDashboardStats', 'getRataRataNilai',
        'getAllNilaiBySemester', 'importSiswaBulk', 'importMapelBulk', 'importNilaiBulk', 'importNilaiSiswa', 'createPDFBiodata',
        'createPDFTranskrip', 'extractDataOCR', 'askChatbot', 'analyzeNilai', 'uploadBase64', 'hapusSemuaSiswa',
        'backupDatabase', 'arsipkanLulusan'];
    return berat.includes(actionName) ? 180000 : 90000;
}

// Satu kali percobaan permintaan ke Google Apps Script.
// Kegagalan sementara (timeout / jaringan / GAS membalas halaman HTML) diberi flag transient:true.
async function callAPIOnline(actionName, payloadData) {
    const sessionKey = getSessionStorageKey();
    let session = localStorage.getItem(sessionKey);
    let tokenAman = "";
    let userAktif = "";

    if (session) {
        try {
            let parsedObj = JSON.parse(dekripsiLokal(session));
            const sanitizer = (typeof sanitizeSessionPayload === 'function')
                ? sanitizeSessionPayload
                : (window.SibukSession && typeof window.SibukSession.sanitizeSessionPayload === 'function'
                    ? window.SibukSession.sanitizeSessionPayload
                    : (s => s));
            let parsed = sanitizer(parsedObj);
            tokenAman = parsed.token || "";
            userAktif = parsed.username || "";
            if (parsed.password) delete parsed.password;
        } catch (e) {
            console.warn('[Session] Gagal membaca sesi yang tersimpan:', e.message);
            localStorage.removeItem(sessionKey);
        }
    }

    const controller = new AbortController();
    // Timer mencakup fetch DAN pembacaan body respons (sebelumnya body bisa menggantung tanpa batas)
    const timeoutId = setTimeout(() => controller.abort(), getApiTimeout(actionName));

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ action: actionName, token: tokenAman, username: userAktif, data: payloadData }),
            signal: controller.signal
        });
        const resText = await response.text();
        let resData;
        try {
            resData = JSON.parse(resText);
            if (actionName === 'getImage' && typeof resData === 'string' && resData.length > 50) {
                window.memoryImgCache = window.memoryImgCache || {};
                if (payloadData && payloadData.id) window.memoryImgCache[payloadData.id] = resData;
            }
        } catch (_) {
            if (actionName === 'getImage') {
                if (resText.length > 50 && !resText.includes('<html')) { // Pastikan bukan halaman error
                    window.memoryImgCache = window.memoryImgCache || {};
                    if (payloadData && payloadData.id) window.memoryImgCache[payloadData.id] = resText;
                }
                return resText; // Return base64 string directly
            }
            // Server mengembalikan bukan JSON (halaman error Google: kuota / server sibuk / deploy bermasalah)
            console.error('[API] Response bukan JSON:', actionName, resText ? resText.substring(0, 300) : '(kosong)');
            return {
                status: "error",
                transient: true,
                message: "Server Google sedang sibuk atau tidak merespons dengan benar. Tunggu beberapa saat lalu coba lagi."
            };
        }

        // --- DEKRIPSI OTOMATIS DATA SENSITIF ONLINE DIHAPUS KARENA SUDAH DI-HANDLE BACKEND ---
        if (resData && resData.status === 'expired') {
            if (window.SibukSession && typeof window.SibukSession.clearSessionStorage === 'function') {
                window.SibukSession.clearSessionStorage(tenantId);
            } else {
                localStorage.removeItem(getSessionStorageKey());
            }
            showCoolAlert('Sesi Berakhir', resData.message || 'Sesi Anda telah berakhir, silakan login ulang.', 'warning');
            setTimeout(() => location.reload(), 2000);
            return { status: 'error', message: 'Sesi berakhir.' };
        }
        return resData;
    } catch (error) {
        if (error && error.name === 'AbortError') {
            console.warn('[API] Request timeout:', actionName);
            return { status: "error", transient: true, message: "Server tidak merespons tepat waktu. Server Google mungkin sedang sibuk — silakan coba lagi sebentar lagi." };
        }
        return { status: "error", transient: true, message: "Gagal terhubung ke server database. Periksa koneksi internet Anda." };
    } finally {
        clearTimeout(timeoutId);
    }
}

let isLoginInProgress = false;

function doLogin(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (isLoginInProgress) return false;

    const uInput = String($('#u').val() || '').trim();
    const pInput = String($('#p').val() || '').trim();

    if (!uInput || !pInput) {
        showCoolAlert('Peringatan', 'Username dan password wajib diisi.', 'warning');
        return false;
    }

    isLoginInProgress = true;
    const btnSubmit = $('#viewLogin button[type="submit"]');
    const originalBtnText = btnSubmit.html();
    btnSubmit.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Memverifikasi...');

    $('#loader').removeClass('hidden');
    $('#loaderText').text('Menghubungkan ke server...');

    callAPI('login', { u: uInput, p: pInput }).then(res => {
        $('#loader').addClass('hidden');
        btnSubmit.prop('disabled', false).html(originalBtnText);
        isLoginInProgress = false;

        if (res && res.status === 'success') {
            try {
                // Simpan TOKEN dan USERNAME ke Local Storage tanpa password mentah
                const sessionPayload = {
                    role: res.role || 'admin',
                    nama: res.nama || res.username || 'User',
                    token: res.token || '',
                    username: res.username || uInput,
                    data: res.data || null
                };

                const serializer = (typeof serializeSessionPayload === 'function')
                    ? serializeSessionPayload
                    : (window.SibukSession && typeof window.SibukSession.serializeSessionPayload === 'function'
                        ? window.SibukSession.serializeSessionPayload
                        : (s => JSON.stringify(s)));

                const rawData = serializer(sessionPayload);
                const sessionKey = getSessionStorageKey();

                if (window.SibukSession && typeof window.SibukSession.clearSessionStorage === 'function') {
                    window.SibukSession.clearSessionStorage(tenantId);
                }
                localStorage.setItem(sessionKey, enkripsiLokal(rawData));
                if (tenantId) localStorage.setItem('sibukinstal_tenant_id', tenantId);
            } catch (err) {
                console.warn('[Login] Gagal menyimpan sesi lokal:', err);
            }

            restoreSession(res);
        } else {
            showCoolAlert('Gagal Masuk', (res && res.message) ? res.message : 'Username atau password salah.', 'error');
        }
    }).catch(err => {
        $('#loader').addClass('hidden');
        btnSubmit.prop('disabled', false).html(originalBtnText);
        isLoginInProgress = false;
        showCoolAlert('Gagal Masuk', err.message || 'Terjadi kesalahan jaringan.', 'error');
    });

    return false;
}
