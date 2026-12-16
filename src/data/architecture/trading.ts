import { source } from './sources';
import { lifecycleLayouts, tradingSystemLayouts } from './layouts/trading';
import { text, type Diagram } from './types';

export const tradingSystem: Diagram = {
  id: 'trading-system',
  number: '04',
  product: 'trading',
  title: text('Trading Bot architecture', 'Kiến trúc Trading Bot'),
  description: text(
    'The operator system behind the trading work: one service analyses, one decides and one talks to the broker. It is separate from the public knowledge site.',
    'Hệ vận hành phía sau mảng giao dịch: một dịch vụ phân tích, một quyết định và một làm việc với sàn. Hệ này tách khỏi trang kiến thức công khai.',
  ),
  principle: text(
    'One service owns each decision. Separate the live market-data plane from the durable business-event plane.',
    'Mỗi quyết định thuộc về một dịch vụ. Tách luồng dữ liệu thị trường trực tiếp khỏi luồng sự kiện nghiệp vụ bền vững.',
  ),
  nodes: [
    {
      id: 'broker',
      type: 'external',
      name: text('Broker', 'Sàn'),
      tech: 'cTrader',
      lines: [text('Open API', 'Open API')],
      responsibility: text(
        'Provides market data and executes orders.',
        'Cung cấp dữ liệu thị trường và khớp lệnh.',
      ),
    },
    {
      id: 'executor',
      type: 'service',
      name: 'ctrader-engine',
      tech: '.NET 8',
      lines: [
        text('Market feed and orders', 'Dữ liệu giá và đặt lệnh'),
        text('Positions, reconciliation', 'Vị thế, đối soát'),
        text('Final exposure fence', 'Chốt chặn rủi ro cuối'),
      ],
      responsibility: text(
        'The only service that talks to the broker. It sizes on live equity, applies the last exposure check, submits and reconciles.',
        'Dịch vụ duy nhất làm việc với sàn. Tính khối lượng theo vốn thực, kiểm tra rủi ro lần cuối, gửi lệnh và đối soát.',
      ),
    },
    {
      id: 'redis',
      type: 'cache',
      name: 'Redis',
      lines: [
        text('Live: bars, spot, zones,', 'Trực tiếp: nến, giá, vùng,'),
        text('plans, state, locks', 'kế hoạch, trạng thái, khóa'),
      ],
      responsibility: text(
        'Owns live operational data: closed bars, spot prices, the zone book, trade plans, plan state and locks.',
        'Giữ dữ liệu vận hành trực tiếp: nến đã đóng, giá, sổ vùng, kế hoạch lệnh, trạng thái và khóa.',
      ),
    },
    {
      id: 'analysis',
      type: 'service',
      name: 'analysis-engine',
      tech: 'Go',
      lines: [
        text('Structure, liquidity, zones', 'Cấu trúc, thanh khoản'),
        text('Sessions and strategies', 'Vùng, phiên, chiến lược'),
        text('Opportunity lifecycle', 'Vòng đời cơ hội'),
      ],
      responsibility: text(
        'Owns all technical market analysis. It has no account risk, exposure, messaging or broker access.',
        'Sở hữu toàn bộ phân tích kỹ thuật. Không nắm rủi ro tài khoản, tin nhắn hay kết nối sàn.',
      ),
    },
    {
      id: 'kafka',
      type: 'broker',
      name: 'Kafka',
      lines: [
        text('Durable', 'Sự kiện cơ hội'),
        text('lifecycle events', 'bền vững'),
      ],
      responsibility: text(
        'Carries durable opportunity lifecycle events. It carries no ticks, candles or orders.',
        'Chở sự kiện vòng đời cơ hội bền vững. Không chở tick, nến hay lệnh.',
      ),
    },
    {
      id: 'bot',
      type: 'service',
      name: 'algo-bot',
      tech: 'Python',
      lines: [
        text('Admission, arbitration', 'Sàng lọc, phân xử'),
        text('Exposure and risk policy', 'Chính sách rủi ro'),
        text('Builds the trade plan', 'Lập kế hoạch lệnh'),
      ],
      responsibility: text(
        'Decides which opportunity becomes a plan. It does not scan the market or rebuild the analysis.',
        'Quyết định cơ hội nào thành kế hoạch. Không tự quét thị trường hay dựng lại phân tích.',
      ),
    },
    {
      id: 'postgres',
      type: 'database',
      name: 'PostgreSQL',
      lines: [text('Ledger, journal', 'Sổ lệnh, nhật ký')],
      responsibility: text(
        'Owns durable business history: opportunities, trades, fills, results and the journal. It is not live execution state.',
        'Giữ lịch sử nghiệp vụ bền vững: cơ hội, giao dịch, khớp lệnh, kết quả, nhật ký. Không phải trạng thái khớp lệnh trực tiếp.',
      ),
    },
    {
      id: 'telegram',
      type: 'external',
      name: 'Telegram',
      lines: [text('Control, alerts', 'Điều khiển, báo')],
      responsibility: text(
        'Operator controls, alerts and notifications.',
        'Điều khiển của người vận hành, cảnh báo và thông báo.',
      ),
    },
  ],
  connections: [
    {
      id: 'market',
      from: 'broker',
      to: 'executor',
      type: 'data',
      label: text('market data', 'dữ liệu giá'),
      step: 1,
    },
    {
      id: 'bars',
      from: 'executor',
      to: 'redis',
      type: 'data',
      label: text('bars, spot', 'nến, giá'),
      step: 2,
    },
    {
      id: 'wake',
      from: 'redis',
      to: 'analysis',
      type: 'event',
      label: text('bar close', 'đóng nến'),
      step: 3,
    },
    {
      id: 'publish',
      from: 'analysis',
      to: 'kafka',
      type: 'event',
      label: text('lifecycle events', 'sự kiện vòng đời'),
      step: 4,
    },
    {
      id: 'consume',
      from: 'kafka',
      to: 'bot',
      type: 'event',
      label: text('consumes', 'tiêu thụ'),
    },
    {
      id: 'plan',
      from: 'bot',
      to: 'redis',
      type: 'command',
      label: text('trade plan', 'kế hoạch'),
      step: 5,
    },
    {
      id: 'claim',
      from: 'redis',
      to: 'executor',
      type: 'command',
      label: text('plan', 'kế hoạch'),
      step: 6,
    },
    {
      id: 'orders',
      from: 'executor',
      to: 'broker',
      type: 'command',
      label: text('orders', 'đặt lệnh'),
      step: 6,
    },
    {
      id: 'state',
      from: 'redis',
      to: 'bot',
      type: 'feedback',
      label: text('plan state', 'trạng thái'),
      step: 7,
    },
    {
      id: 'ledger',
      from: 'bot',
      to: 'postgres',
      type: 'data',
      label: text('records', 'ghi sổ'),
    },
    {
      id: 'notify',
      from: 'bot',
      to: 'telegram',
      type: 'request',
      label: text('alerts and control', 'báo và điều khiển'),
    },
  ],
  boundaries: [
    {
      id: 'runtime',
      kind: 'runtime',
      label: text('Trading Bot · private', 'Trading Bot · riêng tư'),
      nodes: ['executor', 'redis', 'analysis', 'kafka', 'bot', 'postgres'],
    },
  ],
  steps: [
    text(
      'Market data arrives through the cTrader Open API.',
      'Dữ liệu thị trường đến qua cTrader Open API.',
    ),
    text(
      'The execution service writes closed bars and spot prices to Redis.',
      'Dịch vụ thực thi ghi nến đã đóng và giá hiện tại vào Redis.',
    ),
    text(
      'A bar-close event wakes the Go analysis engine.',
      'Sự kiện đóng nến đánh thức bộ phân tích viết bằng Go.',
    ),
    text(
      'The engine publishes opportunity lifecycle events to Kafka.',
      'Bộ phân tích phát sự kiện vòng đời cơ hội lên Kafka.',
    ),
    text(
      'The Algo Bot weighs admission, arbitration and risk, then writes a trade plan.',
      'Algo Bot sàng lọc, phân xử, kiểm tra rủi ro rồi ghi kế hoạch lệnh.',
    ),
    text(
      'The execution service claims the plan, sizes on live equity, applies the final exposure fence and submits.',
      'Dịch vụ thực thi nhận kế hoạch, tính khối lượng theo vốn thực, chốt chặn rủi ro cuối rồi gửi lệnh.',
    ),
    text(
      'Plan state returns to the Algo Bot for notifications and the journal.',
      'Trạng thái kế hoạch trả về Algo Bot để thông báo và ghi nhật ký.',
    ),
  ],
  rules: [
    text(
      'Go owns all technical market analysis; Python never scans or rebuilds it.',
      'Go sở hữu toàn bộ phân tích kỹ thuật; Python không tự quét hay dựng lại.',
    ),
    text(
      'Redis owns live operational data; Kafka carries durable lifecycle events only.',
      'Redis giữ dữ liệu vận hành trực tiếp; Kafka chỉ chở sự kiện vòng đời bền vững.',
    ),
    text(
      'The cTrader engine is the sole service that reaches the broker.',
      'Chỉ bộ thực thi cTrader được kết nối tới sàn.',
    ),
    text(
      'PostgreSQL owns business history, not live execution state.',
      'PostgreSQL giữ lịch sử nghiệp vụ, không giữ trạng thái khớp lệnh trực tiếp.',
    ),
  ],
  layouts: tradingSystemLayouts,
  sources: [
    source(
      'apexvoid-trading-bot',
      'docs/architecture.md',
      'docs/redis-contract.md',
      'docs/transport/kafka.md',
      'docs/execution.md',
      'docker-compose.yml',
    ),
  ],
};

export const tradingLifecycle: Diagram = {
  id: 'trading-lifecycle',
  number: '05',
  product: 'trading',
  title: text('Trading opportunity lifecycle', 'Vòng đời một cơ hội'),
  description: text(
    'How an observation in closed market data becomes, or does not become, an order. A technical end, a refusal and an order outcome are different things.',
    'Một quan sát trên dữ liệu đã đóng trở thành, hoặc không trở thành, một lệnh như thế nào. Hết hiệu lực kỹ thuật, bị từ chối và kết quả lệnh là ba chuyện khác nhau.',
  ),
  principle: text(
    'Analysis proposes; execution authority is separate, checked again and reconciled.',
    'Phân tích chỉ đề xuất; quyền thực thi tách riêng, được kiểm lại và đối soát.',
  ),
  nodes: [
    {
      id: 'data',
      type: 'state',
      name: text('Closed market data', 'Dữ liệu đã đóng'),
      responsibility: text(
        'Analysis starts from closed bars only.',
        'Phân tích chỉ bắt đầu từ nến đã đóng.',
      ),
    },
    {
      id: 'analyse',
      type: 'service',
      name: text('Analysis', 'Phân tích'),
      tech: 'Go',
      lines: [text('Strategies', 'Chiến lược')],
      responsibility: text(
        'Finds structure and setups. It is the only author of an opportunity.',
        'Tìm cấu trúc và thiết lập. Là nơi duy nhất tạo ra cơ hội.',
      ),
    },
    {
      id: 'opportunity',
      type: 'state',
      name: text('Opportunity', 'Cơ hội'),
      lines: [text('Created, then active', 'Tạo, rồi hiệu lực')],
      responsibility: text(
        'Has an identity and a lifecycle. Seeing it again produces no second event.',
        'Có định danh và vòng đời. Thấy lại không sinh thêm sự kiện.',
      ),
    },
    {
      id: 'kafka',
      type: 'broker',
      name: 'Kafka',
      lines: [text('At-least-once', 'Ít nhất một lần')],
      responsibility: text(
        'Delivers lifecycle events at least once, so consumers must be idempotent.',
        'Giao sự kiện ít nhất một lần, nên bên nhận phải lặp lại an toàn.',
      ),
    },
    {
      id: 'ended',
      type: 'state',
      name: text('Invalidated or expired', 'Vô hiệu hoặc hết hạn'),
      lines: [text('Technical end', 'Kết thúc về kỹ thuật')],
      responsibility: text(
        'The analysis withdraws the idea. Unfilled orders are cancelled; an open position keeps its own protection.',
        'Phân tích rút lại ý tưởng. Lệnh chưa khớp bị hủy; vị thế đang mở giữ nguyên bảo vệ của nó.',
      ),
    },
    {
      id: 'admission',
      type: 'service',
      name: text('Admission', 'Sàng lọc'),
      lines: [text('One winner per idea', 'Mỗi ý tưởng một bản')],
      responsibility: text(
        'Stores the opportunity idempotently, checks it is still eligible and arbitrates between candidates for the same idea.',
        'Ghi cơ hội một cách lặp an toàn, kiểm còn đủ điều kiện và phân xử giữa các ứng viên cùng ý tưởng.',
      ),
    },
    {
      id: 'risk',
      type: 'service',
      name: text('Exposure and risk', 'Phơi nhiễm, rủi ro'),
      lines: [text('Unknown fails closed', 'Không rõ thì chặn')],
      responsibility: text(
        'Applies account policy. When it cannot tell, it refuses.',
        'Áp chính sách tài khoản. Khi không xác định được thì từ chối.',
      ),
    },
    {
      id: 'plan',
      type: 'cache',
      name: 'TradePlan',
      lines: [text('One per opportunity', 'Một cho mỗi cơ hội')],
      responsibility: text(
        'The instruction to execute, written to a Redis stream with a marker that stops it being published twice.',
        'Chỉ thị thực thi, ghi vào Redis stream kèm dấu chặn phát trùng.',
      ),
    },
    {
      id: 'held',
      type: 'state',
      name: text('Refused or held back', 'Từ chối hoặc giữ lại'),
      lines: [text('With a reason code', 'Kèm mã lý do')],
      responsibility: text(
        'No plan is written. The opportunity may still be technically valid.',
        'Không có kế hoạch nào được ghi. Cơ hội có thể vẫn đúng về kỹ thuật.',
      ),
    },
    {
      id: 'claim',
      type: 'service',
      name: text('Executor claim', 'Bộ thực thi nhận'),
      lines: [text('Validate, then persist', 'Kiểm, rồi lưu')],
      responsibility: text(
        'Claims a plan once, validates it and persists it so a restart resumes instead of repeating.',
        'Nhận kế hoạch một lần, kiểm tra và lưu để khi khởi động lại thì làm tiếp chứ không lặp.',
      ),
    },
    {
      id: 'execution',
      type: 'external',
      name: text('Broker execution', 'Khớp tại sàn'),
      lines: [text('Orders and fills', 'Lệnh và khớp')],
      responsibility: text(
        'The broker holds the orders and positions.',
        'Sàn giữ lệnh và vị thế.',
      ),
    },
    {
      id: 'reconcile',
      type: 'database',
      name: text('Reconciliation', 'Đối soát'),
      lines: [text('Books from broker', 'Ghi sổ theo sàn')],
      responsibility: text(
        'Books each closed position from the broker’s own record and compares the totals with the account.',
        'Ghi mỗi vị thế đã đóng theo bản ghi của sàn và đối chiếu tổng với tài khoản.',
      ),
    },
    {
      id: 'orderend',
      type: 'state',
      name: text('Rejected or cancelled', 'Bị loại hoặc hủy'),
      lines: [text('Order lifecycle', 'Vòng đời của lệnh')],
      responsibility: text(
        'The order can be rejected, cancelled or expire unfilled; that is recorded against the plan.',
        'Lệnh có thể bị loại, hủy hoặc hết hạn khi chưa khớp; điều đó được ghi vào kế hoạch.',
      ),
    },
  ],
  connections: [
    {
      id: 'read',
      from: 'data',
      to: 'analyse',
      type: 'data',
      label: text('closed bars', 'nến đã đóng'),
      step: 1,
    },
    {
      id: 'create',
      from: 'analyse',
      to: 'opportunity',
      type: 'data',
      label: text('creates', 'tạo'),
      step: 2,
    },
    {
      id: 'emit',
      from: 'opportunity',
      to: 'kafka',
      type: 'event',
      label: text('publishes', 'phát'),
      step: 3,
    },
    {
      id: 'consume',
      from: 'kafka',
      to: 'admission',
      type: 'event',
      label: text('consumes', 'tiêu thụ'),
      step: 4,
    },
    {
      id: 'eligible',
      from: 'admission',
      to: 'risk',
      type: 'request',
      label: text('winner', 'bản được chọn'),
      step: 5,
    },
    {
      id: 'accepted',
      from: 'risk',
      to: 'plan',
      type: 'command',
      label: text('accepted', 'chấp nhận'),
      step: 6,
    },
    {
      id: 'take',
      from: 'plan',
      to: 'claim',
      type: 'command',
      label: text('claimed once', 'nhận một lần'),
      step: 7,
    },
    {
      id: 'submit',
      from: 'claim',
      to: 'execution',
      type: 'command',
      label: text('submits', 'gửi lệnh'),
      step: 8,
    },
    {
      id: 'deals',
      from: 'execution',
      to: 'reconcile',
      type: 'feedback',
      label: text('deals', 'giao dịch khớp'),
      step: 9,
    },
    {
      id: 'terminal',
      from: 'opportunity',
      to: 'ended',
      type: 'event',
      label: text('invalidated or expired', 'vô hiệu hoặc hết hạn'),
    },
    {
      id: 'withdraw',
      from: 'ended',
      to: 'claim',
      type: 'command',
      label: text('durable cancel intent', 'ý định hủy được lưu bền'),
    },
    {
      id: 'not-admitted',
      from: 'admission',
      to: 'held',
      type: 'feedback',
      label: text('not admitted', 'không nhận'),
    },
    {
      id: 'refused',
      from: 'risk',
      to: 'held',
      type: 'feedback',
      label: text('refused', 'từ chối'),
    },
    {
      id: 'order-ended',
      from: 'claim',
      to: 'orderend',
      type: 'feedback',
      label: text('order not filled', 'lệnh không khớp'),
    },
  ],
  steps: [
    text(
      'A bar closes and the analysis reads it.',
      'Một cây nến đóng và bộ phân tích đọc nó.',
    ),
    text(
      'A strategy creates an opportunity with a stable identity.',
      'Chiến lược tạo cơ hội với định danh ổn định.',
    ),
    text(
      'The change is published to Kafka, retrying until it is accepted.',
      'Thay đổi được phát lên Kafka, thử lại cho tới khi được nhận.',
    ),
    text(
      'The Algo Bot stores it idempotently and acknowledges only after the write.',
      'Algo Bot ghi một cách lặp an toàn và chỉ xác nhận sau khi ghi xong.',
    ),
    text(
      'Eligible candidates are arbitrated: one winner for one idea.',
      'Các ứng viên đủ điều kiện được phân xử: mỗi ý tưởng một bản.',
    ),
    text(
      'Account exposure and risk policy accept or refuse it.',
      'Chính sách phơi nhiễm và rủi ro tài khoản chấp nhận hoặc từ chối.',
    ),
    text(
      'The executor claims the plan once and checks it again.',
      'Bộ thực thi nhận kế hoạch đúng một lần và kiểm lại.',
    ),
    text('Orders go to the broker.', 'Lệnh được gửi tới sàn.'),
    text(
      'Outcomes are booked from the broker’s records and reconciled.',
      'Kết quả được ghi theo bản ghi của sàn và đối soát.',
    ),
  ],
  rules: [
    text(
      'Delivery is at least once, so every consumer must be safe to repeat.',
      'Sự kiện giao ít nhất một lần, nên mọi bên nhận phải lặp lại an toàn.',
    ),
    text(
      'Duplicate plans are prevented before publication and again by a single claim.',
      'Kế hoạch trùng bị chặn trước khi phát và thêm lần nữa bởi việc chỉ nhận một lần.',
    ),
    text(
      'A cancellation withdraws unfilled orders; it never closes an open position.',
      'Hủy chỉ rút lệnh chưa khớp; không bao giờ đóng vị thế đang mở.',
    ),
  ],
  layouts: lifecycleLayouts,
  sources: [
    source(
      'apexvoid-trading-bot',
      'docs/analysis-engine.md',
      'docs/architecture.md',
      'docs/execution.md',
      'docs/transport/kafka.md',
      'docs/settlement.md',
    ),
  ],
};
