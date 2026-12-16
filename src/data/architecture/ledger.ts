import { source } from './sources';
import { bankSyncLayouts, ledgerLayouts } from './layouts/ledger';
import { text, type Diagram } from './types';

export const ledger: Diagram = {
  id: 'ledger',
  number: '06',
  product: 'ledger',
  title: text('Ledger architecture', 'Kiến trúc Ledger'),
  description: text(
    'A web application for personal cash flow, budgets, net worth, loans, savings and reports. The browser only ever talks to Ledger.',
    'Ứng dụng web quản lý dòng tiền, ngân sách, tài sản ròng, khoản vay, tiết kiệm và báo cáo. Trình duyệt chỉ nói chuyện với Ledger.',
  ),
  principle: text(
    'Financial calculations, credentials and authorization remain behind the backend boundary.',
    'Tính toán tài chính, thông tin xác thực và phân quyền nằm sau ranh giới backend.',
  ),
  nodes: [
    {
      id: 'browser',
      type: 'client',
      name: text('Browser', 'Trình duyệt'),
      lines: [text('React app', 'Ứng dụng React')],
      responsibility: text(
        'Shows the data and collects input. It holds no provider credential.',
        'Hiển thị dữ liệu và nhận thao tác. Không giữ thông tin xác thực của nhà cung cấp.',
      ),
    },
    {
      id: 'frontend',
      type: 'service',
      name: text('Web container', 'Container web'),
      tech: 'Nginx · React',
      lines: [text('Static files, /api', 'Tệp tĩnh, /api')],
      responsibility: text(
        'Serves the application and proxies /api to the backend on the same origin.',
        'Phát ứng dụng và chuyển tiếp /api tới backend trên cùng tên miền.',
      ),
    },
    {
      id: 'backend',
      type: 'service',
      name: text('API', 'API'),
      tech: 'FastAPI',
      lines: [
        text('Sign-in and ownership', 'Đăng nhập, quyền sở hữu'),
        text('Cash flow, budget, net worth', 'Dòng tiền, ngân sách, tài sản'),
        text('Loans, savings, accounts', 'Khoản vay, tiết kiệm, tài khoản'),
        text('Reports', 'Báo cáo'),
      ],
      responsibility: text(
        'Signed session sign-in, per-user ownership of every record, all calculations, provider calls and database migrations.',
        'Đăng nhập bằng phiên có ký, mọi bản ghi thuộc đúng người dùng, mọi phép tính, gọi nhà cung cấp và migration cơ sở dữ liệu.',
      ),
    },
    {
      id: 'close',
      type: 'service',
      name: text('Month-close task', 'Chốt sổ tháng'),
      lines: [text('Checks every hour', 'Kiểm tra mỗi giờ')],
      responsibility: text(
        'Inside the backend process: snapshots the last complete month and refreshes it when data changes.',
        'Nằm trong tiến trình backend: chụp số liệu tháng đã trọn và cập nhật khi dữ liệu đổi.',
      ),
    },
    {
      id: 'database',
      type: 'database',
      name: 'PostgreSQL',
      lines: [text('Each user’s records', 'Sổ sách từng người dùng')],
      responsibility: text('The system of record.', 'Nơi lưu dữ liệu gốc.'),
    },
    {
      id: 'sepay',
      type: 'external',
      name: 'SePay',
      lines: [
        text('Bank activity', 'Biến động'),
        text('and balances', 'và số dư'),
      ],
      responsibility: text(
        'Reports account activity and balances. Ledger only reads; it cannot move money.',
        'Báo biến động và số dư tài khoản. Ledger chỉ đọc, không thể chuyển tiền.',
      ),
    },
    {
      id: 'rates',
      type: 'external',
      name: 'Frankfurter',
      lines: [text('Historical FX', 'Tỷ giá lịch sử')],
      responsibility: text(
        'Supplies historical exchange rates.',
        'Cung cấp tỷ giá trong quá khứ.',
      ),
    },
  ],
  connections: [
    {
      id: 'load',
      from: 'browser',
      to: 'frontend',
      type: 'request',
      label: text('HTTPS', 'HTTPS'),
      step: 1,
    },
    {
      id: 'api',
      from: 'frontend',
      to: 'backend',
      type: 'request',
      label: text('/api', '/api'),
      step: 2,
    },
    {
      id: 'store',
      from: 'backend',
      to: 'database',
      type: 'data',
      label: text('records', 'bản ghi'),
      step: 3,
    },
    {
      id: 'snapshot',
      from: 'close',
      to: 'backend',
      type: 'command',
      label: text('closes months', 'chốt tháng'),
    },
    {
      id: 'lookup',
      from: 'backend',
      to: 'sepay',
      type: 'request',
      label: text('read balance', 'đọc số dư'),
      step: 4,
    },
    {
      id: 'webhook',
      from: 'sepay',
      to: 'backend',
      type: 'event',
      label: text('webhook', 'webhook'),
      step: 5,
    },
    {
      id: 'fx',
      from: 'backend',
      to: 'rates',
      type: 'request',
      label: text('FX rates', 'tỷ giá'),
    },
  ],
  boundaries: [
    {
      id: 'trust',
      kind: 'trust',
      label: text('Backend', 'Backend'),
      nodes: ['backend', 'close', 'database'],
    },
  ],
  steps: [
    text(
      'The browser loads the application over HTTPS.',
      'Trình duyệt tải ứng dụng qua HTTPS.',
    ),
    text(
      'Every read and write goes through /api to the backend, which checks who is asking.',
      'Mọi thao tác đọc ghi đi qua /api tới backend, nơi kiểm tra người yêu cầu.',
    ),
    text(
      'The backend calculates and stores records scoped to that user.',
      'Backend tính toán và lưu bản ghi theo đúng người dùng đó.',
    ),
    text(
      'With a linked account, it reads the balance from SePay.',
      'Nếu đã liên kết tài khoản, nó đọc số dư từ SePay.',
    ),
    text(
      'SePay reports new activity to an authenticated webhook.',
      'SePay báo biến động mới qua webhook có xác thực.',
    ),
  ],
  rules: [
    text(
      'Another user’s record is reported as not found.',
      'Bản ghi của người khác được báo là không tồn tại.',
    ),
    text(
      'Ledger does not control bank accounts and initiates no transactions.',
      'Ledger không điều khiển tài khoản ngân hàng và không tạo giao dịch nào.',
    ),
  ],
  layouts: ledgerLayouts,
  sources: [
    source(
      'apexvoid-ledger',
      'docs/ARCHITECTURE.md',
      'deployment-template/docker-compose.yml.j2',
    ),
  ],
};

export const bankSync: Diagram = {
  id: 'ledger-bank-sync',
  number: '07',
  product: 'ledger',
  title: text('Bank activity synchronisation', 'Đồng bộ biến động ngân hàng'),
  description: text(
    'How a bank movement reaches the reports. Activity arrives by webhook; the balance is read separately.',
    'Một biến động ngân hàng đi tới báo cáo ra sao. Biến động đến qua webhook; số dư được đọc riêng.',
  ),
  principle: text(
    'Accept once, classify carefully, and leave what is uncertain for a person to decide.',
    'Chỉ nhận một lần, phân loại thận trọng, điều gì chưa chắc thì để người dùng quyết định.',
  ),
  nodes: [
    {
      id: 'bank',
      type: 'external',
      name: text('Bank activity', 'Biến động ngân hàng'),
      responsibility: text(
        'Money moves at the bank, outside Ledger.',
        'Tiền dịch chuyển ở ngân hàng, ngoài Ledger.',
      ),
    },
    {
      id: 'sepay',
      type: 'external',
      name: 'SePay',
      lines: [text('Watches accounts', 'Theo dõi tài khoản')],
      responsibility: text(
        'Turns the movement into a webhook call and answers balance lookups.',
        'Chuyển biến động thành lời gọi webhook và trả lời truy vấn số dư.',
      ),
    },
    {
      id: 'endpoint',
      type: 'service',
      name: text('Webhook endpoint', 'Điểm nhận webhook'),
      tech: 'FastAPI',
      lines: [text('Per-account credential', 'Xác thực theo tài khoản')],
      responsibility: text(
        'Matches the linked account and checks that account’s webhook authentication; HMAC-SHA256 is the recommended method.',
        'Đối chiếu tài khoản liên kết và kiểm xác thực webhook của tài khoản đó; khuyến nghị dùng HMAC-SHA256.',
      ),
    },
    {
      id: 'dedupe',
      type: 'service',
      name: text('Validate, deduplicate', 'Kiểm tra, khử trùng'),
      lines: [text('Provider + transaction ID', 'Nhà cung cấp + mã GD')],
      responsibility: text(
        'Rejects malformed events. A repeat of a known transaction is acknowledged without a new record.',
        'Loại sự kiện sai định dạng. Giao dịch đã biết được xác nhận mà không tạo bản ghi mới.',
      ),
    },
    {
      id: 'inbox',
      type: 'database',
      name: text('Activity inbox', 'Hộp biến động'),
      lines: [text('Reviewable', 'Có thể xem lại')],
      responsibility: text(
        'Keeps every accepted event, including ambiguous and unmatched ones.',
        'Giữ mọi sự kiện đã nhận, cả loại mơ hồ hoặc chưa khớp.',
      ),
    },
    {
      id: 'classify',
      type: 'service',
      name: text('Categorisation', 'Phân loại'),
      lines: [text('Your rule, or review', 'Theo luật, hoặc xem tay')],
      responsibility: text(
        'A literal text rule on the account can create one expense; otherwise the event waits for review.',
        'Luật so khớp chữ trên tài khoản có thể tạo một khoản chi; nếu không, sự kiện chờ xem lại.',
      ),
    },
    {
      id: 'records',
      type: 'database',
      name: text('Financial records', 'Sổ tài chính'),
      tech: 'PostgreSQL',
      responsibility: text(
        'Transfers, swaps, loan repayments and savings moves are not counted as income or expense.',
        'Chuyển khoản nội bộ, hoán đổi, trả nợ vay và chuyển tiết kiệm không tính là thu hay chi.',
      ),
    },
    {
      id: 'views',
      type: 'client',
      name: text('Reports', 'Báo cáo'),
      lines: [text('Cash flow, net worth', 'Dòng tiền, tài sản ròng')],
      responsibility: text(
        'Cash flow and net worth are computed without counting the same money twice.',
        'Dòng tiền và tài sản ròng được tính mà không đếm trùng.',
      ),
    },
    {
      id: 'balance',
      type: 'service',
      name: text('Balance sync', 'Đồng bộ số dư'),
      lines: [text('Read-only, throttled', 'Chỉ đọc, giãn nhịp')],
      responsibility: text(
        'Reads the current balance at a limited rate. If it fails, the last value is kept and marked stale.',
        'Đọc số dư hiện tại với tần suất giới hạn. Nếu lỗi, giữ giá trị cũ và đánh dấu đã cũ.',
      ),
    },
  ],
  connections: [
    {
      id: 'movement',
      from: 'bank',
      to: 'sepay',
      type: 'data',
      label: text('movement', 'biến động'),
      step: 1,
    },
    {
      id: 'call',
      from: 'sepay',
      to: 'endpoint',
      type: 'event',
      label: text('webhook', 'webhook'),
      step: 2,
    },
    {
      id: 'check',
      from: 'endpoint',
      to: 'dedupe',
      type: 'request',
      label: text('authenticated', 'đã xác thực'),
      step: 3,
    },
    {
      id: 'accept',
      from: 'dedupe',
      to: 'inbox',
      type: 'data',
      label: text('new event', 'sự kiện mới'),
      step: 4,
    },
    {
      id: 'sort',
      from: 'inbox',
      to: 'classify',
      type: 'data',
      label: text('match', 'đối khớp'),
      step: 5,
    },
    {
      id: 'post',
      from: 'classify',
      to: 'records',
      type: 'data',
      label: text('record', 'ghi sổ'),
    },
    {
      id: 'report',
      from: 'records',
      to: 'views',
      type: 'data',
      label: text('summaries', 'tổng hợp'),
      step: 6,
    },
    {
      id: 'trigger',
      from: 'endpoint',
      to: 'balance',
      type: 'command',
      label: text('if due', 'khi tới hạn'),
    },
    {
      id: 'query',
      from: 'balance',
      to: 'sepay',
      type: 'request',
      label: text('balance lookup', 'hỏi số dư'),
      step: 7,
    },
    {
      id: 'verified',
      from: 'balance',
      to: 'views',
      type: 'data',
      label: text('verified balance', 'số dư đã xác minh'),
    },
  ],
  steps: [
    text('Money moves at the bank.', 'Tiền dịch chuyển tại ngân hàng.'),
    text('SePay calls Ledger’s webhook.', 'SePay gọi webhook của Ledger.'),
    text(
      'The request is authenticated for the linked account.',
      'Yêu cầu được xác thực theo tài khoản liên kết.',
    ),
    text(
      'A valid event not seen before is stored once.',
      'Sự kiện hợp lệ chưa từng thấy được lưu đúng một lần.',
    ),
    text(
      'A rule categorises it, or it waits for review.',
      'Một luật phân loại nó, hoặc nó chờ xem lại.',
    ),
    text(
      'Records feed cash flow and net worth.',
      'Sổ sách đưa vào dòng tiền và tài sản ròng.',
    ),
    text(
      'Separately, the balance is read and verified.',
      'Tách riêng, số dư được đọc và xác minh.',
    ),
  ],
  rules: [
    text(
      'Ledger reads activity and balances; it cannot move money.',
      'Ledger đọc biến động và số dư; không thể chuyển tiền.',
    ),
    text(
      'Balance synchronisation does not depend on any single webhook delivery.',
      'Đồng bộ số dư không phụ thuộc vào một lần gửi webhook nào.',
    ),
  ],
  layouts: bankSyncLayouts,
  sources: [
    source(
      'apexvoid-ledger',
      'docs/ARCHITECTURE.md',
      'backend/app/routers/sepay_webhook.py',
      'backend/app/bank_activity.py',
    ),
  ],
};
