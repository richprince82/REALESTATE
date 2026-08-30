"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.killDemoData = exports.seedDemoData = exports.chatbotEndpoint = exports.transferAdmin = exports.onUserCreate = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const params_1 = require("firebase-functions/params");
admin.initializeApp();
const db = admin.firestore();
// ---------------------------------------------------------------------------
// Configuration (server-side only). For production, set via
//   firebase functions:secrets:set GEMINI_API_KEY
// and
//   firebase functions:config:set admin.email="..."  (or the ADMIN_EMAIL env)
// For local emulation these are read from functions/.env
// ---------------------------------------------------------------------------
const adminEmailParam = (0, params_1.defineString)('ADMIN_EMAIL', {
    default: 'richprince84@gmail.com',
});
const geminiKeyParam = (0, params_1.defineString)('GEMINI_API_KEY', { default: '' });
const geminiModelParam = (0, params_1.defineString)('GEMINI_MODEL', { default: 'gemini-2.5-flash' });
const COMMISSIONER = {
    name: 'Richard Prince',
    phone: '+1 (310) 555-0148',
    email: 'richprince84@gmail.com',
};
/**
 * 1. onCreate Auth trigger — grants the sole admin custom claim.
 * Compares the new signup's email (server-side) to the configured admin email.
 * On match, sets { admin: true } via the Admin SDK. Everything else — the
 * Firestore rules and the /admin route — gates on request.auth.token.admin.
 */
exports.onUserCreate = functions.auth.user().onCreate(async (user) => {
    var _a;
    const configured = adminEmailParam.value().toLowerCase();
    if (user.email && user.email.toLowerCase() === configured) {
        console.log(`Granting admin claim to ${user.email}`);
        await admin.auth().setCustomUserClaims(user.uid, { admin: true });
        // Record which email owns admin rights, visible in the dashboard.
        await db.collection('settings').doc('app').set({ adminEmail: user.email.toLowerCase() }, { merge: true });
    }
    else {
        console.log(`User ${(_a = user.email) !== null && _a !== void 0 ? _a : user.uid} created — not the configured admin.`);
    }
});
/**
 * 2. transferAdmin callable — only callable by an existing admin.
 * Revokes the claim from the caller and grants it to the new email.
 */
exports.transferAdmin = functions.https.onCall(async (data, context) => {
    if (!context.auth || !context.auth.token.admin) {
        throw new functions.https.HttpsError('permission-denied', 'Only the current admin can transfer admin rights.');
    }
    const newAdminEmail = data === null || data === void 0 ? void 0 : data.newAdminEmail;
    if (typeof newAdminEmail !== 'string' || !newAdminEmail.trim()) {
        throw new functions.https.HttpsError('invalid-argument', 'A new admin email is required.');
    }
    const email = newAdminEmail.trim().toLowerCase();
    try {
        const newUser = await admin.auth().getUserByEmail(email);
        await admin.auth().setCustomUserClaims(newUser.uid, { admin: true });
        // Revoke the previous admin.
        await admin.auth().setCustomUserClaims(context.auth.uid, { admin: false });
        await db.collection('settings').doc('app').set({ adminEmail: email }, { merge: true });
        return {
            success: true,
            message: `Admin rights transferred to ${email}. The previous admin has been revoked.`,
        };
    }
    catch (error) {
        console.error('transferAdmin error:', error);
        throw new functions.https.HttpsError('internal', `Could not transfer admin rights. Is "${email}" a registered account?`);
    }
});
/**
 * 3. chatbotEndpoint callable — grounded in LIVE Firestore listing data and
 * answered by a real LLM (Google Gemini). No canned answers.
 * Logs every exchange to chatLogs/.
 */
exports.chatbotEndpoint = functions.https.onCall(async (data, _context) => {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    const message = data === null || data === void 0 ? void 0 : data.message;
    if (typeof message !== 'string' || !message.trim()) {
        throw new functions.https.HttpsError('invalid-argument', 'A message is required.');
    }
    const apiKey = geminiKeyParam.value();
    if (!apiKey) {
        throw new functions.https.HttpsError('failed-precondition', 'The chatbot AI has not been configured yet. Ask the admin to set the GEMINI_API_KEY.');
    }
    // Pull the live portfolio from Firestore.
    const housesSnapshot = await db.collection('houses').get();
    const houses = housesSnapshot.docs.map((doc) => (Object.assign({ id: doc.id }, doc.data())));
    const listingsContext = houses.map((h) => {
        var _a, _b, _c, _d, _e, _f, _g;
        return ({
            id: h.id,
            title: (_a = h.title) !== null && _a !== void 0 ? _a : '',
            price: (_b = h.price) !== null && _b !== void 0 ? _b : 0,
            address: (_c = h.address) !== null && _c !== void 0 ? _c : '',
            bedrooms: (_d = h.bedrooms) !== null && _d !== void 0 ? _d : 0,
            bathrooms: (_e = h.bathrooms) !== null && _e !== void 0 ? _e : 0,
            sizeSqm: (_f = h.sizeSqm) !== null && _f !== void 0 ? _f : 0,
            amenities: Array.isArray(h.amenities) ? h.amenities : [],
            status: (_g = h.status) !== null && _g !== void 0 ? _g : 'available',
        });
    });
    const systemInstruction = [
        'You are the MOVEXA assistant, a concierge for a premium, editorial real-estate brand.',
        'Answer the visitor using ONLY the listings data provided below. Be warm, concise and specific.',
        'Cite real details: exact title, price, bedrooms/bathrooms, area and amenities.',
        'If nothing in the data matches the request, say so honestly and suggest contacting a commissioner.',
        'If there are available listings and the user asks about availability, list them with real prices.',
        'Keep answers under ~120 words.',
        '',
        'Return ONLY valid JSON with this exact shape:',
        '{"answer": "<your reply>", "houseIds": ["<house id if mentioned>"]}',
        '',
        'CURRENT LISTINGS (JSON):',
        JSON.stringify(listingsContext),
    ].join('\n');
    const requestBody = {
        contents: [
            {
                role: 'user',
                parts: [{ text: message }],
            },
        ],
        systemInstruction: { parts: [{ text: systemInstruction }] },
        generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 600,
            responseMimeType: 'application/json',
        },
    };
    const model = geminiModelParam.value();
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
    });
    if (!resp.ok) {
        const errText = await resp.text();
        console.error('Gemini error:', resp.status, errText.slice(0, 500));
        throw new functions.https.HttpsError('internal', 'The AI assistant could not be reached right now. Please try again shortly.');
    }
    const gemini = await resp.json();
    const raw = (_f = (_e = (_d = (_c = (_b = (_a = gemini === null || gemini === void 0 ? void 0 : gemini.candidates) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.content) === null || _c === void 0 ? void 0 : _c.parts) === null || _d === void 0 ? void 0 : _d[0]) === null || _e === void 0 ? void 0 : _e.text) !== null && _f !== void 0 ? _f : '';
    let answer = raw;
    let houseIds = [];
    try {
        const parsed = JSON.parse(raw);
        answer = (_g = parsed.answer) !== null && _g !== void 0 ? _g : raw;
        houseIds = Array.isArray(parsed.houseIds) ? parsed.houseIds : [];
    }
    catch (_j) {
        /* non-JSON reply — use the raw text */
    }
    // Persist the exchange for admin review + grounding audit.
    await db.collection('chatLogs').add({
        question: message,
        answer,
        houseId: (_h = houseIds[0]) !== null && _h !== void 0 ? _h : null,
        timestamp: new Date().toISOString(),
    });
    return { reply: answer, houseIds };
});
// ---------------------------------------------------------------------------
// Demo data — seed & kill switch (admin-only callables)
// ---------------------------------------------------------------------------
const DEMO_HOUSES = [
    {
        title: 'The Glass Pavilion',
        description: 'A landmark architectural statement wrapped in floor-to-ceiling glass, with canyon-to-city views, a sunken living room and a gallery-grade art wall.',
        price: 12500000,
        address: 'Beverly Hills, CA',
        geo: { lat: 34.0736, lng: -118.4004 },
        bedrooms: 5,
        bathrooms: 6,
        sizeSqm: 620,
        amenities: ['Infinity Pool', 'Wine Cellar', 'Smart Home', 'Home Gym', 'Cinema Room'],
        status: 'available',
        images: [
            'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=2070&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=2053&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070&auto=format&fit=crop',
        ],
        videos: [],
    },
    {
        title: 'Coastal Modern Villa',
        description: 'Direct beach access with seamless indoor-outdoor living: a single-level modern villa where every room opens to the Pacific.',
        price: 8900000,
        address: 'Malibu, CA',
        geo: { lat: 34.0259, lng: -118.7798 },
        bedrooms: 4,
        bathrooms: 4.5,
        sizeSqm: 480,
        amenities: ['Private Beach Access', 'Spa', 'Home Theater', 'Outdoor Shower', 'Fire Pit'],
        status: 'available',
        images: [
            'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=2075&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=2070&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=2070&auto=format&fit=crop',
        ],
        videos: [],
    },
    {
        title: 'The Solstice Penthouse',
        description: 'A full-floor penthouse above the skyline with a private elevator, a 360° rooftop terrace and white-glove concierge service.',
        price: 15000000,
        address: 'Manhattan, NY',
        geo: { lat: 40.7128, lng: -74.006 },
        bedrooms: 3,
        bathrooms: 3.5,
        sizeSqm: 410,
        amenities: ['Private Elevator', 'Rooftop Terrace', 'Concierge', 'Wine Fridge', 'Motorized Shades'],
        status: 'available',
        images: [
            'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?q=80&w=2053&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=2070&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=2070&auto=format&fit=crop',
        ],
        videos: [],
    },
    {
        title: 'Alpine Chalet No. 7',
        description: 'Ski-in/ski-out chalet on the mountain with a private spa, heated stone terraces and a dramatic double-height great room.',
        price: 6500000,
        address: 'Aspen, CO',
        geo: { lat: 39.1911, lng: -106.8175 },
        bedrooms: 6,
        bathrooms: 6.5,
        sizeSqm: 550,
        amenities: ['Ski Access', 'Hot Tub', 'Sauna', 'Stone Fireplace', 'Boot Room'],
        status: 'booked',
        images: [
            'https://images.unsplash.com/photo-1542718610-a1d656d1884c?q=80&w=2070&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1518780664697-55e3ad937233?q=80&w=2070&auto=format&fit=crop',
        ],
        videos: [],
    },
    {
        title: 'Desert Oasis Estate',
        description: 'A modern minimalist compound set in the dramatic desert — massed stone, cooling water features and a landscape designed to the horizon.',
        price: 4200000,
        address: 'Scottsdale, AZ',
        geo: { lat: 33.4942, lng: -111.9261 },
        bedrooms: 4,
        bathrooms: 4,
        sizeSqm: 600,
        amenities: ['Infinity Pool', 'Guest House', 'Cactus Garden', 'Outdoor Kitchen', 'Fire Feature'],
        status: 'available',
        images: [
            'https://images.unsplash.com/photo-1512915922686-57c11dde9b6b?q=80&w=2073&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=2070&auto=format&fit=crop',
        ],
        videos: [],
    },
    {
        title: 'Château de Vignes',
        description: 'An immaculately restored 18th-century château on fifty acres of private vineyards, with a chapel, orangerie and helipad.',
        price: 22000000,
        address: 'Bordeaux, France',
        geo: { lat: 44.8378, lng: -0.5792 },
        bedrooms: 12,
        bathrooms: 10,
        sizeSqm: 1900,
        amenities: ['Private Vineyard', 'Wine Cellar', 'Helipad', 'Orangerie', 'Chapel'],
        status: 'booked',
        images: [
            'https://images.unsplash.com/photo-1533106497176-45ae19e68ba2?q=80&w=2070&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1505322022379-7c3353ee6291?q=80&w=2070&auto=format&fit=crop',
        ],
        videos: [],
    },
    {
        title: 'Motu Ora Villa',
        description: 'A private motu villa over a turquoise lagoon — your own island retreat with a staff compound and boat dock.',
        price: 35000000,
        address: 'Bora Bora, French Polynesia',
        geo: { lat: -16.5004, lng: -151.7415 },
        bedrooms: 8,
        bathrooms: 9,
        sizeSqm: 980,
        amenities: ['Private Beach', 'Boat Dock', 'Staff Quarters', 'Lagoon Pool', 'Overwater Deck'],
        status: 'available',
        images: [
            'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?q=80&w=2070&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=2070&auto=format&fit=crop',
        ],
        videos: [],
    },
    {
        title: 'The Meridian House',
        description: 'A sculptural hillside residence above the Atlantic with an ocean-view infinity pool, wine room and full security.',
        price: 7300000,
        address: 'Cape Town, South Africa',
        geo: { lat: -33.9249, lng: 18.4241 },
        bedrooms: 5,
        bathrooms: 5,
        sizeSqm: 720,
        amenities: ['Ocean View', 'Infinity Pool', 'Wine Room', '24/7 Security', 'Study'],
        status: 'available',
        images: [
            'https://images.unsplash.com/photo-1613490493576-7fde63acd811?q=80&w=2070&auto=format&fit=crop',
            'https://images.unsplash.com/photo-1600585154526-990dced4db0d?q=80&w=2070&auto=format&fit=crop',
        ],
        videos: [],
    },
];
/**
 * 4. seedDemoData callable (admin-only).
 * Seeds 8 sample houses (isDemo: true), sample visits + inquiries, and flips
 * settings/app.demoModeEnabled on. Idempotent — won't duplicate if demo
 * houses already exist.
 */
exports.seedDemoData = functions.https.onCall(async (_data, context) => {
    if (!context.auth || !context.auth.token.admin) {
        throw new functions.https.HttpsError('permission-denied', 'Only admins can seed demo data.');
    }
    const existing = await db.collection('houses').where('isDemo', '==', true).get();
    if (!existing.empty) {
        return {
            success: true,
            message: `Demo data already present (${existing.size} demo houses). Nothing was re-seeded.`,
        };
    }
    const now = Date.now();
    const day = 86400000;
    try {
        // Houses
        for (const house of DEMO_HOUSES) {
            await db.collection('houses').add(Object.assign(Object.assign({}, house), { commissionerContact: COMMISSIONER, isDemo: true, createdAt: new Date(now - Math.floor(Math.random() * 30) * day).toISOString() }));
        }
        // Sample visits (spread across the last two weeks)
        const demoHouses = await db.collection('houses').where('isDemo', '==', true).get();
        const demoHouseIds = demoHouses.docs.map((d) => d.id);
        for (let i = 0; i < 40; i++) {
            const houseId = demoHouseIds[Math.floor(Math.random() * demoHouseIds.length)];
            await db.collection('visits').add({
                houseId,
                timestamp: new Date(now - Math.floor(Math.random() * 14) * day).toISOString(),
                source: Math.random() > 0.3 ? 'anonymous' : 'signed-in',
                isDemo: true,
            });
        }
        // Sample inquiries
        const sampleInquiries = [
            {
                name: 'Alexandra Whitfield',
                email: 'a.whitfield@example.com',
                message: 'We are relocating in the spring and would love a private tour of The Glass Pavilion.',
                houseId: demoHouseIds[0],
                status: 'new',
                createdAt: new Date(now - 3 * day).toISOString(),
                isDemo: true,
            },
            {
                name: 'James Okafor',
                email: 'j.okafor@example.com',
                message: 'Looking for something oceanfront in Malibu with at least 4 bedrooms.',
                houseId: demoHouseIds[1],
                status: 'contacted',
                createdAt: new Date(now - 6 * day).toISOString(),
                isDemo: true,
            },
            {
                name: 'Sofia Marchetti',
                email: 's.marchetti@example.com',
                message: 'Is the Bordeaux château available for a summer purchase?',
                houseId: null,
                status: 'new',
                createdAt: new Date(now - 1 * day).toISOString(),
                isDemo: true,
            },
        ];
        for (const inquiry of sampleInquiries) {
            await db.collection('inquiries').add(inquiry);
        }
        // Settings
        await db.collection('settings').doc('app').set({
            demoModeEnabled: true,
            commissionerContactInfo: COMMISSIONER,
        }, { merge: true });
        return {
            success: true,
            message: `Seeded ${DEMO_HOUSES.length} demo houses, 40 sample visits and 3 sample inquiries.`,
        };
    }
    catch (error) {
        console.error('seedDemoData error:', error);
        throw new functions.https.HttpsError('internal', 'Failed to seed demo data.');
    }
});
/**
 * 5. killDemoData callable (admin-only).
 * One-way action: deletes EVERY document flagged isDemo: true across houses,
 * visits, inquiries and chatLogs, then sets settings/app.demoModeEnabled=false.
 */
exports.killDemoData = functions.https.onCall(async (_data, context) => {
    var _a, _b, _c, _d;
    if (!context.auth || !context.auth.token.admin) {
        throw new functions.https.HttpsError('permission-denied', 'Only admins can kill demo data.');
    }
    const collections = ['houses', 'visits', 'inquiries', 'chatLogs'];
    const deleted = {};
    for (const name of collections) {
        const snap = await db.collection(name).where('isDemo', '==', true).get();
        deleted[name] = snap.size;
        if (!snap.empty) {
            const batch = db.batch();
            snap.docs.forEach((doc) => batch.delete(doc.ref));
            await batch.commit();
        }
    }
    await db.collection('settings').doc('app').set({ demoModeEnabled: false }, { merge: true });
    return {
        success: true,
        message: `Killed demo data: ${(_a = deleted.houses) !== null && _a !== void 0 ? _a : 0} houses, ${(_b = deleted.visits) !== null && _b !== void 0 ? _b : 0} visits, ` +
            `${(_c = deleted.inquiries) !== null && _c !== void 0 ? _c : 0} inquiries, ${(_d = deleted.chatLogs) !== null && _d !== void 0 ? _d : 0} chat logs. ` +
            `Demo mode is now OFF.`,
    };
});
//# sourceMappingURL=index.js.map