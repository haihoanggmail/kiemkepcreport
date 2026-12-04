
import { isIP } from 'node:net';

const VERSION = '3.0.4';

// ========================================
// DANH SÁCH TAB
// ========================================

const tabs = [
    'home',
    'computers',
    'software',
    'license',
    'reports',
    'settings',
    'about'
];

// ========================================
// DANH SÁCH BÁO CÁO
// ========================================

const reports = [
    'computers',
    'computers-filtered',
    'all',
    'hardware',
    'details',
    'software',
    'summary',
    'license',
    'windows',
    'peripherals',
    'security',
    'history',
    'upgrade',
    'catalog',
    'template',
    'sam-merged',
    'sam-executive',
    'pdf-overview',
    'pdf-inventory',
    'pdf-asset',
    'pdf-compliance'
];

// ========================================
// DANH SÁCH ACTION
// ========================================

const actions = {
    PAGE_VIEW: {},

    TAB_VIEW: {
        tab: tabs
    },

    IMPORT_START: {
        files: 1,
        source: ['csv', 'excel']
    },

    IMPORT_PREVIEW: {
        ok: 1,
        duplicate: 1,
        error: 1
    },

    IMPORT_CONFIRM: {
        files: 1,
        computers: 1,
        software: 1,
        persisted: [true, false]
    },

    IMPORT_CANCEL: {},
    IMPORT_ERROR: {},

    EXPORT: {
        format: ['xlsx', 'json', 'print'],
        report: reports.concat('backup'),
        computers: 1,
        software: 1
    },

    EXPORT_ERROR: {
        format: ['xlsx', 'json', 'print'],
        report: reports.concat('backup')
    },

    RESTORE: {
        computers: 1,
        persisted: [true, false]
    },

    CLEAR_DATA: {
        persisted: [true, false]
    },

    CATALOG_IMPORT: {
        rules: 1,
        persisted: [true, false]
    },

    CATALOG_RESET: {
        persisted: [true, false]
    },

    INVOICE_UPDATE: {},
    FEEDBACK_CLICK: {},
    TEST: {}
};

// ========================================
// HÀM XỬ LÝ DỮ LIỆU
// ========================================

const text = (v, n) =>
    typeof v === 'string'
        ? v.replace(/[\x00-\x1f\x7f]/g, '').slice(0, n)
        : '';

const id = v =>
    typeof v === 'string' &&
    /^[a-zA-Z0-9_-]{8,80}$/.test(v)
        ? v
        : '';

const header = (req, k) =>
    text(
        Array.isArray(req.headers[k])
            ? req.headers[k][0]
            : req.headers[k],
        600
    );

function city(s) {
    try {
        return decodeURIComponent(s).slice(0, 120);
    } catch {
        return s.slice(0, 120);
    }
}

// ========================================
// CHUẨN HÓA SỰ KIỆN
// ========================================

export function normalizeEvent(event) {

    if (
        !event ||
        !Object.hasOwn(actions, event.action) ||
        !id(event.id) ||
        !id(event.visitorId) ||
        !id(event.sessionId)
    ) {
        throw Error('Invalid event');
    }

    const detail = {};

    for (
        const [k, rule]
        of Object.entries(actions[event.action])
    ) {

        const v = event.detail?.[k];

        if (k === 'source' && v === undefined) {
            continue;
        }

        if (rule === 1) {

            if (
                !Number.isSafeInteger(v) ||
                v < 0 ||
                v > 100000000
            ) {
                throw Error('Invalid count');
            }

            detail[k] = v;

        } else {

            if (!rule.includes(v)) {
                throw Error('Invalid detail');
            }

            detail[k] = v;
        }
    }

    return {
        id: event.id,
        visitorId: event.visitorId,
        sessionId: event.sessionId,
        action: event.action,
        detail: JSON.stringify(detail),

        lang: /^[a-zA-Z0-9-]{1,35}$/.test(
            event.lang || ''
        ) ? event.lang : '',

        screen: /^\d{1,5}x\d{1,5}$/.test(
            event.screen || ''
        ) ? event.screen : ''
    };
}

// ========================================
// VERCEL API HANDLER
// ========================================

export default async function handler(req, res) {

    res.setHeader('Cache-Control', 'no-store');

    const send = (code, data) =>
        res.status(code).json(data);

    // Đọc biến môi trường
    const url = (
        process.env.GAS_WEB_APP_URL || ''
    ).trim();

    const token = (
        process.env.SECRET_TOKEN || ''
    ).trim();

    const urlPresent = !!url;
    const tokenPresent = !!token;

    const urlValid =
        /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/
            .test(url);

    const tokenValid = token.length >= 24;

    const configured = urlValid && tokenValid;

    // ====================================
    // GET - KIỂM TRA CẤU HÌNH
    // ====================================

    if (req.method === 'GET') {

        return send(200, {
            ok: true,
            service: 'hachihi-inventory-log',
            version: VERSION,
            configured,
            urlPresent,
            urlValid,
            tokenPresent,
            tokenValid
        });
    }

    // ====================================
    // KIỂM TRA HTTP METHOD
    // ====================================

    if (req.method !== 'POST') {

        res.setHeader('Allow', 'GET, POST');

        return send(405, {
            ok: false,
            error: 'METHOD_NOT_ALLOWED'
        });
    }

    // ====================================
    // KIỂM TRA ENVIRONMENT VARIABLES
    // ====================================

    if (!configured) {

        return send(503, {
            ok: false,
            error: 'NOT_CONFIGURED',
            version: VERSION,
            urlPresent,
            urlValid,
            tokenPresent,
            tokenValid
        });
    }

    // ====================================
    // KIỂM TRA NGUỒN REQUEST
    // ====================================

    const origin = header(req, 'origin');
    const host = header(req, 'host');

    const localDevelopment =
        process.env.VERCEL_ENV === 'development' &&
        origin === `http://${host}`;

    if (
        header(req, 'sec-fetch-site') === 'cross-site' ||
        (
            origin &&
            origin !== `https://${host}` &&
            !localDevelopment
        )
    ) {

        return send(403, {
            ok: false,
            error: 'INVALID_ORIGIN'
        });
    }

    // ====================================
    // KIỂM TRA DỮ LIỆU GỬI LÊN
    // ====================================

    let batch;

    try {

        if (
            !header(req, 'content-type')
                .startsWith('application/json')
        ) {

            return send(415, {
                ok: false,
                error: 'INVALID_CONTENT_TYPE'
            });
        }

        const raw =
            typeof req.body === 'string'
                ? req.body
                : JSON.stringify(req.body);

        if (!raw || Buffer.byteLength(raw) > 16000) {

            return send(413, {
                ok: false,
                error: 'INVALID_BODY_SIZE'
            });
        }

        const body = JSON.parse(raw);

        if (
            !Array.isArray(body.events) ||
            body.events.length < 1 ||
            body.events.length > 20
        ) {
            throw Error('Invalid batch');
        }

        batch = body.events.map(normalizeEvent);

    } catch {

        return send(400, {
            ok: false,
            error: 'INVALID_EVENTS'
        });
    }

    // ====================================
    // LẤY THÔNG TIN NGƯỜI TRUY CẬP
    // ====================================

    const ip =
        header(req, 'x-vercel-forwarded-for') ||
        header(req, 'x-forwarded-for');

    const publicIP = ip.split(',')[0].trim();

    const meta = {

        ip: isIP(publicIP)
            ? publicIP
            : '',

        country:
            header(req, 'x-vercel-ip-country')
                .slice(0, 2),

        city:
            city(
                header(req, 'x-vercel-ip-city')
            ),

        userAgent:
            header(req, 'user-agent')
                .slice(0, 512)
    };

    // ====================================
    // GỬI DỮ LIỆU SANG GOOGLE APPS SCRIPT
    // ====================================

    const startedAt = Date.now();

    try {

        const response = await fetch(url, {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },

            body: JSON.stringify({
                token: token,

                events: batch.map(event => ({
                    ...event,
                    ...meta
                }))
            }),

            redirect: 'follow',

            signal: AbortSignal.timeout(20000)
        });

        const upstreamStatus = response.status;

        const contentType =
            response.headers.get('content-type') || '';

        const rawResponse = await response.text();

        const duration = Date.now() - startedAt;

        // =================================
        // GOOGLE TRẢ VỀ HTTP LỖI
        // =================================

        if (!response.ok) {

            console.error('GAS_HTTP_ERROR', {
                upstreamStatus,
                duration
            });

            return send(502, {
                ok: false,
                error: 'GAS_HTTP_ERROR',
                upstreamStatus,
                duration
            });
        }

        // =================================
        // KIỂM TRA JSON PHẢN HỒI
        // =================================

        let result;

        try {

            result = JSON.parse(rawResponse);

        } catch {

            console.error('GAS_NOT_JSON', {
                upstreamStatus,
                contentType,
                redirected: response.redirected,
                duration
            });

            return send(502, {
                ok: false,
                error: 'GAS_NOT_JSON',
                upstreamStatus,
                contentType: contentType.slice(0, 100),
                redirected: response.redirected,
                duration,
                message:
                    'Apps Script did not return valid JSON'
            });
        }

        // =================================
        // APPS SCRIPT TỪ CHỐI GHI LOG
        // =================================

        if (!result || result.ok !== true) {

            const allowedErrors = [
                'UNAUTHORIZED',
                'NOT_CONFIGURED',
                'INVALID_BODY',
                'INVALID_JSON',
                'INVALID_EVENTS',
                'BUSY',
                'WRITE_FAILED',
                'NOT_INITIALIZED',
                'HEADER_MISMATCH'
            ];

            const gasError =
                allowedErrors.includes(result?.error)
                    ? result.error
                    : 'GAS_REJECTED';

            console.error('GAS_REJECTED', {
                error: gasError,
                upstreamStatus,
                duration
            });

            return send(502, {
                ok: false,
                error: gasError,
                upstreamStatus,
                duration
            });
        }

        // =================================
        // KIỂM TRA SỐ SỰ KIỆN ĐÃ NHẬN
        // =================================

        if (result.accepted !== batch.length) {

            console.error('GAS_ACCEPTED_MISMATCH', {
                expected: batch.length,
                accepted: Number.isSafeInteger(result.accepted)
                    ? result.accepted
                    : null,
                duration
            });

            return send(502, {
                ok: false,
                error: 'GAS_ACCEPTED_MISMATCH',
                expected: batch.length,
                accepted: Number.isSafeInteger(result.accepted)
                    ? result.accepted
                    : null,
                duration
            });
        }

        // =================================
        // GHI LOG THÀNH CÔNG
        // =================================

        const written =
            Number.isSafeInteger(result.written)
                ? result.written
                : null;

        console.info('GAS_LOG_SUCCESS', {
            accepted: result.accepted,
            written,
            duration
        });

        return send(200, {
            ok: true,
            version: VERSION,
            accepted: result.accepted,
            written,
            duration
        });

    } catch (err) {

        const duration = Date.now() - startedAt;

        // =================================
        // QUÁ THỜI GIAN CHỜ
        // =================================

        if (
            err?.name === 'TimeoutError' ||
            err?.name === 'AbortError'
        ) {

            console.error('GAS_TIMEOUT', {
                duration
            });

            return send(504, {
                ok: false,
                error: 'GAS_TIMEOUT',
                duration
            });
        }

        // =================================
        // LỖI KẾT NỐI MẠNG
        // =================================

        console.error('GAS_NETWORK_ERROR', {
            name: err?.name || 'Error',
            duration
        });

        return send(502, {
            ok: false,
            error: 'GAS_NETWORK_ERROR',
            duration
        });
    }
}
