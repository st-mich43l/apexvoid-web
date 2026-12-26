import { portfolioLayouts } from './layouts/portfolio';
import { source } from './sources';
import { text, type Diagram } from './types';

export const portfolio: Diagram = {
  id: 'portfolio',
  number: '10',
  title: text('Founder portfolio', 'Portfolio người sáng lập'),
  description: text(
    'How mich43l.pro is built and served, and how part of it reaches the founder page on this site.',
    'mich43l.pro được dựng và phát ra sao, và một phần nội dung đến trang người sáng lập trên website này thế nào.',
  ),
  principle: text(
    'Content is written once and shared by reviewed copy, never by a runtime call.',
    'Nội dung viết một lần, chia sẻ bằng bản sao đã duyệt, không bằng lời gọi lúc chạy.',
  ),
  nodes: [
    {
      id: 'contract',
      type: 'database',
      name: text('Public profile', 'Hồ sơ công khai'),
      tech: 'JSON contract',
      lines: [text('Approved fields only', 'Chỉ trường được duyệt')],
      responsibility: text(
        'The only content that leaves the portfolio for this site. Each field is picked by name, so a new one stays private until it is added.',
        'Phần nội dung duy nhất rời portfolio để sang website này. Từng trường được chọn theo tên, nên trường mới vẫn riêng tư cho tới khi được thêm vào.',
      ),
    },
    {
      id: 'content',
      type: 'service',
      name: text('Typed content', 'Nội dung có kiểu'),
      tech: 'TypeScript',
      lines: [
        text('Profile, projects', 'Hồ sơ, dự án'),
        text('English, Vietnamese', 'Tiếng Anh, tiếng Việt'),
      ],
      responsibility: text(
        'Holds the profile, experience, projects and figures, with both languages side by side.',
        'Giữ hồ sơ, kinh nghiệm, dự án và số liệu, hai ngôn ngữ đặt cạnh nhau.',
      ),
    },
    {
      id: 'build',
      type: 'service',
      name: text('Static build', 'Build tĩnh'),
      tech: 'Astro',
      lines: [text('No server, no database', 'Không máy chủ, CSDL')],
      responsibility: text(
        'Renders every page, and its SVG diagrams, to plain files. Small scripts handle only the theme and the menu.',
        'Dựng mọi trang và sơ đồ SVG thành tệp tĩnh. Vài script nhỏ chỉ lo giao diện sáng tối và menu.',
      ),
    },
    {
      id: 'checks',
      type: 'service',
      name: text('Checks', 'Kiểm định'),
      tech: 'GitHub Actions',
      lines: [
        text('Privacy, page weight', 'Riêng tư, dung lượng'),
        text('Browser, visual', 'Trình duyệt, hình ảnh'),
      ],
      responsibility: text(
        'Every pull request is type-checked, tested in a browser, compared with screenshots and scanned for contact details that must not be published.',
        'Mỗi pull request được kiểm kiểu, test trên trình duyệt, so ảnh chụp và quét thông tin liên hệ không được phép đăng.',
      ),
    },
    {
      id: 'terraform',
      type: 'service',
      name: 'Terraform',
      tech: 'infra/',
      lines: [text('Hosting as code', 'Hạ tầng dạng mã')],
      responsibility: text(
        'Defines the storage, content network, routing function, certificate and DNS records. Plans are reviewed before they are applied.',
        'Khai báo kho lưu trữ, CDN, hàm định tuyến, chứng chỉ và bản ghi DNS. Kế hoạch được duyệt trước khi áp dụng.',
      ),
    },
    {
      id: 'cdn',
      type: 'infrastructure',
      name: text('Content network', 'Mạng phân phối'),
      tech: 'CloudFront',
      lines: [
        text('HTTPS, compression', 'HTTPS, nén'),
        text('Short cache for pages', 'Trang: cache ngắn'),
      ],
      responsibility: text(
        'The only public way in. Pages are cached briefly and fingerprinted assets for a year.',
        'Lối vào công khai duy nhất. Trang được cache ngắn, tệp có mã băm trong tên được cache một năm.',
      ),
    },
    {
      id: 'routes',
      type: 'service',
      name: text('Page routing', 'Định tuyến trang'),
      tech: 'CloudFront Function',
      lines: [text('Path to index file', 'Đường dẫn thành tệp')],
      responsibility: text(
        'Turns a page path into the file behind it. Files with an extension pass through unchanged.',
        'Đổi đường dẫn trang thành tệp tương ứng. Tệp có phần mở rộng được giữ nguyên.',
      ),
    },
    {
      id: 'bucket',
      type: 'database',
      name: text('Site files', 'Tệp website'),
      tech: 'Amazon S3',
      lines: [text('Private', 'Riêng tư')],
      responsibility: text(
        'Stores the built files. Public access is blocked; only this content network may read them.',
        'Lưu các tệp đã build. Truy cập công khai bị chặn; chỉ CDN này được đọc.',
      ),
    },
    {
      id: 'dns',
      type: 'infrastructure',
      name: text('Name and certificate', 'Tên miền, chứng chỉ'),
      tech: 'Route 53 · ACM',
      lines: [text('mich43l.pro', 'mich43l.pro')],
      responsibility: text(
        'Points the domain at the content network and proves it with a managed certificate.',
        'Trỏ tên miền tới CDN và xác thực bằng chứng chỉ được quản lý.',
      ),
    },
    {
      id: 'visitor',
      type: 'client',
      name: text('Visitor', 'Người xem'),
      tech: 'browser',
      responsibility: text(
        'Reads the portfolio in English or Vietnamese, with or without JavaScript.',
        'Đọc portfolio bằng tiếng Anh hoặc tiếng Việt, có hay không có JavaScript.',
      ),
    },
    {
      id: 'snapshot',
      type: 'database',
      name: text('Pinned snapshot', 'Bản chụp ghim'),
      tech: 'apexvoid-web',
      lines: [text('Commit and checksum', 'Commit và checksum')],
      responsibility: text(
        'A byte-for-byte copy taken at one approved commit. Unknown fields or versions fail this site’s build.',
        'Bản sao nguyên từng byte tại một commit đã duyệt. Trường hay phiên bản lạ làm hỏng build của website này.',
      ),
    },
    {
      id: 'page',
      type: 'client',
      name: text('Founder page', 'Trang người sáng lập'),
      tech: 'apexvoid.net',
      responsibility: text(
        'Introduces the founder here and links to the full record on mich43l.pro.',
        'Giới thiệu người sáng lập tại đây và dẫn tới hồ sơ đầy đủ trên mich43l.pro.',
      ),
    },
  ],
  connections: [
    {
      id: 'render',
      from: 'content',
      to: 'build',
      type: 'data',
      label: text('content', 'nội dung'),
      step: 1,
    },
    {
      id: 'check',
      from: 'build',
      to: 'checks',
      type: 'deployment',
      label: text('static files', 'tệp tĩnh'),
      step: 2,
    },
    {
      id: 'upload',
      from: 'checks',
      to: 'bucket',
      type: 'deployment',
      label: text('manual release', 'phát hành thủ công'),
      step: 3,
    },
    {
      id: 'lookup',
      from: 'visitor',
      to: 'dns',
      type: 'request',
      label: text('find the site', 'tìm website'),
    },
    {
      id: 'visit',
      from: 'visitor',
      to: 'cdn',
      type: 'request',
      label: text('page request', 'yêu cầu trang'),
      step: 4,
    },
    {
      id: 'route',
      from: 'cdn',
      to: 'routes',
      type: 'request',
      label: text('page path', 'đường dẫn'),
      step: 5,
    },
    {
      id: 'read',
      from: 'routes',
      to: 'bucket',
      type: 'request',
      label: text('file, when not cached', 'tệp, khi chưa có cache'),
      step: 6,
    },
    {
      id: 'export',
      from: 'content',
      to: 'contract',
      type: 'data',
      label: text('approved fields', 'trường được duyệt'),
      step: 7,
    },
    {
      id: 'sync',
      from: 'contract',
      to: 'snapshot',
      type: 'data',
      label: text('reviewed copy', 'bản sao đã duyệt'),
      step: 8,
    },
    {
      id: 'publish',
      from: 'snapshot',
      to: 'page',
      type: 'data',
      label: text('built into the page', 'dựng vào trang'),
      step: 9,
    },
    {
      id: 'define-files',
      from: 'terraform',
      to: 'bucket',
      type: 'deployment',
      label: text('defines', 'khai báo'),
    },
    {
      id: 'define-dns',
      from: 'terraform',
      to: 'dns',
      type: 'deployment',
      label: text('defines', 'khai báo'),
    },
  ],
  boundaries: [
    {
      id: 'repository',
      kind: 'deployment',
      label: text('Portfolio repository', 'Kho mã portfolio'),
      nodes: ['contract', 'content', 'build', 'checks', 'terraform'],
    },
    {
      id: 'aws',
      kind: 'runtime',
      label: text('AWS', 'AWS'),
      nodes: ['cdn', 'routes', 'bucket', 'dns'],
    },
    {
      id: 'apexvoid',
      kind: 'deployment',
      label: text('This website', 'Website này'),
      nodes: ['snapshot', 'page'],
    },
  ],
  steps: [
    text(
      'Typed content in both languages feeds the build.',
      'Nội dung có kiểu bằng hai ngôn ngữ được đưa vào build.',
    ),
    text(
      'Astro renders static files, and the checks run against them.',
      'Astro dựng tệp tĩnh, các kiểm tra chạy trên chính các tệp đó.',
    ),
    text(
      'The maintainer uploads a release by hand; merging does not deploy.',
      'Người duy trì tự tay tải bản phát hành lên; gộp mã không tự triển khai.',
    ),
    text(
      'A visitor’s request arrives at the content network over HTTPS.',
      'Yêu cầu của người xem đến CDN qua HTTPS.',
    ),
    text(
      'A small function maps the page path to its file.',
      'Một hàm nhỏ đổi đường dẫn trang thành tệp.',
    ),
    text(
      'What is not cached is read from private storage.',
      'Phần chưa có trong cache được đọc từ kho riêng tư.',
    ),
    text(
      'Approved fields are exported to the public profile.',
      'Các trường được duyệt được xuất ra hồ sơ công khai.',
    ),
    text(
      'This website copies that file at one reviewed commit.',
      'Website này sao chép tệp đó tại một commit đã duyệt.',
    ),
    text(
      'The founder page is built from the copy.',
      'Trang người sáng lập được dựng từ bản sao.',
    ),
  ],
  rules: [
    text(
      'The two sites never call each other; one keeps working when the other is down.',
      'Hai website không gọi nhau; một bên dừng không ảnh hưởng bên kia.',
    ),
    text(
      'Missing pages return a real 404, not the homepage.',
      'Trang không tồn tại trả về đúng mã 404, không trả trang chủ.',
    ),
  ],
  layouts: portfolioLayouts,
  sources: [
    source(
      'portfolio',
      'README.md',
      'docs/architecture.md',
      'docs/public-profile.md',
      'docs/aws-deployment.md',
      'infra/main.tf',
      'infra/cloudfront-static-routes.js',
      '.github/workflows/ci.yml',
    ),
    source('apexvoid-web', 'docs/founder-portfolio.md', 'src/data/founder/'),
  ],
};
