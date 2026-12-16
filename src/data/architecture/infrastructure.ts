import { source } from './sources';
import { infrastructureLayouts } from './layouts/infrastructure';
import { text, type Diagram } from './types';

export const infrastructure: Diagram = {
  id: 'infrastructure',
  number: '02',
  title: text('Infrastructure and hosting', 'Hạ tầng và lưu trữ'),
  description: text(
    'Where each public product runs, from its deployment manifests. A simplified view: addresses and security configuration are left out.',
    'Mỗi sản phẩm công khai chạy ở đâu, theo tệp triển khai. Sơ đồ đã giản lược: không nêu địa chỉ và cấu hình bảo mật.',
  ),
  principle: text(
    'Independent deployments with explicit infrastructure and security boundaries.',
    'Triển khai độc lập, ranh giới hạ tầng và bảo mật rõ ràng.',
  ),
  nodes: [
    {
      id: 'users',
      type: 'client',
      name: text('Public users', 'Người dùng'),
      lines: [text('HTTPS', 'HTTPS')],
      responsibility: text(
        'Reach every web product by its public host name.',
        'Truy cập mỗi sản phẩm web qua tên miền công khai.',
      ),
    },
    {
      id: 'router',
      type: 'infrastructure',
      name: text('Central router', 'Router trung tâm'),
      tech: 'Nginx · TLS',
      lines: [
        text('The only public', 'Cửa vào HTTP/S'),
        text('HTTP/HTTPS entry', 'công khai duy nhất'),
      ],
      responsibility: text(
        'Ends TLS, limits request rates and forwards each host name to its container over a shared Docker network.',
        'Kết thúc TLS, giới hạn tần suất yêu cầu và chuyển từng tên miền tới container qua mạng Docker chung.',
      ),
    },
    {
      id: 'web',
      type: 'service',
      name: 'ApexVoid Web',
      tech: 'Astro static · Nginx',
      responsibility: text(
        'Serves prebuilt pages from a read-only container.',
        'Phát trang đã dựng sẵn từ container chỉ đọc.',
      ),
    },
    {
      id: 'knowledge',
      type: 'service',
      product: 'trading',
      name: 'ApexVoid Trading',
      tech: 'React static · Nginx',
      responsibility: text(
        'Serves the knowledge base and tools.',
        'Phát kho kiến thức và công cụ.',
      ),
    },
    {
      id: 'fate',
      type: 'service',
      product: 'fate',
      name: 'ApexVoid Fate',
      tech: 'Frontend · API',
      lines: [text('MongoDB', 'MongoDB')],
      responsibility: text(
        'Frontend and API containers with their own database.',
        'Container giao diện và API, cơ sở dữ liệu riêng.',
      ),
    },
    {
      id: 'ledger',
      type: 'service',
      product: 'ledger',
      name: 'ApexVoid Ledger',
      tech: 'Frontend · API',
      lines: [text('PostgreSQL', 'PostgreSQL')],
      responsibility: text(
        'Frontend and API containers with their own database.',
        'Container giao diện và API, cơ sở dữ liệu riêng.',
      ),
    },
    {
      id: 'photosite',
      type: 'service',
      product: 'photobooth',
      name: 'Photobooth site',
      tech: 'Static · downloads',
      responsibility: text(
        'Serves the product website and release files from storage mounted read-only.',
        'Phát website sản phẩm và tệp phát hành từ kho gắn ở chế độ chỉ đọc.',
      ),
    },
    {
      id: 'bot',
      type: 'service',
      product: 'trading',
      name: 'Trading Bot stack',
      tech: 'Go · .NET · Python',
      lines: [
        text('Redis, Kafka, PostgreSQL', 'Redis, Kafka, PostgreSQL'),
        text('No inbound web route', 'Không có route web vào'),
      ],
      responsibility: text(
        'Runs on its own stack and only makes outbound connections. The router does not forward to it.',
        'Chạy thành cụm riêng và chỉ kết nối ra ngoài. Router không chuyển tiếp vào cụm này.',
      ),
    },
    {
      id: 'services',
      type: 'external',
      product: 'trading',
      name: text('Outside services', 'Dịch vụ bên ngoài'),
      lines: [text('Broker API, Telegram', 'API sàn, Telegram')],
      responsibility: text(
        'The broker and the operator’s messaging service, reached by outbound connections.',
        'Sàn giao dịch và dịch vụ nhắn tin của người vận hành, được gọi bằng kết nối đi ra.',
      ),
    },
    {
      id: 'portfolio',
      type: 'infrastructure',
      name: 'mich43l.pro',
      tech: 'CloudFront · S3',
      lines: [text('Static files', 'Tệp tĩnh')],
      responsibility: text(
        'The founder’s portfolio, served by a content network from private object storage.',
        'Portfolio của người sáng lập, phát qua CDN từ kho đối tượng riêng tư.',
      ),
    },
    {
      id: 'desktop',
      type: 'hardware',
      product: 'photobooth',
      name: 'Photobooth app',
      tech: 'Windows PC',
      lines: [text('Runs offline', 'Chạy ngoại tuyến')],
      responsibility: text(
        'The booth itself runs on the owner’s computer, not on any ApexVoid server.',
        'Gian chụp chạy trên máy tính của chủ sở hữu, không chạy trên máy chủ ApexVoid.',
      ),
    },
  ],
  connections: [
    {
      id: 'https',
      from: 'users',
      to: 'router',
      type: 'request',
      label: text('HTTPS', 'HTTPS'),
      step: 1,
    },
    {
      id: 'to-web',
      from: 'router',
      to: 'web',
      type: 'request',
      label: text('forwards by host', 'chuyển theo tên miền'),
      step: 2,
    },
    ...(['knowledge', 'fate', 'ledger', 'photosite'] as const).map((to) => ({
      id: `to-${to}`,
      from: 'router',
      to,
      type: 'request' as const,
      label: text('forwards by host', 'chuyển theo tên miền'),
    })),
    {
      id: 'to-portfolio',
      from: 'users',
      to: 'portfolio',
      type: 'request',
      label: text('HTTPS, separate host', 'HTTPS, nơi lưu trữ riêng'),
      step: 3,
    },
    {
      id: 'download',
      from: 'photosite',
      to: 'desktop',
      type: 'data',
      label: text('installer download', 'tải bản cài'),
      step: 4,
    },
    {
      id: 'outbound',
      from: 'bot',
      to: 'services',
      type: 'request',
      label: text('outbound only', 'chỉ đi ra'),
      step: 5,
    },
  ],
  boundaries: [
    {
      id: 'vps',
      kind: 'deployment',
      label: text('One VPS · Docker containers', 'Một VPS · container Docker'),
      nodes: [
        'router',
        'web',
        'knowledge',
        'fate',
        'ledger',
        'photosite',
        'bot',
      ],
    },
    {
      id: 'aws',
      kind: 'deployment',
      label: text('AWS · separate', 'AWS · tách biệt'),
      nodes: ['portfolio'],
    },
    {
      id: 'device',
      kind: 'runtime',
      label: text('User’s device', 'Máy người dùng'),
      nodes: ['desktop'],
    },
  ],
  steps: [
    text(
      'A visitor’s HTTPS request reaches the central router.',
      'Yêu cầu HTTPS của người truy cập tới router trung tâm.',
    ),
    text(
      'The router forwards it by host name to that product’s container.',
      'Router chuyển theo tên miền tới container của sản phẩm.',
    ),
    text(
      'The founder’s portfolio is served from AWS, not from the VPS.',
      'Portfolio của người sáng lập được phát từ AWS, không phải từ VPS.',
    ),
    text(
      'The Photobooth installer is downloaded and then runs locally.',
      'Bản cài Photobooth được tải về rồi chạy tại chỗ.',
    ),
    text(
      'The Trading Bot connects out to its services; nothing connects in over the web.',
      'Trading Bot tự kết nối ra dịch vụ; không có kết nối web đi vào.',
    ),
  ],
  layouts: infrastructureLayouts,
  sources: [
    source(
      'apexvoid-routing',
      'README.md',
      'deployment-template/nginx/templates/',
    ),
    source(
      'ansible-library',
      'inventory/group_vars/all/vars.yml',
      'playbooks/deploy.yml',
      'docs/photobooth-release-distribution.md',
    ),
    source('portfolio', 'infra/main.tf', 'infra/README.md'),
    source('apexvoid-web', 'deployment-template/docker-compose.yml.j2'),
    source('apexvoid-trading-bot', 'docker-compose.yml', 'docs/security.md'),
  ],
};
