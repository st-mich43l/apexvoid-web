import { source } from './sources';
import { fateLayouts } from './layouts/fate';
import { text, type Diagram } from './types';

export const fate: Diagram = {
  id: 'fate',
  number: '08',
  product: 'fate',
  title: text(
    'Fate calculation and analysis',
    'Tính toán và phân tích của Fate',
  ),
  description: text(
    'How a birth date becomes a chart, an analysis and a narrative, as three separate concerns. Astrological interpretation is a cultural tradition, not scientific prediction.',
    'Ngày giờ sinh trở thành lá số, phân tích và lời luận ra sao, tách thành ba phần việc. Luận giải tử vi là truyền thống văn hóa, không phải dự báo khoa học.',
  ),
  principle: text(
    'Deterministic chart calculation, analytical interpretation and narrative generation remain separate concerns.',
    'Lập lá số tất định, phân tích diễn giải và sinh lời luận là ba phần việc tách biệt.',
  ),
  nodes: [
    {
      id: 'input',
      type: 'client',
      name: text('Chart interface', 'Giao diện lá số'),
      tech: 'SvelteKit · React',
      lines: [text('Birth details', 'Thông tin ngày sinh')],
      responsibility: text(
        'Collects the birth details and shows results. A new workspace and compatibility screens share one core.',
        'Nhận thông tin sinh và hiển thị kết quả. Giao diện mới và màn hình tương thích dùng chung một lõi.',
      ),
    },
    {
      id: 'validate',
      type: 'service',
      name: text('Input validation', 'Kiểm tra đầu vào'),
      lines: [text('One entry point', 'Một cửa vào')],
      responsibility: text(
        'Every calculation passes through the same validated input.',
        'Mọi phép tính đều đi qua cùng một đầu vào đã kiểm.',
      ),
    },
    {
      id: 'calendar',
      type: 'service',
      name: text('Calendar', 'Lịch pháp'),
      lines: [text('Lunar, time', 'Âm lịch, giờ')],
      responsibility: text(
        'Calendar conversion and shared calculation primitives.',
        'Quy đổi lịch và các phép tính nền dùng chung.',
      ),
    },
    {
      id: 'school',
      type: 'service',
      name: text('School rules', 'Luật phái'),
      lines: [text('Per school', 'Theo từng phái')],
      responsibility: text(
        'Nam Phái and Trung Châu keep their own explicit policies.',
        'Nam Phái và Trung Châu giữ luật riêng, ghi rõ ràng.',
      ),
    },
    {
      id: 'core',
      type: 'service',
      name: text('Calculation Core', 'Lõi an sao'),
      tech: 'TypeScript',
      lines: [text('Deterministic', 'Tất định')],
      responsibility: text(
        'Places the chart in the browser. The same input gives the same chart; the server calculates no placements.',
        'An sao ngay trong trình duyệt. Cùng đầu vào cho cùng lá số; máy chủ không tính vị trí sao.',
      ),
    },
    {
      id: 'chart',
      type: 'database',
      name: 'ChartData',
      lines: [text('Physical facts', 'Dữ kiện lá số')],
      responsibility: text(
        'The facts of the chart, separate from any opinion about them.',
        'Các dữ kiện của lá số, tách khỏi mọi nhận định về chúng.',
      ),
    },
    {
      id: 'knowledge',
      type: 'database',
      name: text('Knowledge', 'Tri thức'),
      lines: [text('Versioned doctrine', 'Lý thuyết có phiên bản')],
      responsibility: text(
        'Versioned rules of interpretation. Research candidates are not part of production.',
        'Quy tắc luận giải có đánh phiên bản. Nội dung đang nghiên cứu không vào production.',
      ),
    },
    {
      id: 'analysis',
      type: 'service',
      name: text('Analysis Core', 'Lõi phân tích'),
      lines: [text('Facts into evidence', 'Dữ kiện thành luận cứ')],
      responsibility: text(
        'Combines chart facts with released knowledge into evidence.',
        'Ghép dữ kiện với tri thức đã phát hành thành luận cứ.',
      ),
    },
    {
      id: 'contracts',
      type: 'service',
      name: text('Released results', 'Kết quả phát hành'),
      lines: [text('Stable contracts', 'Hợp đồng ổn định')],
      responsibility: text(
        'Only released analysis surfaces are exposed, some of them labelled experimental.',
        'Chỉ đưa ra các phần phân tích đã phát hành, một số được ghi là thử nghiệm.',
      ),
    },
    {
      id: 'views',
      type: 'client',
      name: text('Presentation', 'Trình bày'),
      lines: [text('Chart, radar, detail', 'Lá số, radar, chi tiết')],
      responsibility: text(
        'Draws the results. It adds no score of its own.',
        'Vẽ kết quả. Không tự thêm điểm số.',
      ),
    },
    {
      id: 'narrative',
      type: 'service',
      name: text('Narrative API', 'API luận giải'),
      tech: 'FastAPI',
      lines: [text('Prompt, limits', 'Prompt, giới hạn')],
      responsibility: text(
        'Selects knowledge and school policy, builds the prompt and limits the rate. It is not a scoring authority.',
        'Chọn tri thức và luật phái, dựng prompt và giới hạn tần suất. Không có quyền chấm điểm.',
      ),
    },
    {
      id: 'model',
      type: 'external',
      name: 'Gemini',
      lines: [text('Writes the prose', 'Viết lời luận')],
      responsibility: text(
        'Writes explanatory text from the chart and the question, streamed back. Supported for Nam Phái only. It computes no chart and no score.',
        'Viết lời diễn giải từ lá số và câu hỏi, trả về dạng luồng. Chỉ hỗ trợ Nam Phái. Không tính lá số hay điểm.',
      ),
    },
    {
      id: 'mongo',
      type: 'database',
      name: 'MongoDB',
      lines: [text('Some observations', 'Một số ghi nhận')],
      responsibility: text(
        'When recording is enabled, stores some chart-derived observations and the kind of event a user reports, under a keyed identifier. It never stores the user’s own words.',
        'Khi bật ghi nhận, lưu một số quan sát từ lá số và loại sự kiện người dùng tự kể, theo mã có khóa. Không lưu nguyên văn lời kể.',
      ),
    },
  ],
  connections: [
    {
      id: 'submit',
      from: 'input',
      to: 'validate',
      type: 'request',
      label: text('birth details', 'thông tin sinh'),
      step: 1,
    },
    {
      id: 'validated',
      from: 'validate',
      to: 'core',
      type: 'data',
      label: text('validated input', 'đầu vào đã kiểm'),
      step: 2,
    },
    {
      id: 'dates',
      from: 'calendar',
      to: 'core',
      type: 'data',
      label: text('dates', 'ngày giờ'),
    },
    {
      id: 'policy',
      from: 'school',
      to: 'core',
      type: 'data',
      label: text('policy', 'luật'),
    },
    {
      id: 'place',
      from: 'core',
      to: 'chart',
      type: 'data',
      label: text('chart', 'lá số'),
      step: 3,
    },
    {
      id: 'facts',
      from: 'chart',
      to: 'analysis',
      type: 'data',
      label: text('facts', 'dữ kiện'),
      step: 4,
    },
    {
      id: 'doctrine',
      from: 'knowledge',
      to: 'analysis',
      type: 'data',
      label: text('rules', 'quy tắc'),
    },
    {
      id: 'release',
      from: 'analysis',
      to: 'contracts',
      type: 'data',
      label: text('evidence', 'luận cứ'),
      step: 5,
    },
    {
      id: 'render',
      from: 'contracts',
      to: 'views',
      type: 'data',
      label: text('results', 'kết quả'),
    },
    {
      id: 'show',
      from: 'views',
      to: 'input',
      type: 'feedback',
      label: text('on screen', 'lên màn hình'),
      step: 6,
    },
    {
      id: 'ask',
      from: 'input',
      to: 'narrative',
      type: 'request',
      label: text('question, chart', 'câu hỏi, lá số'),
      step: 7,
    },
    {
      id: 'prompt',
      from: 'narrative',
      to: 'model',
      type: 'request',
      label: text('prompt', 'prompt'),
    },
    {
      id: 'stream',
      from: 'model',
      to: 'narrative',
      type: 'feedback',
      label: text('streamed text', 'chữ trả dần'),
      step: 8,
    },
    {
      id: 'save',
      from: 'narrative',
      to: 'mongo',
      type: 'data',
      label: text('observations', 'ghi nhận'),
    },
  ],
  boundaries: [
    {
      id: 'browser',
      kind: 'runtime',
      label: text('In the browser', 'Trong trình duyệt'),
      nodes: [
        'input',
        'validate',
        'calendar',
        'school',
        'core',
        'chart',
        'knowledge',
        'analysis',
        'contracts',
        'views',
      ],
    },
    {
      id: 'server',
      kind: 'runtime',
      label: text('On the server', 'Trên máy chủ'),
      nodes: ['narrative', 'mongo'],
    },
  ],
  steps: [
    text('Birth details are entered.', 'Người dùng nhập thông tin sinh.'),
    text('They are validated once.', 'Thông tin được kiểm tra một lần.'),
    text(
      'The Calculation Core places the chart, deterministically.',
      'Lõi an sao lập lá số một cách tất định.',
    ),
    text(
      'The Analysis Core reads the chart facts with versioned knowledge.',
      'Lõi phân tích đọc dữ kiện cùng tri thức có phiên bản.',
    ),
    text(
      'Released analysis surfaces are produced.',
      'Tạo ra các phần phân tích đã phát hành.',
    ),
    text(
      'The interface shows the chart and the analysis.',
      'Giao diện hiển thị lá số và phân tích.',
    ),
    text(
      'A question for the narrative is sent to the server with the chart.',
      'Câu hỏi luận giải được gửi lên máy chủ kèm lá số.',
    ),
    text(
      'The language model streams an explanation back.',
      'Mô hình ngôn ngữ trả lời giải thích theo luồng.',
    ),
  ],
  rules: [
    text(
      'AI writes explanations; it owns no numeric calculation or score.',
      'AI viết lời giải thích; không nắm phép tính hay điểm số nào.',
    ),
    text(
      'Research candidates reach production only through a release.',
      'Nội dung nghiên cứu chỉ vào production qua một lần phát hành.',
    ),
    text(
      'When a question needs other years, the browser calculates those charts too; the server only reads them.',
      'Khi câu hỏi cần xem năm khác, trình duyệt tính luôn lá số các năm đó; máy chủ chỉ đọc.',
    ),
  ],
  layouts: fateLayouts,
  sources: [
    source(
      'apexvoid-occult',
      'docs/architecture/README.md',
      'docs/architecture/ziwei-system.md',
      'docs/privacy.md',
      'README.md',
      'deployment-template/docker-compose.yml.j2',
    ),
  ],
};
