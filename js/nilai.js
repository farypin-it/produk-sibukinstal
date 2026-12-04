// ==========================================
// PENGELOLAAN MATA PELAJARAN & NILAI AI
// ==========================================

function pilihanSikap(selected) {
    return `<option value="">- Pilih -</option><option value="A" ${selected === 'A' ? 'selected' : ''}>A (Sangat Baik)</option><option value="B" ${selected === 'B' ? 'selected' : ''}>B (Baik)</option><option value="C" ${selected === 'C' ? 'selected' : ''}>C (Cukup)</option><option value="D" ${selected === 'D' ? 'selected' : ''}>D (Kurang)</option><option value="E" ${selected === 'E' ? 'selected' : ''}>E (Sangat Kurang)</option>`;
}

function formatNilaiTampil(value) {
    if (value === null || value === undefined || value === '') return '-';
    const number = Number(String(value).replace(',', '.'));
    if (!Number.isFinite(number)) return String(value);
    return number.toFixed(2).replace('.', ',');
}

function formatSikapTampil(value) {
    const labels = { A: 'A (Sangat Baik)', B: 'B (Baik)', C: 'C (Cukup)', D: 'D (Kurang)', E: 'E (Sangat Kurang)' };
    const code = String(value || '').trim().toUpperCase().charAt(0);
    return labels[code] || (value || '-');
}

function parseNilaiInput(value) {
    const number = parseFloat(String(value || '').replace(',', '.'));
    return Number.isFinite(number) ? number : 0;
}

function validateInput(el) {
    el.value = el.value.replace(/[^0-9,.]/g, '').replace('.', ',');
    let val = parseNilaiInput(el.value);
    if (val > 100) { showCoolAlert('Nilai Invalid', 'Maksimal 100!', 'warning'); el.value = ''; return false; }
    if (val < 0) { showCoolAlert('Nilai Invalid', 'Minimal 0!', 'warning'); el.value = ''; return false; }
    if (el.value.includes(',')) {
        if (el.value.split(',')[1].length > 2) {
            showCoolAlert('Format Salah', 'Maks 2 desimal', 'warning');
            el.value = val.toFixed(2).replace('.', ',');
            return false;
        }
    }
    return true;
}

function calc() {
    let sumP = 0, sumK = 0, count = 0;
    $('#tbodyNilai tr').each(function () {
        let elP = $(this).find('.np'); let elK = $(this).find('.nk');
        sumP += parseNilaiInput(elP.val()); sumK += parseNilaiInput(elK.val()); count++;
    });
    $('#footP').text(formatNilaiTampil(sumP)); $('#footK').text(formatNilaiTampil(sumK));
    $('#avgP').text(formatNilaiTampil(count > 0 ? sumP / count : 0)); $('#avgK').text(formatNilaiTampil(count > 0 ? sumK / count : 0));
}

$('#selSiswa').change(function () {
    const nis = $(this).val();
    if (!nis) return;

    $('#tbodyNilai').html('<tr><td colspan="4" class="text-center py-5"><div class="spinner-border text-primary"></div><div class="small mt-2">Mengambil nilai...</div></td></tr>');

    callAPI('getNilaiSiswa', { nis: nis, smt: curSmt }).then(nilais => {
        const tb = $('#tbodyNilai').empty();
        globalMapel.forEach(m => {
            const ex = nilais.find(n => String(n[1]) == String(m[0])) || [];
            const p = formatNilaiTampil(ex[2] || 0);
            const k = formatNilaiTampil(ex[3] || 0);
            const s = ex[4] || '';
            const d = ex[5] || '';

            tb.append(`<tr>
                <td>${m[1]} <input type="hidden" class="mid" value="${m[0]}"></td>
                <td><input type="text" inputmode="decimal" class="form-control text-center np" value="${p}" oninput="validateInput(this)" onchange="calc()"></td>
                <td><input type="text" inputmode="decimal" class="form-control text-center nk" value="${k}" oninput="validateInput(this)" onchange="calc()"></td>
                <td><select class="form-control text-center ns">${pilihanSikap(s)}</select></td>
                <td><input class="form-control nd" value="${d}" placeholder="Opsional"></td>
            </tr>`);
        });
        calc();
    });
});

function simpanNilai() {
    const nis = $('#selSiswa').val();
    if (!nis) return;
    const grades = [];
    $('#tbodyNilai tr').each(function () {
        const id = $(this).find('.mid').val();
        const p = $(this).find('.np').val();
        const k = $(this).find('.nk').val();
        const s = $(this).find('.ns').val();
        const d = $(this).find('.nd').val();
        if (id) grades.push({ id: id, p: p, k: k, s: s, d: d });
    });
    $('#loader').removeClass('hidden');
    callAPI('saveNilai', { nis: nis, semester: curSmt, grades: grades }).then(() => {
        $('#loader').addClass('hidden');
        showCoolAlert('Tersimpan', '', 'success');
    });
}

let currentTranskripData = null;

function isCellNilaiTerisi(cell) {
    if (!cell) return false;
    const p = parseFloat(String(cell.p ?? '').replace(',', '.'));
    const k = parseFloat(String(cell.k ?? '').replace(',', '.'));
    const s = String(cell.s ?? '').trim().toUpperCase().charAt(0);
    const hasP = Number.isFinite(p) && p > 0;
    const hasK = Number.isFinite(k) && k > 0;
    const hasS = ['A', 'B', 'C', 'D', 'E'].includes(s);
    return hasP || hasK || hasS;
}

function isMapelRowTerisi(row) {
    if (!row || !row.detail) return false;
    for (let i = 1; i <= 12; i++) {
        if (isCellNilaiTerisi(row.detail[i])) return true;
    }
    return false;
}

function prepareFilteredTranskripData(rawData) {
    const allRows = Array.isArray(rawData && rawData.transkrip) ? rawData.transkrip : [];
    const filteredRows = allRows.filter(isMapelRowTerisi);
    const summary = {};
    for (let i = 1; i <= 12; i++) {
        let sumP = 0, sumK = 0, countP = 0, countK = 0, countAny = 0;
        filteredRows.forEach(r => {
            const d = (r.detail && r.detail[i]) ? r.detail[i] : {};
            const p = parseFloat(String(d.p ?? '').replace(',', '.'));
            const k = parseFloat(String(d.k ?? '').replace(',', '.'));
            const hasP = Number.isFinite(p) && p > 0;
            const hasK = Number.isFinite(k) && k > 0;
            if (hasP) { sumP += p; countP++; }
            if (hasK) { sumK += k; countK++; }
            if (isCellNilaiTerisi(d)) countAny++;
        });
        summary[i] = {
            p: sumP,
            k: sumK,
            cp: countP,
            ck: countK,
            c: countAny
        };
    }
    return {
        siswa: (rawData && rawData.siswa) ? rawData.siswa : [],
        transkrip: filteredRows,
        summary: summary
    };
}

const LEGER_PREF_KEY_ = 'sibuk_leger_prefs_v1';

function normLegerNis_(v) {
    return String(v === null || v === undefined ? '' : v).replace(/^'+|'+$/g, '').replace(/&#0*39;/g, "'").trim();
}

function isSameLegerNis_(a, b) {
    const ka = normLegerNis_(a);
    const kb = normLegerNis_(b);
    if (!ka || !kb) return false;
    if (ka === kb) return true;
    if (/^\d+$/.test(ka) && /^\d+$/.test(kb)) {
        return (ka.replace(/^0+/, '') || '0') === (kb.replace(/^0+/, '') || '0');
    }
    return false;
}

async function resolveSiswaRowForLeger_(nisKey, apiSiswa) {
    const cleanKey = normLegerNis_(nisKey);
    if (Array.isArray(apiSiswa) && apiSiswa.length > 2 && apiSiswa[2] && apiSiswa[2] !== 'Siswa') {
        return apiSiswa;
    }
    const matchIn = (arr) => Array.isArray(arr)
        ? arr.find(x => x && (isSameLegerNis_(x[0], cleanKey) || (!normLegerNis_(x[0]) && isSameLegerNis_(x[1], cleanKey))))
        : null;

    let found = matchIn(typeof unifiedSiswaData !== 'undefined' ? unifiedSiswaData : null)
        || matchIn(typeof globalSiswa !== 'undefined' ? globalSiswa : null)
        || matchIn(typeof window !== 'undefined' ? window.globalAlumniData : null)
        || matchIn(typeof globalLaporanSiswa !== 'undefined' ? globalLaporanSiswa : null);

    if (!found && typeof findSiswaForBukuInduk_ === 'function') {
        try { found = await findSiswaForBukuInduk_(cleanKey); } catch (_) { }
    }
    if (found) return found;
    if (Array.isArray(apiSiswa) && apiSiswa.length > 0) return apiSiswa;
    return [cleanKey, '-', 'Siswa'];
}

// Fallback cerdas: jika server GAS lama gagal mencocokkan NIS di getTranskripData (karena tanda petik di sheet Nilai_Sem),
// susun transkrip dari getNilaiSiswa per semester (yang sejak versi lama sudah membersihkan tanda petik NIS!)
async function buildTranskripFallbackFromPerSmt_(cleanNis) {
    if (!cleanNis || typeof callAPI !== 'function') return null;
    try {
        let mapelList = Array.isArray(globalMapel) && globalMapel.length ? globalMapel : await callAPI('getMapel');
        mapelList = Array.isArray(mapelList) ? mapelList : (mapelList && Array.isArray(mapelList.data) ? mapelList.data : []);
        if (!mapelList.length) return null;

        const smtResults = await Promise.all(
            Array.from({ length: 12 }, (_, idx) => callAPI('getNilaiSiswa', { nis: cleanNis, smt: idx + 1 }).catch(() => []))
        );

        let anyFound = false;
        const bySmtMapel = {};
        smtResults.forEach((rows, idx) => {
            const smt = idx + 1;
            if (!Array.isArray(rows)) return;
            rows.forEach(r => {
                if (!Array.isArray(r)) return;
                const mId = normLegerNis_(r[1]).toLowerCase();
                if (!mId) return;
                bySmtMapel[`${smt}|${mId}`] = r;
                anyFound = true;
            });
        });

        if (!anyFound) return null;

        const transkrip = [];
        mapelList.forEach(m => {
            const idVal = Array.isArray(m) ? m[0] : (m && m.id);
            const nmVal = Array.isArray(m) ? m[1] : (m && (m.nm || m.nama));
            const mKey = normLegerNis_(idVal).toLowerCase();
            if (!mKey && !nmVal) return;
            const detail = {};
            for (let i = 1; i <= 12; i++) {
                const n = bySmtMapel[`${i}|${mKey}`];
                if (n) {
                    const p = parseFloat(String(n[2] || '').replace(',', '.')) || 0;
                    const k = parseFloat(String(n[3] || '').replace(',', '.')) || 0;
                    const s = n[4] || '-';
                    detail[i] = { p, k, s };
                } else {
                    detail[i] = { p: '-', k: '-', s: '-' };
                }
            }
            transkrip.push({ id: idVal, nama: nmVal, detail });
        });
        return { transkrip };
    } catch (_) {
        return null;
    }
}

async function openTranskrip(nis) {
    const cleanNis = normLegerNis_(nis);
    if (!cleanNis) {
        showCoolAlert('Peringatan', 'NIS siswa tidak ditemukan.', 'warning');
        return;
    }
    $('#loader').removeClass('hidden');
    $('#boxAnalisisAI').addClass('hidden');
    try {
        const rawData = await callAPI('getTranskripData', { nis: cleanNis });
        let data = prepareFilteredTranskripData(rawData);

        // Jika hasil transkrip kosong di mode Online (mis. server GAS belum dideploy ulang & ada kutip pada NIS Nilai_Sem),
        // otomatis tarik lewat fallback getNilaiSiswa agar nilai Alumni tetap muncul 100%!
        if ((!data.transkrip || data.transkrip.length === 0) && !IS_DESKTOP) {
            const fbRaw = await buildTranskripFallbackFromPerSmt_(cleanNis);
            if (fbRaw && Array.isArray(fbRaw.transkrip) && fbRaw.transkrip.length > 0) {
                data = prepareFilteredTranskripData({
                    siswa: rawData && rawData.siswa,
                    transkrip: fbRaw.transkrip
                });
            }
        }

        const siswaRow = await resolveSiswaRowForLeger_(cleanNis, rawData && rawData.siswa);
        data.siswa = siswaRow;
        data.nisKey = normLegerNis_(siswaRow[0]) || cleanNis;
        currentTranskripData = data;

        const dispNis = normLegerNis_(siswaRow[0]) || cleanNis;
        const dispNisn = normLegerNis_(siswaRow[1]) || '-';
        const dispNama = String(siswaRow[2] || 'Siswa').trim();

        $('#tNamaSiswa').text(`${dispNama} (${dispNis})`);
        $('#tNis').val(dispNis);
        $('#tNisn').val(dispNisn);

        // Deteksi Cerdas: Apakah butuh 12 Semester?
        let maxSmt = 6;
        for (let i = 7; i <= 12; i++) { if (data.summary[i].c > 0) { maxSmt = 12; break; } }

        $('#lblSubTranskrip').text(
            maxSmt === 12
                ? 'Capaian Kompetensi Semester 1 – 12 (Pengetahuan, Keterampilan & Sikap)'
                : 'Capaian Kompetensi Semester 1 – 6 (Pengetahuan, Keterampilan & Sikap)'
        );

        // Render Tabel 1 (Semester 1 - 6)
        let htmlTable = generateTableTranskripHTML(data, 1, 6, false);

        // Jika SD / 12 Semester, tambahkan Tabel 2 (Semester 7 - 12) di bawahnya
        if (maxSmt === 12) {
            htmlTable += `<div class="mt-4 mb-2 d-flex align-items-center justify-content-between border-top pt-3">
                <h6 class="fw-bold text-primary mb-0"><i class="bi bi-layers me-1"></i> Lanjutan: Semester 7 – 12</h6>
                <span class="badge bg-secondary">Jenjang 12 Semester</span>
            </div>`;
            htmlTable += generateTableTranskripHTML(data, 7, 12, false);
        }

        $('#mdlTranskrip .table-responsive').html(htmlTable);
        $('#mdlTranskrip').modal('show');
        setTimeout(() => scrollTranskripTable('left'), 250);
    } catch (err) {
        showCoolAlert('Gagal', 'Gagal memuat transkrip nilai: ' + (err.message || err), 'error');
    } finally {
        $('#loader').addClass('hidden');
    }
}

function scrollTranskripTable(direction) {
    const container = document.querySelector('#mdlTranskrip .table-responsive');
    if (!container) return;
    if (direction === 'left') {
        container.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
        container.scrollTo({ left: container.scrollWidth, behavior: 'smooth' });
    }
}

function exportTranskripFromModal() {
    const nis = $('#tNis').val();
    const namaSiswa = $('#tNamaSiswa').text().split(' (')[0];
    if (!nis) {
        showCoolAlert('Peringatan', 'Data NIS siswa tidak ditemukan.', 'warning');
        return;
    }
    const s = (typeof globalSiswa !== 'undefined' && Array.isArray(globalSiswa)) ? globalSiswa.find(x => x[0] == nis) : null;
    const nisn = s ? s[1] : ($('#tNisn').val() || '-');

    $('#loader').removeClass('hidden');
    callAPI('exportTranskripNilai', { nis: nis, nisn: nisn, nama: namaSiswa }).then(res => {
        $('#loader').addClass('hidden');
        if (res && res.csv) {
            const blob = new Blob([res.csv], { type: 'text/csv' });
            const link = document.createElement('a');
            link.href = window.URL.createObjectURL(blob);
            link.download = res.filename || `Transkrip_${namaSiswa}.csv`;
            link.click();
        } else {
            showCoolAlert('Berhasil', 'Data transkrip nilai berhasil diekspor.', 'success');
        }
    }).catch(err => {
        $('#loader').addClass('hidden');
        showCoolAlert('Gagal', err.message || 'Gagal mengekspor transkrip nilai', 'error');
    });
}

// Fungsi Bantuan Pembuat Tabel HTML Dinamis
function generateTableTranskripHTML(data, startSmt, endSmt, forPdf = false) {
    let headerSmt = ""; let headerPKS = "";
    const totalSmtCols = (endSmt - startSmt + 1) * 3;
    let colgroup = `<colgroup><col style="width: 22%;">`;
    for (let c = 0; c < totalSmtCols; c++) {
        colgroup += `<col style="width: ${(78 / totalSmtCols).toFixed(4)}%;">`;
    }
    colgroup += `</colgroup>`;

    const subMinWidth = forPdf ? '' : 'min-width: 48px;';
    for (let i = startSmt; i <= endSmt; i++) {
        let isOdd = (i % 2 !== 0);
        let smtBg = isOdd ? "#1e3a8a" : "#0f2347";
        headerSmt += `<th colspan="3" class="text-center smt-header smt-col-${i}" style="background-color: ${smtBg} !important; color: #ffffff !important; font-weight: 700; border: 1px solid #475569 !important; font-size: ${forPdf ? '7.5pt' : '0.88rem'}; padding: ${forPdf ? '4px 2px' : '7px 4px'};">Semester ${i}</th>`;
        headerPKS += `<th class="text-center p-subcol" style="background-color: #1e40af !important; color: #ffffff !important; font-weight: 700; border: 1px solid #3b82f6 !important; font-size: ${forPdf ? '6.8pt' : '0.78rem'}; ${subMinWidth} padding: ${forPdf ? '3px 1px' : '5px 2px'};" title="Pengetahuan (Semester ${i})">P</th>
                      <th class="text-center k-subcol" style="background-color: #166534 !important; color: #ffffff !important; border: 1px solid #22c55e !important; font-weight: 700; font-size: ${forPdf ? '6.8pt' : '0.78rem'}; ${subMinWidth} padding: ${forPdf ? '3px 1px' : '5px 2px'};" title="Keterampilan (Semester ${i})">K</th>
                      <th class="text-center s-subcol" style="background-color: #9a3412 !important; color: #ffffff !important; border: 1px solid #f97316 !important; font-weight: 700; font-size: ${forPdf ? '6.8pt' : '0.78rem'}; ${subMinWidth} padding: ${forPdf ? '3px 1px' : '5px 2px'};" title="Sikap (Semester ${i})">S</th>`;
    }

    const tableClasses = forPdf
        ? 'tabel-dinamis'
        : 'table table-bordered table-hover text-center table-sm small tabel-dinamis align-middle mb-0';
    const stickyClass = forPdf ? 'col-mapel-pdf' : 'col-mapel-sticky';

    let html = `<table class="${tableClasses}" id="tblTranskripDinamis_${startSmt}${forPdf ? '_pdf' : ''}">
        ${forPdf ? colgroup : ''}
        <thead class="table-header-custom">
            <tr class="header-main-row">
                <th rowspan="2" class="align-middle ${stickyClass}" style="background-color: #0b1329 !important; color: #ffffff !important; border: 1px solid #334155 !important; font-weight: 700; font-size: ${forPdf ? '8pt' : '0.9rem'}; text-align: center !important;">Mata Pelajaran</th>
                ${headerSmt}
            </tr>
            <tr class="header-sub-row">
                ${headerPKS}
            </tr>
        </thead>
        <tbody>`;

    if (!data.transkrip || data.transkrip.length === 0) {
        html += `<tr><td colspan="${1 + totalSmtCols}" class="text-center text-muted py-4">Belum ada mata pelajaran yang memiliki nilai pada semester ini.</td></tr>`;
    } else {
        data.transkrip.forEach(r => {
            html += `<tr><td class="text-start fw-semibold ${stickyClass}">${escapeHTML(r.nama)}</td>`;
            for (let i = startSmt; i <= endSmt; i++) {
                const cell = (r.detail && r.detail[i]) ? r.detail[i] : { p: '-', k: '-', s: '-' };
                const pNum = parseFloat(String(cell.p ?? '').replace(',', '.'));
                const kNum = parseFloat(String(cell.k ?? '').replace(',', '.'));
                const pShow = (Number.isFinite(pNum) && pNum > 0) ? formatNilaiTampil(pNum) : '-';
                const kShow = (Number.isFinite(kNum) && kNum > 0) ? formatNilaiTampil(kNum) : '-';
                const sCode = String(cell.s ?? '').trim().toUpperCase().charAt(0);
                const sShow = ['A', 'B', 'C', 'D', 'E'].includes(sCode)
                    ? (forPdf ? sCode : formatSikapTampil(sCode))
                    : '-';
                html += `<td class="smt-col-${i}">${pShow}</td>
                         <td class="smt-col-${i}">${kShow}</td>
                         <td class="smt-col-${i}">${sShow}</td>`;
            }
            html += `</tr>`;
        });
    }

    const sums = data.summary;
    html += `</tbody>
        <tfoot class="table-light fw-bold text-primary">
            <tr class="tfoot-row-total">
                <td class="text-end fw-bold ${stickyClass}">TOTAL NILAI</td>`;
    for (let i = startSmt; i <= endSmt; i++) {
        html += `<td class="smt-col-${i}">${sums[i].p > 0 ? formatNilaiTampil(sums[i].p.toFixed(2)) : '-'}</td>
                 <td class="smt-col-${i}">${sums[i].k > 0 ? formatNilaiTampil(sums[i].k.toFixed(2)) : '-'}</td>
                 <td class="smt-col-${i}">-</td>`;
    }
    html += `</tr>
            <tr class="tfoot-row-rata">
                <td class="text-end fw-bold ${stickyClass}">RATA-RATA</td>`;
    for (let i = startSmt; i <= endSmt; i++) {
        const countP = sums[i].cp !== undefined ? sums[i].cp : sums[i].c;
        const countK = sums[i].ck !== undefined ? sums[i].ck : sums[i].c;
        let ap = countP > 0 ? (sums[i].p / countP).toFixed(2) : 0;
        let ak = countK > 0 ? (sums[i].k / countK).toFixed(2) : 0;
        html += `<td class="smt-col-${i}">${countP > 0 ? formatNilaiTampil(ap) : '-'}</td>
                 <td class="smt-col-${i}">${countK > 0 ? formatNilaiTampil(ak) : '-'}</td>
                 <td class="smt-col-${i}">-</td>`;
    }
    html += `</tr>
        </tfoot>
    </table>`;
    return html;
}

function getPaperSpecLeger_(paper) {
    switch (paper) {
        case 'f4':
            return { key: 'f4', format: [33.0, 21.5], label: 'F4 / Folio (33 x 21.5 cm)' };
        case 'a4':
            return { key: 'a4', format: 'a4', label: 'A4 (29.7 x 21.0 cm)' };
        case 'legal':
        default:
            return { key: 'legal', format: 'legal', label: 'Legal (35.6 x 21.6 cm)' };
    }
}

function loadLegerPrefs_() {
    const def = { paper: 'legal', signatureType: 'manual', tempat: '' };
    try {
        const raw = localStorage.getItem(LEGER_PREF_KEY_);
        if (!raw) return def;
        const p = JSON.parse(raw);
        return {
            paper: ['legal', 'f4', 'a4'].includes(p.paper) ? p.paper : 'legal',
            signatureType: p.signatureType === 'tte' ? 'tte' : 'manual',
            tempat: typeof p.tempat === 'string' ? p.tempat : ''
        };
    } catch (_) {
        return def;
    }
}

function saveLegerPrefs_(prefs) {
    try {
        const merged = Object.assign({}, loadLegerPrefs_(), prefs || {});
        localStorage.setItem(LEGER_PREF_KEY_, JSON.stringify(merged));
    } catch (_) { }
}

function buildSingleLegerPdfHTML_(siswaRow, dataForPdf, ctx) {
    const conf = ctx.conf || {};
    const imgInstansi = ctx.imgInstansi || '';
    const imgSekolah = ctx.imgSekolah || '';
    const tempatCetak = ctx.tempatCetak || '.....................';
    const tglCetak = ctx.tglCetak || '-';
    const signatureType = ctx.signatureType || 'manual';

    const nis = normLegerNis_(siswaRow && siswaRow[0]) || '-';
    const nisn = normLegerNis_(siswaRow && siswaRow[1]) || '-';
    const namaSiswa = String((siswaRow && siswaRow[2]) || 'Siswa').trim();
    const statusRaw = String((siswaRow && siswaRow[31]) || '').trim();
    const isAlumni = statusRaw.toLowerCase() === 'lulus';
    const ym = (siswaRow && siswaRow[32]) ? String(siswaRow[32]).match(/\b(19\d{2}|20\d{2})\b/) : null;
    const thnLulus = ym ? ym[1] : '';
    const klsInfo = isAlumni
        ? (thnLulus ? `Alumni (Lulus ${thnLulus})` : 'Alumni / Lulus')
        : (String((siswaRow && (siswaRow[52] || siswaRow[29])) || '-').trim() || '-');

    let maxSmt = 6;
    for (let i = 7; i <= 12; i++) {
        if (dataForPdf.summary && dataForPdf.summary[i] && dataForPdf.summary[i].c > 0) {
            maxSmt = 12;
            break;
        }
    }

    let tabelUtama = generateTableTranskripHTML(dataForPdf, 1, 6, true);
    if (maxSmt === 12) {
        tabelUtama += `<h6>Lanjutan: Semester 7 – 12</h6>` + generateTableTranskripHTML(dataForPdf, 7, 12, true);
    }

    const alamatSekolah = conf.alamat_sekolah ? escapeHTML(conf.alamat_sekolah).replace(/\n/g, '<br>') : '-';
    const namaKepsek = conf.nama_kepsek || '.....................................';
    const nipKepsek = conf.nip_kepsek ? 'NIP. ' + conf.nip_kepsek : 'NIP. -';

    let tteBlockHtml = `<br><br><br><br>`;
    if (signatureType === 'tte' && typeof buildVerificationUrlForSiswa_ === 'function' && typeof generateQRCodeArtifacts_ === 'function' && Array.isArray(siswaRow)) {
        const verif = buildVerificationUrlForSiswa_(siswaRow, { conf, tempatCetak, tglCetak, namaKepsek, nipKepsek });
        const qrArt = generateQRCodeArtifacts_(verif.url, 220, 66);
        if (qrArt && (qrArt.html || qrArt.dataUrl)) {
            tteBlockHtml = `
                <div style="margin: 3px auto 4px auto; text-align: center;">
                    <div style="display: inline-block; background: #ffffff; padding: 3px; border: 1px solid #ccc; border-radius: 4px; line-height: 0;">
                        ${qrArt.html || `<img src="${qrArt.dataUrl}" style="width: 66px; height: 66px; display: block; margin: 0 auto;" alt="QR TTE">`}
                    </div>
                    <div style="font-size: 6pt; color: #444; line-height: 1.15; margin-top: 2px;">
                        Ditandatangani secara elektronik (TTE)<br>
                        <b style="font-family: monospace; font-size: 6pt; color: #111;">${escapeHTML(verif.tteCode || '')}</b>
                    </div>
                </div>`;
        }
    }

    return `
        <div style="font-family: 'Arial', sans-serif; font-size: 8pt; color: #000; background: #fff; padding: 2px 6px; width: 100%; margin: 0; box-sizing: border-box;">
            <style>
                * { box-sizing: border-box !important; }
                .tabel-dinamis {
                    width: 100% !important;
                    max-width: 100% !important;
                    min-width: 0 !important;
                    border-collapse: collapse !important;
                    text-align: center;
                    font-size: 7.5pt !important;
                    margin: 6px 0 0 0 !important;
                    table-layout: fixed !important;
                }
                .tabel-dinamis th, .tabel-dinamis td {
                    border: 0.8px solid #000 !important;
                    padding: 3px 2px !important;
                    line-height: 1.2;
                    min-width: 0 !important;
                    box-sizing: border-box !important;
                    overflow: hidden !important;
                    vertical-align: middle !important;
                }
                .tabel-dinamis th { font-weight: bold; }
                .col-mapel-pdf {
                    width: 22% !important;
                    font-size: 7.5pt !important;
                    white-space: normal !important;
                    word-break: break-word !important;
                    overflow-wrap: break-word !important;
                    padding: 3px 6px !important;
                }
                .smt-header { font-size: 7.5pt !important; padding: 3px 1px !important; color: #ffffff !important; }
                .p-subcol, .k-subcol, .s-subcol { font-size: 7pt !important; padding: 2px 1px !important; color: #ffffff !important; }
                .text-start { text-align: left !important; padding-left: 6px !important; }
                .text-end { text-align: right !important; padding-right: 6px !important; }
                .tfoot-row-total td, .tfoot-row-rata td {
                    font-size: 7.2pt !important;
                    font-weight: bold;
                    background-color: #f1f5f9 !important;
                }
                h6 { margin: 8px 0 3px 0; font-size: 8.5pt; font-weight: bold; text-align: left; }
            </style>
            
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 4px; border: none;">
                <tr>
                    <td width="10%" align="center" style="border: none;">
                        ${imgInstansi ? `<img src="${imgInstansi}" style="width: 62px; height: 62px; object-fit: contain;">` : ''}
                    </td>
                    <td width="80%" style="text-align: center; line-height: 1.2; border: none;">
                        <div style="font-size:12pt; font-weight:bold; text-transform:uppercase; letter-spacing: 0.5px;">${escapeHTML(conf.nama_instansi || '')}</div>
                        ${conf.opd_dinas ? `<div style="font-size:11pt; font-weight:bold; text-transform:uppercase;">${escapeHTML(conf.opd_dinas)}</div>` : ''}
                        <div style="font-size:15pt; font-weight:bold; text-transform:uppercase; margin: 2px 0;">${escapeHTML(conf.nama_sekolah || '')}</div>
                        <div style="font-size:8.5pt;">${alamatSekolah}</div>
                        <div style="font-size:8pt; margin-top: 2px;">Telp: ${escapeHTML(conf.telp_sekolah || '-')} | Email: ${escapeHTML(conf.email_sekolah || '-')} | Web: ${escapeHTML(conf.web_sekolah || '-')}</div>
                    </td>
                    <td width="10%" align="center" style="border: none;">
                        ${imgSekolah ? `<img src="${imgSekolah}" style="width: 62px; height: 62px; object-fit: contain;">` : ''}
                    </td>
                </tr>
            </table>
            <div style="border-bottom: 3px double #000; margin: 3px 0 8px 0;"></div>
            
            <div style="text-align:center; font-weight:bold; margin:4px 0 8px 0; font-size:12pt;">TRANSKRIP NILAI KOMPREHENSIF</div>
            
            <table style="width:100%; margin-bottom:6px; font-size:8.5pt;">
                <tr>
                    <td width="13%">Nama Siswa</td><td width="42%">: <b style="text-transform: uppercase;">${escapeHTML(namaSiswa)}</b></td>
                    <td width="15%" style="text-align:right;">NIS / NISN</td><td width="30%">: <b>${escapeHTML(nis)} / ${escapeHTML(nisn)}</b></td>
                </tr>
                <tr>
                    <td>${isAlumni ? 'Status / Lulus' : 'Kelas / Status'}</td><td>: <b>${escapeHTML(klsInfo)}</b></td>
                    <td style="text-align:right;">Jenjang Semester</td><td>: <b>Semester 1 – ${maxSmt}</b></td>
                </tr>
            </table>
            
            ${tabelUtama}
            
            <table class="ttd-block" style="width: 100%; border: none; margin-top: 10px; page-break-inside: avoid;">
                <tr>
                    <td width="65%" style="border: none;"></td>
                    <td width="35%" style="border: none; text-align: center; font-size: 9pt;">
                        ${escapeHTML(tempatCetak)}, ${escapeHTML(tglCetak)}<br>
                        Kepala Sekolah,${tteBlockHtml}<br>
                        <b><u>${escapeHTML(namaKepsek)}</u></b><br>
                        ${escapeHTML(nipKepsek)}
                    </td>
                </tr>
            </table>
        </div>
    `;
}

function configurePdfPreviewModalForLeger_(titleText, subText, badgeText, infoItemsHtml, blobUrl, filename, pdfInstance) {
    $('#bukuIndukPreviewControls').addClass('d-none');
    $('#pdfPreviewTitle').text(titleText);
    $('#pdfPreviewSubTitle').text(subText);
    $('#pdfPreviewBadgeFormat').text(badgeText);
    $('#pdfPreviewFormatList').html(infoItemsHtml);
    $('#pdfPreviewFrame').attr('src', blobUrl);
    $('#btnOpenPdf').attr('href', blobUrl);
    $('#btnDownloadPdf').off('click').on('click', function () {
        pdfInstance.save(filename);
    });
    $('#mdlPdfPreview').modal('show');
}

async function cetakTranskrip() {
    const nis = normLegerNis_($('#tNis').val() || (currentTranskripData && currentTranskripData.nisKey));
    if (!nis) {
        showCoolAlert('Peringatan', 'Data NIS siswa tidak ditemukan.', 'warning');
        return;
    }

    promptCetak(async (tempatCetak, tglCetak) => {
        $('#loader').removeClass('hidden');
        $('#loaderText').text('Menyiapkan Pratinjau PDF...');

        let dataForPdf = currentTranskripData;
        const cachedKey = normLegerNis_(dataForPdf && (dataForPdf.nisKey || (dataForPdf.siswa && dataForPdf.siswa[0])));
        if (!dataForPdf || !isSameLegerNis_(cachedKey, nis)) {
            try {
                const raw = await callAPI('getTranskripData', { nis: nis });
                dataForPdf = prepareFilteredTranskripData(raw);
                if ((!dataForPdf.transkrip || dataForPdf.transkrip.length === 0) && !IS_DESKTOP) {
                    const fbRaw = await buildTranskripFallbackFromPerSmt_(nis);
                    if (fbRaw && fbRaw.transkrip && fbRaw.transkrip.length > 0) {
                        dataForPdf = prepareFilteredTranskripData({ siswa: raw && raw.siswa, transkrip: fbRaw.transkrip });
                    }
                }
                dataForPdf.nisKey = nis;
                currentTranskripData = dataForPdf;
            } catch (e) {
                $('#loader').addClass('hidden');
                showCoolAlert('Gagal', 'Gagal mengambil data transkrip untuk dicetak.', 'error');
                return;
            }
        }

        const siswaRow = await resolveSiswaRowForLeger_(nis, dataForPdf.siswa);
        dataForPdf.siswa = siswaRow;
        const namaSiswa = String(siswaRow[2] || $('#tNamaSiswa').text().split(' (')[0] || 'Siswa').trim();

        const conf = (typeof globalConf !== 'undefined' && globalConf) ? globalConf : {};
        const domInstansi = $('#headerLogoInstansi').attr('src') || $('#prevLogoInstansi').attr('src') || '';
        const domSekolah = $('#headerLogoSekolah').attr('src') || $('#prevLogoSekolah').attr('src') || '';
        const resolveLogo = (typeof resolveLogoBukuInduk_ === 'function')
            ? resolveLogoBukuInduk_
            : async (d) => d || '';
        const [imgInstansi, imgSekolah] = await Promise.all([
            resolveLogo(domInstansi, conf.logo_instansi),
            resolveLogo(domSekolah, conf.logo_sekolah)
        ]);

        const html = buildSingleLegerPdfHTML_(siswaRow, dataForPdf, {
            conf,
            imgInstansi,
            imgSekolah,
            tempatCetak,
            tglCetak,
            signatureType: 'manual'
        });

        const opt = {
            margin: [0.8, 0.8, 0.8, 0.8],
            filename: 'Transkrip_' + (namaSiswa || 'Siswa').trim().replace(/[/\\?%*:|"<>]/g, '_') + '.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, scrollX: 0, scrollY: 0, windowY: 0, logging: false },
            pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.ttd-block'] },
            jsPDF: { unit: 'cm', format: 'legal', orientation: 'landscape' }
        };
        setTimeout(() => {
            html2pdf().set(opt).from(html).toPdf().get('pdf').then(function (pdf) {
                const blobUrl = pdf.output('bloburl');
                configurePdfPreviewModalForLeger_(
                    'Pratinjau Transkrip Leger Siswa',
                    `${namaSiswa} (NIS: ${normLegerNis_(siswaRow[0]) || nis})`,
                    'Legal Landscape',
                    `<li><i class="bi bi-person text-primary me-2"></i><b>Siswa:</b> ${escapeHTML(namaSiswa)}</li>
                     <li><i class="bi bi-aspect-ratio text-primary me-2"></i><b>Kertas:</b> Legal (35.6 x 21.6 cm)</li>
                     <li><i class="bi bi-arrows-expand text-primary me-2"></i><b>Orientasi:</b> Landscape (Melebar)</li>
                     <li><i class="bi bi-check2-all text-success me-2"></i><b>Mapel Terisi:</b> ${(dataForPdf.transkrip || []).length} Mata Pelajaran</li>`,
                    blobUrl,
                    opt.filename,
                    pdf
                );
                $('#loader').addClass('hidden');
                $('#loaderText').text('Memuat Data...');
                try {
                    if (typeof window.catatLogAktivitasKlien_ === 'function') {
                        window.catatLogAktivitasKlien_('Cetak & Dokumen', 'Cetak Transkrip Leger', `${namaSiswa} (NIS: ${normLegerNis_(siswaRow[0]) || nis})`);
                    }
                } catch (_) {}
            }).catch(err => {
                $('#loader').addClass('hidden');
                showCoolAlert('Gagal', 'Gagal menyusun PDF Leger: ' + (err.message || err), 'error');
            });
        }, 250);
    });
}

// ==========================================
// CETAK KOLEKTIF LEGER NILAI (PER KELAS SISWA AKTIF / PER TAHUN LULUS ALUMNI)
// ==========================================
function promptCetakLegerKolektif_(targetInfo, callback) {
    const prefs = loadLegerPrefs_();
    const today = new Date().toISOString().split('T')[0];
    const activeModal = document.querySelector('.modal.show');

    Swal.fire({
        target: activeModal || document.body,
        title: 'Pengaturan Cetak Kolektif Leger Nilai',
        width: 580,
        html: `
            <div class="text-start" style="font-family: Arial, sans-serif; font-size: 0.9rem;">
                <div class="p-2 mb-3 rounded bg-light border small">
                    <div class="d-flex justify-content-between align-items-center">
                        <div>
                            <i class="bi bi-journal-text text-primary me-1"></i>
                            <b>${escapeHTML(targetInfo.label)}</b>
                        </div>
                        <span class="badge bg-primary px-2 py-1">${targetInfo.count} Siswa</span>
                    </div>
                    <div class="text-muted mt-1" style="font-size: 0.78rem;">
                        <i class="bi bi-sort-numeric-down me-1"></i>Urutan otomatis disusun berdasarkan <b>NIS terkecil ke terbesar</b> ke dalam <b>1 file PDF</b>.
                    </div>
                </div>

                <div class="mb-3">
                    <label class="small fw-bold mb-1 d-block text-dark">1. Ukuran Kertas (Landscape / Melebar):</label>
                    <select id="swal-leger-kol-paper" class="form-select form-select-sm">
                        <option value="legal" ${prefs.paper === 'legal' ? 'selected' : ''}>Legal (35.6 x 21.6 cm) — Disarankan Leger Nilai</option>
                        <option value="f4" ${prefs.paper === 'f4' ? 'selected' : ''}>F4 / Folio (33.0 x 21.5 cm)</option>
                        <option value="a4" ${prefs.paper === 'a4' ? 'selected' : ''}>A4 (29.7 x 21.0 cm)</option>
                    </select>
                </div>

                <label class="small fw-bold mb-2 d-block text-dark">2. Tanda Tangan Kepala Sekolah:</label>
                <div class="row g-2 mb-3">
                    <div class="col-6">
                        <label class="w-100 h-100 p-2 rounded border d-block" id="lblLegerKolTte" style="cursor:pointer; transition:0.15s;">
                            <div class="d-flex align-items-center gap-2 mb-1">
                                <input type="radio" name="swal-leger-kol-sig" value="tte" ${prefs.signatureType === 'tte' ? 'checked' : ''}>
                                <span class="fw-bold text-dark"><i class="bi bi-qr-code text-primary me-1"></i>TTE QR Code</span>
                            </div>
                            <div class="text-muted" style="font-size: 0.74rem; line-height: 1.3;">
                                QR Code verifikasi digital resmi Kepala Sekolah.
                            </div>
                        </label>
                    </div>
                    <div class="col-6">
                        <label class="w-100 h-100 p-2 rounded border d-block" id="lblLegerKolManual" style="cursor:pointer; transition:0.15s;">
                            <div class="d-flex align-items-center gap-2 mb-1">
                                <input type="radio" name="swal-leger-kol-sig" value="manual" ${prefs.signatureType !== 'tte' ? 'checked' : ''}>
                                <span class="fw-bold text-dark"><i class="bi bi-pen text-secondary me-1"></i>TTD Manual</span>
                            </div>
                            <div class="text-muted" style="font-size: 0.74rem; line-height: 1.3;">
                                Ruang tanda tangan basah tinta pulpen & stempel.
                            </div>
                        </label>
                    </div>
                </div>

                <div class="row g-2">
                    <div class="col-6">
                        <label class="small fw-bold mb-1">Tempat (Kota/Kab):</label>
                        <input id="swal-leger-kol-tempat" class="form-control form-control-sm" placeholder="Contoh: Tebo" value="${escapeHTML(prefs.tempat || '')}">
                    </div>
                    <div class="col-6">
                        <label class="small fw-bold mb-1">Tanggal Cetak:</label>
                        <input type="date" id="swal-leger-kol-tanggal" class="form-control form-control-sm" value="${today}">
                    </div>
                </div>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: '<i class="bi bi-file-earmark-pdf-fill me-1"></i> Mulai Cetak Kolektif & Unduh',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#2563eb',
        didOpen: () => {
            const container = document.querySelector('.swal2-container');
            if (container) container.style.setProperty('z-index', '99999', 'important');
            document.querySelectorAll('.modal').forEach(m => m.removeAttribute('tabindex'));
            const syncCards = () => {
                const sigVal = document.querySelector('input[name="swal-leger-kol-sig"]:checked')?.value || 'manual';
                const cTte = document.getElementById('lblLegerKolTte');
                const cMan = document.getElementById('lblLegerKolManual');
                if (cTte && cMan) {
                    cTte.style.borderColor = sigVal === 'tte' ? '#2563eb' : '#dee2e6';
                    cTte.style.backgroundColor = sigVal === 'tte' ? '#eff6ff' : '#ffffff';
                    cMan.style.borderColor = sigVal === 'manual' ? '#2563eb' : '#dee2e6';
                    cMan.style.backgroundColor = sigVal === 'manual' ? '#eff6ff' : '#ffffff';
                }
            };
            document.querySelectorAll('input[name="swal-leger-kol-sig"]').forEach(r => r.addEventListener('change', syncCards));
            syncCards();
        },
        willClose: () => {
            document.querySelectorAll('.modal').forEach(m => m.setAttribute('tabindex', '-1'));
        },
        preConfirm: () => {
            const paper = document.getElementById('swal-leger-kol-paper')?.value || 'legal';
            const signatureType = document.querySelector('input[name="swal-leger-kol-sig"]:checked')?.value || 'manual';
            const rawTempat = (document.getElementById('swal-leger-kol-tempat')?.value || '').trim();
            const tgl = document.getElementById('swal-leger-kol-tanggal')?.value || today;
            saveLegerPrefs_({ paper, signatureType, tempat: rawTempat });
            return {
                paper,
                signatureType,
                tempat: rawTempat || '.....................',
                tanggal: tgl
            };
        }
    }).then((res) => {
        if (res.isConfirmed && res.value) {
            const tglIndo = (typeof formatTglIndoJS === 'function')
                ? formatTglIndoJS(res.value.tanggal)
                : res.value.tanggal;
            callback(res.value.tempat, tglIndo, {
                paper: res.value.paper,
                signatureType: res.value.signatureType
            });
        }
    });
}

// Ambil nilai seluruh semester sekali jalan (batch) agar cetak 1 kelas / 1 angkatan alumni sangat cepat & bebas timeout
async function loadBatchLegerLookup_() {
    let mapelList = Array.isArray(globalMapel) && globalMapel.length ? globalMapel : await callAPI('getMapel');
    mapelList = Array.isArray(mapelList) ? mapelList : (mapelList && Array.isArray(mapelList.data) ? mapelList.data : []);
    globalMapel = mapelList;

    const smtSheets = await Promise.all(
        Array.from({ length: 12 }, (_, idx) => callAPI('getAllNilaiBySemester', { smt: idx + 1 }).catch(() => null))
    );

    const hasValidBatch = smtSheets.some(Array.isArray);
    if (!hasValidBatch) return null;

    // Indeks: exactMap[smt][nisNorm][mapelLow] = row, dan numMap[smt][nisStrippedZero][mapelLow] = row
    const exactMap = {};
    const numMap = {};
    for (let s = 1; s <= 12; s++) {
        exactMap[s] = {};
        numMap[s] = {};
        const rows = smtSheets[s - 1];
        if (!Array.isArray(rows) || rows.length <= 1) continue;
        for (let rIdx = 1; rIdx < rows.length; rIdx++) {
            const r = rows[rIdx];
            if (!Array.isArray(r)) continue;
            const nKey = normLegerNis_(r[0]);
            const mKey = normLegerNis_(r[1]).toLowerCase();
            if (!nKey || !mKey) continue;
            if (!exactMap[s][nKey]) exactMap[s][nKey] = {};
            exactMap[s][nKey][mKey] = r;
            if (/^\d+$/.test(nKey)) {
                const stripped = nKey.replace(/^0+/, '') || '0';
                if (!numMap[s][stripped]) numMap[s][stripped] = {};
                numMap[s][stripped][mKey] = r;
            }
        }
    }

    return {
        buildForNis(nisRaw) {
            const nKey = normLegerNis_(nisRaw);
            const nNum = /^\d+$/.test(nKey) ? (nKey.replace(/^0+/, '') || '0') : '';
            const transkrip = [];
            mapelList.forEach(m => {
                const idVal = Array.isArray(m) ? m[0] : (m && m.id);
                const nmVal = Array.isArray(m) ? m[1] : (m && (m.nm || m.nama));
                const mKey = normLegerNis_(idVal).toLowerCase();
                if (!mKey && !nmVal) return;
                const detail = {};
                for (let s = 1; s <= 12; s++) {
                    const hit = (exactMap[s][nKey] && exactMap[s][nKey][mKey])
                        || (nNum && numMap[s][nNum] && numMap[s][nNum][mKey])
                        || null;
                    if (hit) {
                        const p = parseFloat(String(hit[2] || '').replace(',', '.')) || 0;
                        const k = parseFloat(String(hit[3] || '').replace(',', '.')) || 0;
                        const sk = hit[4] || '-';
                        detail[s] = { p, k, s: sk };
                    } else {
                        detail[s] = { p: '-', k: '-', s: '-' };
                    }
                }
                transkrip.push({ id: idVal, nama: nmVal, detail });
            });
            return prepareFilteredTranskripData({ transkrip });
        }
    };
}

async function prosesCetakLegerKolektif_(targetStudents, targetInfo, tempatCetak, tglCetak, cfg) {
    if (!targetStudents || !targetStudents.length) {
        Swal.fire('Data Kosong', 'Tidak ada siswa yang dapat dicetak.', 'warning');
        return;
    }

    const conf = (typeof globalConf !== 'undefined' && globalConf) ? globalConf : {};
    const domInstansi = $('#headerLogoInstansi').attr('src') || $('#prevLogoInstansi').attr('src') || '';
    const domSekolah = $('#headerLogoSekolah').attr('src') || $('#prevLogoSekolah').attr('src') || '';
    const resolveLogo = (typeof resolveLogoBukuInduk_ === 'function')
        ? resolveLogoBukuInduk_
        : async (d) => d || '';
    const [imgInstansi, imgSekolah] = await Promise.all([
        resolveLogo(domInstansi, conf.logo_instansi),
        resolveLogo(domSekolah, conf.logo_sekolah)
    ]);

    const spec = getPaperSpecLeger_(cfg.paper);
    const safeLabel = String(targetInfo.label || 'Kolektif').replace(/[/\\?%*:|"<>]/g, '_').replace(/\s+/g, '_');
    const filename = `Leger_Nilai_Kolektif_${safeLabel}.pdf`;

    const opt = {
        margin: [0.7, 0.8, 0.7, 0.8],
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, scrollX: 0, scrollY: 0, windowY: 0, useCORS: true, logging: false },
        jsPDF: { unit: 'cm', format: spec.format, orientation: 'landscape' }
    };

    let isCancelled = false;

    Swal.fire({
        title: 'Menyusun PDF Leger Nilai Kolektif',
        html: `
            <div class="text-start mb-2" style="font-family: Arial, sans-serif; font-size: 0.88rem;">
                <div class="d-flex justify-content-between mb-1">
                    <span class="text-muted" id="swal-legkol-ptext">Mengambil rekap nilai seluruh semester...</span>
                    <span class="fw-bold text-primary" id="swal-legkol-ppct">0%</span>
                </div>
                <div class="progress mb-3" style="height: 18px;">
                    <div id="swal-legkol-pbar" class="progress-bar progress-bar-striped progress-bar-animated bg-primary" role="progressbar" style="width: 0%;"></div>
                </div>
                <div class="p-2 rounded bg-light border small text-muted" id="swal-legkol-detail" style="min-height: 48px; line-height: 1.4;">
                    Mempersiapkan data leger ${targetStudents.length} siswa...
                </div>
            </div>
        `,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        showCancelButton: true,
        cancelButtonText: '<i class="bi bi-x-circle me-1"></i> Batalkan Proses',
        cancelButtonColor: '#dc3545',
        didOpen: () => {
            const container = document.querySelector('.swal2-container');
            if (container) container.style.setProperty('z-index', '99999', 'important');
        }
    }).then((res) => {
        if (res.dismiss === Swal.DismissReason.cancel) isCancelled = true;
    });

    try {
        const batchLookup = await loadBatchLegerLookup_();
        if (isCancelled) return;

        let pdf = null;
        let pageSize = null;
        const total = targetStudents.length;

        for (let i = 0; i < total; i++) {
            if (isCancelled) return;

            const s = targetStudents[i];
            const nisClean = normLegerNis_(s[0]) || normLegerNis_(s[1]) || '-';
            const namaClean = String(s[2] || 'Siswa').trim();
            const pct = Math.round((i / total) * 100);

            $('#swal-legkol-ppct').text(`${pct}%`);
            $('#swal-legkol-pbar').css('width', `${pct}%`);
            $('#swal-legkol-ptext').text(`Menyusun Leger ${i + 1} dari ${total} siswa...`);
            $('#swal-legkol-detail').html(`
                <div><i class="bi bi-person-fill text-primary me-1"></i><b>${escapeHTML(namaClean)}</b></div>
                <div class="text-muted" style="font-size: 0.76rem;">NIS: ${escapeHTML(nisClean)} &bull; Lembar ${i + 1} dari ${total}</div>
            `);

            let dataForPdf = null;
            if (batchLookup) {
                dataForPdf = batchLookup.buildForNis(nisClean);
            } else {
                const raw = await callAPI('getTranskripData', { nis: nisClean });
                dataForPdf = prepareFilteredTranskripData(raw);
            }
            dataForPdf.siswa = s;

            const html = buildSingleLegerPdfHTML_(s, dataForPdf, {
                conf,
                imgInstansi,
                imgSekolah,
                tempatCetak,
                tglCetak,
                signatureType: cfg.signatureType
            });

            // Render proporsional tanpa melar (1 siswa = 1 lembar utuh)
            if (i === 0) {
                const initWorker = html2pdf().set(opt).from('<div style="width:1px;height:1px;"></div>');
                pageSize = await initWorker.get('pageSize');
                pdf = await initWorker.toPdf().get('pdf');
            } else {
                pdf.addPage();
            }

            const canvas = await html2pdf().set(opt).from(html).toCanvas().get('canvas');
            const innerW = pageSize.inner.width;
            const innerH = pageSize.inner.height;
            let drawW = innerW;
            let drawH = (canvas.width > 0) ? ((canvas.height * innerW) / canvas.width) : innerH;
            let offsetX = opt.margin[1];

            if (drawH > innerH && drawH > 0) {
                const fitScale = innerH / drawH;
                drawW = innerW * fitScale;
                drawH = innerH;
                offsetX = opt.margin[1] + ((innerW - drawW) / 2);
            }

            const imgData = canvas.toDataURL('image/jpeg', 0.96);
            pdf.addImage(imgData, 'JPEG', offsetX, opt.margin[0], drawW, drawH);

            try { canvas.width = 1; canvas.height = 1; } catch (_) { }
            await new Promise(r => setTimeout(r, 20));
        }

        if (isCancelled) return;

        $('#swal-legkol-ppct').text('100%');
        $('#swal-legkol-pbar').css('width', '100%');
        $('#swal-legkol-ptext').text('Menyimpan berkas PDF...');
        $('#swal-legkol-detail').html('<i class="bi bi-check-circle-fill text-success me-1"></i>Semua lembar Leger selesai disusun. Mengunduh file PDF...');

        await new Promise(r => setTimeout(r, 200));

        pdf.save(opt.filename);
        const blobUrl = pdf.output('bloburl');
        try {
            if (typeof window.catatLogAktivitasKlien_ === 'function') {
                window.catatLogAktivitasKlien_('Cetak & Dokumen', 'Cetak Kolektif Leger Nilai', `${targetInfo.label} (${total} lembar)`);
            }
        } catch (_) {}

        Swal.fire({
            title: 'Cetak Leger Kolektif Selesai!',
            html: `
                <div class="text-start" style="font-size: 0.9rem;">
                    <div class="alert alert-success py-2 px-3 mb-3">
                        <i class="bi bi-check-circle-fill me-1"></i>
                        File PDF <b>${escapeHTML(opt.filename)}</b> berhasil diunduh.
                    </div>
                    <ul class="list-unstyled mb-0 small text-secondary">
                        <li><i class="bi bi-collection text-primary me-2"></i><b>Target:</b> ${escapeHTML(targetInfo.label)}</li>
                        <li><i class="bi bi-people text-primary me-2"></i><b>Total Siswa:</b> ${total} lembar</li>
                        <li><i class="bi bi-sort-numeric-down text-success me-2"></i><b>Urutan:</b> Sesuai NIS (Kecil ke Besar)</li>
                        <li><i class="bi bi-file-earmark-text text-primary me-2"></i><b>Format:</b> ${escapeHTML(spec.label)} Landscape</li>
                    </ul>
                </div>
            `,
            icon: 'success',
            showCancelButton: true,
            confirmButtonText: '<i class="bi bi-box-arrow-up-right me-1"></i> Buka Pratinjau PDF',
            cancelButtonText: 'Selesai / Tutup',
            confirmButtonColor: '#2563eb'
        }).then((result) => {
            if (result.isConfirmed) {
                configurePdfPreviewModalForLeger_(
                    'Pratinjau Kolektif Leger Nilai',
                    `${targetInfo.label} — ${total} Siswa (${spec.label})`,
                    `${cfg.paper.toUpperCase()} Landscape`,
                    `<li><i class="bi bi-collection text-primary me-2"></i><b>Data:</b> ${escapeHTML(targetInfo.label)}</li>
                     <li><i class="bi bi-people text-primary me-2"></i><b>Jumlah:</b> ${total} Siswa</li>
                     <li><i class="bi bi-sort-numeric-down text-success me-2"></i><b>Urutan:</b> Berurutan NIS (Kecil ke Besar)</li>
                     <li><i class="bi bi-aspect-ratio text-primary me-2"></i><b>Kertas:</b> ${escapeHTML(spec.label)}</li>`,
                    blobUrl,
                    opt.filename,
                    pdf
                );
            }
        });
    } catch (err) {
        console.error('[Leger Kolektif] Error membuat PDF:', err);
        Swal.fire('Gagal Membuat PDF', 'Terjadi kendala saat menyusun PDF Leger kolektif: ' + (err.message || err), 'error');
    }
}

window.cetakLegerKolektif = async function (tipe) {
    const extractYr = (v) => {
        if (!v) return '';
        const m = String(v).match(/\b(19\d{2}|20\d{2})\b/);
        return m ? m[1] : String(v).substring(0, 4);
    };
    const normRow = (typeof normalizeSiswaRowBI_ === 'function')
        ? normalizeSiswaRowBI_
        : (r => r);

    if (tipe === 'alumni') {
        let years = [];
        $('#filterUnifiedLegerAlumniTahun option').each(function () {
            const v = String($(this).val() || '').trim();
            if (v && !years.includes(v)) years.push(v);
        });

        if (!years.length && typeof callAPI === 'function') {
            try {
                const resTahun = await callAPI('getTahunAlumni');
                const rawYears = Array.isArray(resTahun) ? resTahun : (resTahun && resTahun.data ? resTahun.data : []);
                years = rawYears.map(y => String(y).trim()).filter(Boolean);
            } catch (_) { }
        }

        if (!years.length && typeof unifiedSiswaData !== 'undefined' && Array.isArray(unifiedSiswaData)) {
            years = [...new Set(unifiedSiswaData.map(normRow).filter(r => String(r[31] || '').trim().toLowerCase() === 'lulus').map(r => extractYr(r[32])).filter(Boolean))].sort().reverse();
        }

        if (!years.length) {
            Swal.fire('Data Tahun Kosong', 'Tidak ditemukan data tahun kelulusan alumni.', 'warning');
            return;
        }

        const currentSelectedYear = String($('#filterUnifiedLegerAlumniTahun').val() || '').trim();
        let optionsHtml = '<option value="">-- Pilih Tahun Kelulusan --</option>';
        years.forEach(y => {
            const isSel = (currentSelectedYear && currentSelectedYear === y) ? 'selected' : '';
            optionsHtml += `<option value="${escapeHTML(y)}" ${isSel}>Tahun Lulus ${escapeHTML(y)}</option>`;
        });

        const activeModal = document.querySelector('.modal.show');
        const selRes = await Swal.fire({
            target: activeModal || document.body,
            title: 'Pilih Tahun Kelulusan Alumni',
            html: `
                <div class="text-start" style="font-family: Arial, sans-serif; font-size: 0.9rem;">
                    <p class="text-muted small mb-2">Pilih tahun kelulusan alumni untuk mencetak Leger Nilai seluruh siswa pada angkatan tersebut:</p>
                    <select id="swal-leger-kolektif-tahun" class="form-select form-select-sm border-primary">
                        ${optionsHtml}
                    </select>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Lanjutkan <i class="bi bi-arrow-right ms-1"></i>',
            cancelButtonText: 'Batal',
            confirmButtonColor: '#2563eb',
            preConfirm: () => {
                const val = document.getElementById('swal-leger-kolektif-tahun')?.value;
                if (!val) {
                    Swal.showValidationMessage('Silakan pilih salah satu tahun kelulusan!');
                    return false;
                }
                return val;
            }
        });

        if (!selRes.isConfirmed || !selRes.value) return;
        const selectedYear = selRes.value;

        $('#loader').removeClass('hidden');
        $('#loaderText').text(`Memuat data alumni tahun ${selectedYear}...`);
        let alumniRows = [];
        try {
            if (typeof callAPI === 'function') {
                const resData = await callAPI('getAlumniByTahun', { tahun: selectedYear });
                if (resData && resData.status === 'success' && Array.isArray(resData.data)) {
                    alumniRows = resData.data;
                }
            }
        } catch (_) { } finally {
            $('#loader').addClass('hidden');
        }

        if (!alumniRows.length) {
            const pool = (typeof unifiedSiswaData !== 'undefined' && unifiedSiswaData.length)
                ? unifiedSiswaData
                : (typeof globalSiswa !== 'undefined' ? globalSiswa : []);
            alumniRows = pool.map(normRow).filter(r => {
                const isLulus = String(r[31] || '').trim().toLowerCase() === 'lulus';
                return isLulus && extractYr(r[32]) === String(selectedYear);
            });
        }

        if (!alumniRows.length) {
            Swal.fire('Data Kosong', `Tidak ditemukan data alumni untuk tahun kelulusan ${selectedYear}.`, 'warning');
            return;
        }

        const targetStudents = alumniRows.map(normRow).sort((a, b) =>
            String(a[0] || '').localeCompare(String(b[0] || ''), undefined, { numeric: true })
        );

        const targetInfo = {
            tipe: 'alumni',
            label: `Alumni Tahun ${selectedYear}`,
            count: targetStudents.length,
            targetKey: selectedYear
        };

        promptCetakLegerKolektif_(targetInfo, (tempatCetak, tglCetak, cfg) => {
            prosesCetakLegerKolektif_(targetStudents, targetInfo, tempatCetak, tglCetak, cfg);
        });
    } else {
        let source = (typeof unifiedSiswaData !== 'undefined' && Array.isArray(unifiedSiswaData) && unifiedSiswaData.length)
            ? unifiedSiswaData
            : (typeof globalSiswa !== 'undefined' && Array.isArray(globalSiswa) && globalSiswa.length)
                ? globalSiswa
                : [];

        if (!source.length && typeof callAPI === 'function') {
            $('#loader').removeClass('hidden');
            $('#loaderText').text('Memuat data siswa aktif...');
            try {
                const res = await callAPI('getStudents');
                if (res && res.status === 'success' && Array.isArray(res.data)) {
                    source = res.data;
                }
            } catch (_) { } finally {
                $('#loader').addClass('hidden');
            }
        }

        const activeStudents = source.map(normRow).filter(r => String(r[31] || '').trim().toLowerCase() === 'aktif');
        if (!activeStudents.length) {
            Swal.fire('Data Siswa Kosong', 'Tidak ditemukan data siswa berstatus Aktif.', 'warning');
            return;
        }

        let classes = [];
        $('#filterUnifiedLegerAktifKelas option').each(function () {
            const v = String($(this).val() || '').trim();
            if (v && !classes.includes(v)) classes.push(v);
        });
        if (!classes.length) {
            classes = [...new Set(activeStudents.map(r => String(r[52] || r[29] || '').trim()).filter(Boolean))].sort();
        }
        if (!classes.length) {
            Swal.fire('Data Kelas Kosong', 'Tidak ada data kelas yang dapat dipilih.', 'warning');
            return;
        }

        const currentSelectedClass = String($('#filterUnifiedLegerAktifKelas').val() || '').trim();
        let optionsHtml = '<option value="">-- Pilih Kelas --</option>';
        classes.forEach(k => {
            const isSel = (currentSelectedClass && currentSelectedClass === k) ? 'selected' : '';
            const countInClass = activeStudents.filter(r => String(r[52] || r[29] || '').trim() === k).length;
            optionsHtml += `<option value="${escapeHTML(k)}" ${isSel}>Kelas ${escapeHTML(k)} (${countInClass} Siswa)</option>`;
        });

        const activeModal = document.querySelector('.modal.show');
        const selRes = await Swal.fire({
            target: activeModal || document.body,
            title: 'Pilih Kelas Siswa Aktif',
            html: `
                <div class="text-start" style="font-family: Arial, sans-serif; font-size: 0.9rem;">
                    <p class="text-muted small mb-2">Pilih rombongan belajar (kelas) siswa aktif untuk mencetak seluruh lembar Leger Nilai dalam satu file PDF:</p>
                    <select id="swal-leger-kolektif-kelas" class="form-select form-select-sm border-primary">
                        ${optionsHtml}
                    </select>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Lanjutkan <i class="bi bi-arrow-right ms-1"></i>',
            cancelButtonText: 'Batal',
            confirmButtonColor: '#2563eb',
            preConfirm: () => {
                const val = document.getElementById('swal-leger-kolektif-kelas')?.value;
                if (!val) {
                    Swal.showValidationMessage('Silakan pilih salah satu kelas!');
                    return false;
                }
                return val;
            }
        });

        if (!selRes.isConfirmed || !selRes.value) return;
        const selectedClass = selRes.value;

        const targetStudents = activeStudents
            .filter(r => String(r[52] || r[29] || '').trim() === selectedClass)
            .sort((a, b) => String(a[0] || '').localeCompare(String(b[0] || ''), undefined, { numeric: true }));

        if (!targetStudents.length) {
            Swal.fire('Data Kosong', `Tidak ditemukan siswa aktif di kelas ${selectedClass}.`, 'warning');
            return;
        }

        const targetInfo = {
            tipe: 'aktif',
            label: `Kelas ${selectedClass}`,
            count: targetStudents.length,
            targetKey: selectedClass
        };

        promptCetakLegerKolektif_(targetInfo, (tempatCetak, tglCetak, cfg) => {
            prosesCetakLegerKolektif_(targetStudents, targetInfo, tempatCetak, tglCetak, cfg);
        });
    }
};

function loadMapel() {
    $('#tbodyMapel').html('<tr><td colspan="3" class="text-center py-4 text-muted"><div class="spinner-border spinner-border-sm text-primary me-2"></div> Memuat data mata pelajaran...</td></tr>');
    return callAPI('getMapel').then(d => {
        const list = Array.isArray(d) ? d : (d && Array.isArray(d.data) ? d.data : []);
        globalMapel = list;
        renderMapelTable(list);
    }).catch(err => {
        console.error('[Mapel] Gagal memuat mapel:', err);
        $('#tbodyMapel').html(`<tr><td colspan="3" class="text-center text-danger py-4">Gagal memuat mata pelajaran: ${escapeHTML(err.message || err)}</td></tr>`);
    });
}

function renderMapelTable(d) {
    if ($.fn.DataTable.isDataTable('#tblMapel')) {
        $('#tblMapel').DataTable().clear().destroy();
    }
    const tb = $('#tbodyMapel').empty();
    const list = Array.isArray(d) ? d : (d && Array.isArray(d.data) ? d.data : []);

    if (list.length === 0) {
        tb.html('<tr><td colspan="3" class="text-center text-muted py-4">Belum ada data mata pelajaran. Silakan klik tombol "Tambah Mapel" atau "Import Excel" di atas.</td></tr>');
        return;
    }

    list.forEach(m => {
        const idVal = Array.isArray(m) ? m[0] : (m.id || '');
        const nmVal = Array.isArray(m) ? m[1] : (m.nm || m.nama || '');
        if (!idVal && !nmVal) return;

        const safeId = escapeHTML(String(idVal));
        const safeNm = escapeHTML(String(nmVal));
        const escIdAttr = String(idVal).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        const escNmAttr = String(nmVal).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

        tb.append(`<tr>
            <td class="fw-bold">${safeId}</td>
            <td>${safeNm}</td>
            <td>
                <button type="button" class="btn btn-sm btn-warning me-1 shadow-sm" onclick="editMapel('${escIdAttr}','${escNmAttr}')" title="Edit Mapel"><i class="bi bi-pencil"></i></button>
                <button type="button" class="btn btn-sm btn-danger shadow-sm" onclick="delMapel('${escIdAttr}')" title="Hapus Mapel"><i class="bi bi-trash"></i></button>
            </td>
        </tr>`);
    });

    $('#tblMapel').DataTable({
        pageLength: 25,
        language: {
            search: 'Cari:',
            lengthMenu: '_MENU_ data',
            info: '_START_-_END_ dari _TOTAL_',
            emptyTable: 'Data Kosong'
        }
    });
}

function editMapel(id, nm) { $('#oldIdMapel').val(id); $('#idMapel').val(id); $('#nmMapel').val(nm); $('#mdlMapel').modal('show'); }
function modalMapel() { $('#formMapel')[0].reset(); $('#oldIdMapel').val(''); $('#lblModalMapel').text('Tambah Mapel'); $('#mdlMapel').modal('show'); }

function showImportMapelModal() {
    $('#fileImportMapel').val('');
    $('#mdlImportMapel').modal('show');
}

function downloadTemplateMapel() {
    downloadTemplate('mapel');
}

function prosesImportMapel() {
    const file = $('#fileImportMapel')[0].files[0];
    if (!file) return showCoolAlert('Gagal', 'Pilih file Excel terlebih dahulu', 'error');
    
    $('#mdlImportMapel').modal('hide');
    $('#loader').removeClass('hidden');
    
    const fileName = (file.name || '').toLowerCase();
    const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');

    const cleanCsvCell = (val) => {
        let s = String(val === undefined || val === null ? '' : val).trim();
        if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r') || s.includes(';')) {
            return '"' + s.replace(/"/g, '""') + '"';
        }
        return s;
    };

    const parseMapelCsvRows = (csvText) => {
        const lines = String(csvText || '').split(/\r?\n/).filter(l => l.trim() !== '');
        if (!lines.length) return [];
        const delim = ((lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length) ? ';' : ',';
        const parseLine = (line) => {
            const out = [];
            let cur = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (ch === '"') {
                    if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
                    else { inQuotes = !inQuotes; }
                } else if (ch === delim && !inQuotes) {
                    out.push(cur.trim());
                    cur = '';
                } else {
                    cur += ch;
                }
            }
            out.push(cur.trim());
            return out.map(c => c.replace(/^"|"$/g, '').trim());
        };
        const items = [];
        lines.forEach((line, idx) => {
            const cols = parseLine(line);
            if (cols.length < 2) return;
            const id = String(cols[0] || '').trim();
            const nm = String(cols[1] || '').trim();
            if (!id || !nm) return;
            const low = id.toLowerCase();
            if (idx === 0 && (low === 'id' || low === 'id mapel' || low.startsWith('id mapel') || low === 'id_mapel' || low === 'kode' || low === 'kode mapel' || low === 'mata pelajaran' || low === 'mapel')) {
                return;
            }
            items.push([id, nm]);
        });
        return items;
    };

    const fallbackImportMapelOnline = async (csvData) => {
        const newItems = parseMapelCsvRows(csvData);
        if (!newItems.length) {
            throw new Error('Tidak ada data mata pelajaran valid untuk diimport.');
        }
        const existingList = await callAPI('getMapel').catch(() => globalMapel || []);
        const mapById = new Map();
        (Array.isArray(existingList) ? existingList : []).forEach(m => {
            const id = String(Array.isArray(m) ? m[0] : (m && m.id) || '').trim();
            const nm = String(Array.isArray(m) ? m[1] : (m && (m.nm || m.nama)) || '').trim();
            if (id && nm) mapById.set(id, nm);
        });
        const existingIdsBefore = new Set(mapById.keys());
        newItems.forEach(([id, nm]) => mapById.set(id, nm));

        const mergedRows = Array.from(mapById.entries()).map(([id, nm]) => [id, nm]);
        const bulkRes = await callAPI('bulkUploadMapel', { rows: mergedRows });
        if (bulkRes && bulkRes.status === 'success') {
            return { status: 'success', message: `Berhasil mengimport ${newItems.length} mata pelajaran.` };
        }
        // Fallback terakhir: simpan satu per satu via saveMapel jika bulkUploadMapel juga belum tersedia
        let saved = 0;
        for (const [id, nm] of newItems) {
            const oldId = existingIdsBefore.has(id) ? id : '';
            const r = await callAPI('saveMapel', { id, nm, old: oldId });
            if (r && r.status === 'success') {
                saved++;
                existingIdsBefore.add(id);
            }
        }
        if (saved > 0) {
            return { status: 'success', message: `Berhasil mengimport ${saved} mata pelajaran.` };
        }
        throw new Error((bulkRes && bulkRes.message) || 'Gagal mengimport mata pelajaran.');
    };

    const handleImport = (csvData) => {
        callAPI('importMapelBulk', { csvData: csvData }).then(async res => {
            if (res && res.status === 'error' && /tidak dikenali/i.test(String(res.message || ''))) {
                try {
                    res = await fallbackImportMapelOnline(csvData);
                } catch (fbErr) {
                    res = { status: 'error', message: fbErr.message || res.message };
                }
            }
            $('#loader').addClass('hidden');
            if (res && res.status === 'success') {
                showCoolAlert('Berhasil', res.message, 'success');
                loadMapel();
            } else {
                showCoolAlert('Gagal', (res && res.message) || 'Gagal mengimport mata pelajaran.', 'error');
            }
        }).catch(err => {
            $('#loader').addClass('hidden');
            showCoolAlert('Gagal', (err && err.message) || 'Gagal memproses file', 'error');
        });
    };

    if (isExcel) {
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const workbook = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
                if (!rows || rows.length < 2) {
                    $('#loader').addClass('hidden');
                    return showCoolAlert('Gagal', 'File Excel kosong atau tidak memiliki data mata pelajaran!', 'error');
                }
                const validRows = rows.filter(r => r && r.length > 0 && r.some(c => String(c).trim() !== ''));
                const csvData = validRows.map(r => r.map(cleanCsvCell).join(',')).join('\r\n');
                handleImport(csvData);
            } catch (err) {
                $('#loader').addClass('hidden');
                showCoolAlert('Gagal', 'Gagal membaca file Excel: ' + err.message, 'error');
            }
        };
        reader.readAsArrayBuffer(file);
    } else {
        const reader = new FileReader();
        reader.onload = function(e) {
            handleImport(e.target.result);
        };
        reader.readAsText(file);
    }
}

function delMapel(id) {
    Swal.fire({ title: 'Hapus Mapel?', text: "Yakin?", icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33' }).then(r => {
        if (r.isConfirmed) callAPI('deleteMapel', { id: id }).then(loadMapel);
    });
}

function saveMapel(e) {
    e.preventDefault();
    $('#loader').removeClass('hidden');
    callAPI('saveMapel', { id: $('#idMapel').val(), nm: $('#nmMapel').val(), old: $('#oldIdMapel').val() }).then(r => {
        $('#loader').addClass('hidden');
        if (r.status == 'success') {
            $('#mdlMapel').modal('hide');
            showCoolAlert('Berhasil', 'Mapel Tersimpan', 'success');
            loadMapel();
        } else showCoolAlert('Gagal', r.message, 'error');
    });
}

function importNilai(inpt) {
    if (!inpt.files || !inpt.files[0]) return;
    const file = inpt.files[0];
    const fileName = (file.name || '').toLowerCase();
    const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');

    if (isExcel) {
        const r = new FileReader();
        r.onload = e => {
            try {
                const workbook = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const csvData = XLSX.utils.sheet_to_csv(worksheet);
                $('#loader').removeClass('hidden');
                callAPI('importNilaiBulk', { csvData: csvData, smt: curSmt }).then(res => {
                    $('#loader').addClass('hidden');
                    showCoolAlert(res.status, res.message, res.status);
                    if ($('#selSiswa').val()) $('#selSiswa').change();
                });
            } catch (err) {
                showCoolAlert('Gagal', 'Format Excel tidak valid: ' + err.message, 'error');
            }
        };
        r.readAsArrayBuffer(file);
    } else {
        const r = new FileReader();
        r.onload = e => {
            $('#loader').removeClass('hidden');
            callAPI('importNilaiBulk', { csvData: e.target.result, smt: curSmt }).then(res => {
                $('#loader').addClass('hidden');
                showCoolAlert(res.status, res.message, res.status);
                if ($('#selSiswa').val()) $('#selSiswa').change();
            });
        };
        r.readAsText(file);
    }
}

function exportTranskrip() {
    const nis = $('#selSiswa').val();
    if (!nis) { showCoolAlert('Pilih Siswa', '', 'warning'); return; }
    const nama = $('#selSiswa option:selected').text().split(" - ")[1];

    // PERBAIKAN BUG A: Cari data siswa di memori untuk mendapatkan NISN
    const s = globalSiswa.find(x => x[0] == nis);
    const nisn = s ? s[1] : '-';

    $('#loader').removeClass('hidden');
    callAPI('exportTranskripNilai', { nis: nis, nisn: nisn, nama: nama }).then(res => {
        $('#loader').addClass('hidden');
        const blob = new Blob([res.csv], { type: 'text/csv' });
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = res.filename;
        link.click();
    });
}

// 1. Eksekusi Analisis Nilai
function mintaAnalisisAI() {
    const nis = normLegerNis_($('#tNis').val() || (currentTranskripData && currentTranskripData.nisKey));
    const namaSiswa = $('#tNamaSiswa').text().split(' (')[0];

    $('#boxAnalisisAI').removeClass('hidden');
    $('#hasilAnalisisAI').html('<div class="spinner-border spinner-border-sm text-primary"></div> AI sedang membaca dan menganalisis nilai...');

    // Gunakan cache transkrip aktif bila cocok agar Alumni juga teranalisis utuh
    const cachedKey = normLegerNis_(currentTranskripData && (currentTranskripData.nisKey || (currentTranskripData.siswa && currentTranskripData.siswa[0])));
    const getFilteredPromise = (currentTranskripData && isSameLegerNis_(cachedKey, nis) && Array.isArray(currentTranskripData.transkrip))
        ? Promise.resolve(currentTranskripData)
        : callAPI('getTranskripData', { nis: nis }).then(rawData => prepareFilteredTranskripData(rawData));

    getFilteredPromise.then(filtered => {
        callAPI('analyzeNilai', { nama: namaSiswa, transkrip: filtered.transkrip }).then(res => {
            if (res && res.status === 'success') {
                const safeText = escapeHTML(String(res.hasilAI || ''));
                const htmlText = safeText.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
                $('#hasilAnalisisAI').html(htmlText);
            } else {
                $('#hasilAnalisisAI').text('Gagal memproses AI: ' + ((res && res.message) || 'Tidak diketahui'));
            }
        });
    });
}

function bukaModalNilai(nis, nama) {
    const cleanNis = normLegerNis_(nis);
    $('#hdnNisNilai').val(cleanNis);
    $('#lblNamaSiswaNilai').text(String(nama || 'Siswa') + " (NIS: " + cleanNis + ")");
    $('#selSemesterModal').val("1"); // Reset ke semester 1 saat dibuka

    if (!Array.isArray(globalMapel) || globalMapel.length === 0) {
        callAPI('getMapel').then(d => {
            globalMapel = Array.isArray(d) ? d : (d && Array.isArray(d.data) ? d.data : []);
            loadNilaiSiswaModal();
        });
    } else {
        loadNilaiSiswaModal();
    }
    $('#mdlInputNilai').modal('show');
}

function calcModal() {
    let sumP = 0, sumK = 0, count = 0;
    $('#tbodyNilaiModal tr').each(function () {
        let elP = $(this).find('.np'); let elK = $(this).find('.nk');
        sumP += parseNilaiInput(elP.val()); sumK += parseNilaiInput(elK.val()); count++;
    });
    $('#footPModal').text(formatNilaiTampil(sumP)); $('#footKModal').text(formatNilaiTampil(sumK));
    $('#avgPModal').text(formatNilaiTampil(count > 0 ? sumP / count : 0)); $('#avgKModal').text(formatNilaiTampil(count > 0 ? sumK / count : 0));
}

function loadNilaiSiswaModal() {
    const nis = normLegerNis_($('#hdnNisNilai').val());
    const smt = $('#selSemesterModal').val();

    $('#tbodyNilaiModal').html('<tr><td colspan="5" class="text-center py-4"><div class="spinner-border text-success"></div></td></tr>');

    callAPI('getNilaiSiswa', { nis: nis, smt: smt }).then(res => {
        // Pastikan nilais selalu array, apapun yang dikembalikan server
        const nilais = Array.isArray(res) ? res : [];
        const tb = $('#tbodyNilaiModal').empty();
        (Array.isArray(globalMapel) ? globalMapel : []).forEach(m => {
            const idVal = Array.isArray(m) ? m[0] : (m && m.id);
            const nmVal = Array.isArray(m) ? m[1] : (m && (m.nm || m.nama));
            const mKey = normLegerNis_(idVal).toLowerCase();
            const ex = nilais.find(n => Array.isArray(n) && normLegerNis_(n[1]).toLowerCase() === mKey) || [];
            const p = formatNilaiTampil(ex[2] || 0); const k = formatNilaiTampil(ex[3] || 0); const s = ex[4] || ''; const d = ex[5] || '';

            tb.append(`<tr>
                <td class="text-start fw-bold">${escapeHTML(String(nmVal || ''))} <input type="hidden" class="mid" value="${escapeHTML(String(idVal || ''))}"></td>
                <td><input type="text" inputmode="decimal" class="form-control text-center np" value="${escapeHTML(String(p))}" oninput="validateInput(this)" onchange="calcModal()"></td>
                <td><input type="text" inputmode="decimal" class="form-control text-center nk" value="${escapeHTML(String(k))}" oninput="validateInput(this)" onchange="calcModal()"></td>
                <td><select class="form-control text-center ns">${pilihanSikap(s)}</select></td>
                <td><input class="form-control nd" value="${escapeHTML(String(d))}" placeholder="Opsional"></td>
            </tr>`);
        });
        calcModal();
    });
}

function simpanNilaiModal() {
    const nis = normLegerNis_($('#hdnNisNilai').val());
    const smt = $('#selSemesterModal').val();
    const grades = [];
    $('#tbodyNilaiModal tr').each(function () {
        const id = $(this).find('.mid').val();
        const p = $(this).find('.np').val(); const k = $(this).find('.nk').val(); const s = $(this).find('.ns').val(); const d = $(this).find('.nd').val();
        if (id) grades.push({ id: id, p: p, k: k, s: s, d: d });
    });

    $('#loader').removeClass('hidden');
    callAPI('saveNilai', { nis: nis, semester: smt, grades: grades }).then(() => {
        $('#loader').addClass('hidden');
        showCoolAlert('Tersimpan', 'Nilai Semester ' + smt + ' berhasil disimpan!', 'success');
    });
}

function showImportNilaiPopup(nis) {
    if (!nis) return;
    Swal.fire({
        title: 'Import Nilai Siswa (Semua Semester)',
        html: `
            <div class="mb-3 text-start">
                <label class="form-label small fw-bold text-muted">Langkah 1: Unduh Format Template</label>
                <button onclick="downloadTemplate('nilai')" class="btn btn-outline-success btn-sm w-100 mb-3 fw-bold">
                    <i class="bi bi-file-earmark-excel me-1"></i> Unduh Template Excel (.xlsx)
                </button>
                <label class="form-label small fw-bold text-muted">Langkah 2: Upload File Excel Nilai</label>
                <input type="file" id="swalImportNilaiFile" class="form-control form-control-sm" accept=".xlsx,.xls,.csv">
                <small class="text-muted mt-2 d-block">Isi data nilai pada file template Excel (.xlsx) yang telah diunduh, lalu pilih file tersebut di sini.</small>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: '<i class="bi bi-upload me-1"></i> Mulai Import',
        cancelButtonText: 'Batal',
        confirmButtonColor: '#36b9cc',
        preConfirm: () => {
            const fileInput = document.getElementById('swalImportNilaiFile');
            if (!fileInput.files || fileInput.files.length === 0) {
                Swal.showValidationMessage('Pilih file Excel terlebih dahulu!');
                return false;
            }
            return fileInput.files[0];
        }
    }).then((result) => {
        if (result.isConfirmed) {
            importNilaiPopupHandler(nis, result.value);
        }
    });
}

function importNilaiPopupHandler(nis, file) {
    if (!file) return;
    $('#loader').removeClass('hidden');
    let reader = new FileReader();
    reader.onload = function (e) {
        let csvData = e.target.result;
        if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) {
            const workbook = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
            csvData = XLSX.utils.sheet_to_csv(workbook.Sheets[workbook.SheetNames[0]]);
        }
        callAPI('importNilaiSiswa', { nis: nis, csvData: csvData }).then(res => {
            $('#loader').addClass('hidden');
            if (res.status == 'success') {
                showCoolAlert('Berhasil', res.message, 'success');
                loadNilaiSiswaModal();
            } else {
                showCoolAlert('Gagal', res.message, 'error');
            }
        });
    };
    if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) reader.readAsArrayBuffer(file);
    else reader.readAsText(file);
}
