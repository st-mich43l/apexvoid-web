// Captures the product screenshots shown on the website, as optimized files in
// public/images/products/<product>/. See docs/product-media.md.
//
//   node scripts/media/capture-product-media.mjs [fate trading ledger photobooth]
//
// Only synthetic input is ever typed. Ledger needs the throwaway instance from
// ledger-demo.sh (run it fresh each time); Photobooth takes the approved demo
// captures from its repository (PHOTOBOOTH_REPO).
import { execFileSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../..', import.meta.url));
const out = `${root}public/images/products`;
const ledger = process.env.LEDGER_URL ?? 'http://127.0.0.1:8093';
const photobooth =
  process.env.PHOTOBOOTH_REPO ?? `${root}../apexvoid-photobooth`;

/** Widths published for each shape; the largest is the intrinsic size. */
const widths = { wide: [640, 960, 1440], tall: [390, 780] };

async function save(product, name, source, shape = 'wide') {
  await mkdir(`${out}/${product}`, { recursive: true });
  for (const width of widths[shape]) {
    const image = sharp(source).resize({ width });
    const base = `${out}/${product}/${name}-${width}`;
    await image.clone().avif({ quality: 52, effort: 6 }).toFile(`${base}.avif`);
    const { height } = await image
      .clone()
      .webp({ quality: 76, effort: 6 })
      .toFile(`${base}.webp`);
    console.log(`${product}/${name} ${width}×${height}`);
  }
}

const desktop = {
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1.5,
};
const phone = {
  viewport: { width: 390, height: 780 },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
};

async function session(browser, options, run) {
  const context = await browser.newContext({
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    ...options,
  });
  try {
    await run(await context.newPage());
  } finally {
    await context.close();
  }
}

async function open(page, url) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
}

/** Removes the floating donation button, which would cover the chart. */
const withoutDonate = (page) =>
  page.evaluate(() => {
    for (const button of document.querySelectorAll('button'))
      if (button.textContent.trim() === '❤️') button.remove();
  });

/** A birth moment that belongs to nobody; the forms arrive pre-filled. */
const synthetic = { date: '01/01/2000', hour: 'Ngọ', name: 'Lá số mẫu' };

async function ziwei(page) {
  await open(page, 'https://fate.apexvoid.net/tu-vi');
  await page.locator('input[name="name"]').fill(synthetic.name);
  await page.locator('input[name="solarDate"]').fill(synthetic.date);
  await page.locator('input[name="solarDate"]').blur();
  await page.locator('select[name="birthHour"]').selectOption(synthetic.hour);
  await page.locator('select[name="gender"]').selectOption('male');
  await page.waitForTimeout(1200);
  await withoutDonate(page);
}

async function fate(browser) {
  await session(
    browser,
    { viewport: { width: 1360, height: 1020 }, deviceScaleFactor: 1.5 },
    async (page) => {
      await ziwei(page);
      await save('fate', 'ziwei-chart', await page.screenshot());

      await open(page, 'https://fate.apexvoid.net/bat-tu');
      for (const [id, value] of [
        ['bazi-birth-day', '1'],
        ['bazi-birth-month', '1'],
        ['bazi-birth-year', '2000'],
      ])
        await page.locator(`#${id}`).selectOption(value);
      await page.getByLabel('Giờ sinh').selectOption(synthetic.hour);
      // The gender select has no label; it is the one offering M and F.
      await page.locator('select:has(option[value="M"])').selectOption('M');
      await page.waitForTimeout(800);
      await withoutDonate(page);
      await save(
        'fate',
        'bazi-chart',
        await page.screenshot({
          clip: { x: 0, y: 0, width: 1360, height: 850 },
        }),
      );
    },
  );
  await session(browser, desktop, async (page) => {
    await open(page, 'https://fate.apexvoid.net/kinh-dich/luc-hao-co-ban');
    await withoutDonate(page);
    await save('fate', 'iching-guide', await page.screenshot());
  });
  await session(browser, phone, async (page) => {
    await ziwei(page);
    // Past the form, to the chart itself.
    await page
      .getByRole('button', { name: /Dạng đọc/ })
      .evaluate((button) => button.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(500);
    await save('fate', 'ziwei-mobile', await page.screenshot(), 'tall');
  });
}

async function trading(browser) {
  const base = 'https://trading.apexvoid.net';
  await session(browser, desktop, async (page) => {
    await open(page, `${base}/knowledge-base/foundations/market-structure`);
    // The annotated chart sits below the introduction.
    await page.evaluate(() => {
      const chart = [...document.querySelectorAll('svg, canvas')].find(
        (element) => element.getBoundingClientRect().width > 500,
      );
      chart?.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(800);
    await save('trading', 'lesson-chart', await page.screenshot());

    await open(page, `${base}/knowledge-base`);
    await save('trading', 'knowledge-base', await page.screenshot());

    // The calculator's own example figures; nobody's account.
    await open(page, `${base}/tools/position-size`);
    await save('trading', 'position-size', await page.screenshot());

    await open(page, `${base}/trading-bot`);
    await save('trading', 'bot-overview', await page.screenshot());
  });
}

/** Months before now as an ISO instant, never in the future. */
function when(monthsAgo, day) {
  const now = new Date();
  const date = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, day, 5),
  );
  return (date > now ? now : date).toISOString();
}

async function seedLedger(page) {
  const api = async (method, path, data) => {
    const response = await page.request.fetch(ledger + path, { method, data });
    if (!response.ok())
      throw new Error(`${method} ${path}: ${response.status()}`);
    return response.status() === 204 ? null : response.json();
  };
  const login = (username, password) =>
    api('POST', '/api/auth/login', { username, password });
  const change = (currentPassword, newPassword) =>
    api('POST', '/api/auth/change-password', { currentPassword, newPassword });

  // The seeded administrator only exists to create the demo user.
  await login('admin', 'admin');
  await change('admin', 'capture-admin-only');
  await api('POST', '/api/auth/users', {
    username: 'demo',
    password: 'capture-demo-1',
  });
  await login('demo', 'capture-demo-1');
  await change('capture-demo-1', 'capture-demo-2');
  await api('PATCH', '/api/auth/currency', { currency: 'USD' });

  const existing = await api('GET', '/api/categories');
  const category = async (name, type, icon) =>
    existing.find((item) => item.name === name && item.type === type)?.id ??
    (await api('POST', '/api/categories', { name, type, icon })).id;
  const salary = await category('Salary', 'income', '💼');
  const freelance = await category('Freelance', 'income', '🧩');
  const food = await category('Food', 'expense', '🍜');
  const housing = await category('Housing', 'expense', '🏠');
  const transport = await category('Transport', 'expense', '🚌');
  const fun = await category('Entertainment', 'expense', '🎬');
  const health = await category('Health', 'expense', '🩺');

  const add = (type, categoryId, amount, monthsAgo, day, description) =>
    api('POST', '/api/transactions', {
      type,
      categoryId,
      amount,
      occurredAt: when(monthsAgo, day),
      description,
    });
  for (let month = 5; month >= 0; month--) {
    const drift = (5 - month) * 35;
    // This month's salary comes from the schedule below; recording it too
    // would count it twice.
    if (month > 0)
      await add('income', salary, 4200 + drift, month, 1, 'Sample salary');
    await add(
      'income',
      freelance,
      380 + ((month * 97) % 260),
      month,
      6,
      'Sample project',
    );
    await add('expense', housing, 1250, month, 2, 'Sample rent');
    await add(
      'expense',
      food,
      410 + ((month * 61) % 120),
      month,
      4,
      'Groceries',
    );
    await add('expense', food, 126, month, 9, 'Dining out');
    await add(
      'expense',
      transport,
      140 + ((month * 29) % 60),
      month,
      7,
      'Travel pass and rides',
    );
    await add(
      'expense',
      fun,
      95 + ((month * 43) % 90),
      month,
      8,
      'Cinema and music',
    );
    await add(
      'expense',
      health,
      60 + ((month * 17) % 45),
      month,
      10,
      'Pharmacy',
    );
  }

  const now = new Date();
  const monthKey = (offset) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1))
      .toISOString()
      .slice(0, 7);
  // The budget's baseline comes from expected income.
  await api('POST', '/api/recurring-incomes', {
    name: 'Sample salary',
    categoryId: salary,
    amount: 4375,
    currency: 'USD',
    expectedDay: 1,
    startMonth: monthKey(-5),
  });
  for (const [name, categoryId, amount, dueDay] of [
    ['Internet', housing, 35, 5],
    ['Phone plan', transport, 22, 12],
    ['Streaming', fun, 18, 20],
  ])
    await api('POST', '/api/recurring-expenses', {
      name,
      categoryId,
      amount,
      currency: 'USD',
      dueDay,
      startMonth: monthKey(-5),
    });
  await api(
    'PUT',
    `/api/monthly-budget?year=${now.getUTCFullYear()}&month=${now.getUTCMonth() + 1}`,
    {
      currency: 'USD',
      plannedSavings: 900,
      allocations: [
        { categoryId: food, amount: 650 },
        { categoryId: housing, amount: 1300 },
        { categoryId: transport, amount: 220 },
        { categoryId: fun, amount: 200 },
        { categoryId: health, amount: 150 },
      ],
    },
  );
  await api('PUT', '/api/saving-pot', {
    balance: 6400,
    currency: 'USD',
    note: 'Sample opening balance',
  });
  await api('POST', '/api/loans', {
    bankName: 'Example Bank',
    openDate: when(14, 3),
    disbursementAmount: 12000,
    currency: 'USD',
    interestRatePerYear: 7.5,
    durationMonths: 48,
    loanType: 'unsecured',
  });
  await api('POST', '/api/loans', {
    bankName: 'Sample Credit Union',
    openDate: when(8, 15),
    disbursementAmount: 5000,
    currency: 'USD',
    interestRatePerYear: 5.9,
    durationMonths: 24,
    loanType: 'secured',
  });

  // A bank link needs a real provider, so the demo balances go straight into
  // the throwaway database.
  const user = await api('GET', '/api/auth/me');
  if (!/^[0-9a-f-]{36}$/.test(user.id))
    throw new Error('Unexpected demo user id');
  const accounts = [
    ['demo-1', 'Example Bank', '•••• 0001', 'Everyday', 8450],
    ['demo-2', 'Sample Credit Union', '•••• 0002', 'Savings', 15200],
  ]
    .map(
      ([external, bank, masked, name, balance]) =>
        `(gen_random_uuid()::text, '${user.id}', 'sepay', '${external}', '${bank}', '${masked}', '${name}', 'USD', ${balance}, 'verified', false, now(), now(), now())`,
    )
    .join(',');
  execFileSync('docker', [
    'exec',
    'avw-ledger-demo-db',
    'psql',
    '-q',
    '-v',
    'ON_ERROR_STOP=1',
    '-U',
    'demo',
    '-d',
    'demo',
    '-c',
    `INSERT INTO "FinancialAccount" (id, "userId", provider, "externalAccountId", "bankName", "accountNumberMasked", "accountName", currency, balance, "balanceStatus", "autoRuleEnabled", "lastSyncedAt", "createdAt", "updatedAt") VALUES ${accounts}`,
  ]);
  return page.context().storageState();
}

async function ledgerShots(browser) {
  let storageState;
  await session(browser, desktop, async (page) => {
    storageState = await seedLedger(page);
    for (const [name, path] of [
      ['overview', '/dashboard'],
      ['cash-flow', '/cashflow'],
      ['budget', '/budget'],
      ['loans', '/loan'],
    ]) {
      await open(page, ledger + path);
      await save('ledger', name, await page.screenshot());
    }
  });
  await session(browser, { ...phone, storageState }, async (page) => {
    await open(page, `${ledger}/dashboard`);
    // The month's spending, below the position summary.
    await page
      .getByText('Spending this month')
      .evaluate((element) => element.scrollIntoView({ block: 'start' }));
    await page.evaluate(() => window.scrollBy(0, -100));
    await page.waitForTimeout(800);
    await save('ledger', 'overview-mobile', await page.screenshot(), 'tall');
  });
}

/** Approved demo captures from the product repository, by published name. */
const photoboothShots = {
  'booth-welcome': 'docs/img/ux2/01-welcome-landscape.png',
  'guest-looks': 'docs/img/pe4/vibe-landscape.png',
  'enhancement-studio': 'docs/img/pe3.1/studio-split-1920x1080.jpg',
};
/** Captures the product's website publishes, on its webpage branch. */
const photoboothSiteShots = {
  'booth-frames': 'src/assets/screenshots/booth-frames.en.png',
  'booth-result': 'src/assets/screenshots/booth-result.en.png',
  'studio-dashboard': 'src/assets/screenshots/studio-dashboard.en.png',
};

async function photoboothImages() {
  for (const [ref, shots] of [
    ['origin/master', photoboothShots],
    ['origin/webpage', photoboothSiteShots],
  ])
    for (const [name, path] of Object.entries(shots))
      await save(
        'photobooth',
        name,
        execFileSync('git', ['-C', photobooth, 'show', `${ref}:${path}`], {
          maxBuffer: 32 * 1024 * 1024,
        }),
      );
}

const jobs = {
  fate,
  trading,
  ledger: ledgerShots,
  photobooth: photoboothImages,
};
const wanted = process.argv.slice(2);
const browser = await chromium.launch();
try {
  for (const name of wanted.length ? wanted : Object.keys(jobs)) {
    if (!jobs[name]) throw new Error(`Unknown product: ${name}`);
    await jobs[name](browser);
  }
} finally {
  await browser.close();
}
