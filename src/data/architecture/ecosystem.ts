import { source } from './sources';
import { ecosystemLayouts } from './layouts/ecosystem';
import { text, type Diagram } from './types';

export const ecosystem: Diagram = {
  id: 'ecosystem',
  number: '01',
  title: text('Ecosystem context', 'Bức tranh hệ sinh thái'),
  description: text(
    'What ApexVoid is made of and how the parts relate. The website links to the products; it does not run them.',
    'ApexVoid gồm những gì và các phần liên quan ra sao. Website dẫn tới sản phẩm, không vận hành thay chúng.',
  ),
  principle: text(
    'One ecosystem, independent products, explicit ownership boundaries.',
    'Một hệ sinh thái, các sản phẩm độc lập, ranh giới sở hữu rõ ràng.',
  ),
  nodes: [
    {
      id: 'visitor',
      type: 'client',
      name: text('Visitor', 'Người truy cập'),
      lines: [text('Web browser', 'Trình duyệt')],
      responsibility: text(
        'Reads the website and opens the products that have a public address.',
        'Đọc website và mở những sản phẩm có địa chỉ công khai.',
      ),
    },
    {
      id: 'web',
      type: 'service',
      name: 'ApexVoid Web',
      tech: 'apexvoid.net',
      lines: [text('Static public website', 'Website tĩnh công khai')],
      responsibility: text(
        'Presents the products and the founder. It holds no product data and no sign-in.',
        'Giới thiệu sản phẩm và người sáng lập. Không giữ dữ liệu sản phẩm, không có đăng nhập.',
      ),
    },
    {
      id: 'portfolio',
      type: 'external',
      name: 'mich43l.pro',
      lines: [text('Personal portfolio', 'Portfolio cá nhân')],
      responsibility: text(
        'The founder’s own site, hosted separately. A reviewed snapshot of its profile data is committed to the website.',
        'Trang riêng của người sáng lập, lưu trữ tách biệt. Một bản chụp dữ liệu hồ sơ đã được duyệt nằm trong mã website.',
      ),
    },
    {
      id: 'knowledge',
      type: 'service',
      product: 'trading',
      name: 'ApexVoid Trading',
      lines: [text('Knowledge base and tools', 'Kho kiến thức và công cụ')],
      responsibility: text(
        'Publishes trading lessons and calculators. It does not trade.',
        'Đăng bài học giao dịch và công cụ tính. Không thực hiện giao dịch.',
      ),
    },
    {
      id: 'fate',
      type: 'service',
      product: 'fate',
      name: 'ApexVoid Fate',
      lines: [text('Charts and reading', 'Lá số và luận giải')],
      responsibility: text(
        'Calculates Vietnamese astrology charts and explains them.',
        'Lập lá số tử vi, bát tự và giải thích.',
      ),
    },
    {
      id: 'ledger',
      type: 'service',
      product: 'ledger',
      name: 'ApexVoid Ledger',
      lines: [text('Personal finance', 'Tài chính cá nhân')],
      responsibility: text(
        'Keeps each account holder’s own financial records.',
        'Lưu sổ sách tài chính riêng của từng chủ tài khoản.',
      ),
    },
    {
      id: 'photosite',
      type: 'service',
      product: 'photobooth',
      name: 'Photobooth site',
      lines: [text('Product page, downloads', 'Trang giới thiệu, tải về')],
      responsibility: text(
        'Describes the Photobooth and serves its official Windows release files.',
        'Giới thiệu Photobooth và phát tệp cài đặt Windows chính thức.',
      ),
    },
    {
      id: 'bot',
      type: 'service',
      product: 'trading',
      name: 'Trading Bot',
      lines: [text('Operator system', 'Hệ thống vận hành')],
      responsibility: text(
        'A separate runtime with its own broker connection and data. It has no public web address.',
        'Một hệ chạy riêng, có kết nối sàn và dữ liệu riêng. Không có địa chỉ web công khai.',
      ),
    },
    {
      id: 'desktop',
      type: 'client',
      product: 'photobooth',
      name: 'Photobooth app',
      lines: [text('Windows desktop software', 'Phần mềm Windows')],
      responsibility: text(
        'Runs a booth on the owner’s own computer, without a server.',
        'Vận hành gian chụp ảnh trên chính máy tính của chủ sở hữu, không cần máy chủ.',
      ),
    },
  ],
  connections: [
    {
      id: 'visit',
      from: 'visitor',
      to: 'web',
      type: 'request',
      label: text('visits', 'truy cập'),
      step: 1,
    },
    {
      id: 'to-knowledge',
      from: 'web',
      to: 'knowledge',
      type: 'navigation',
      label: text('links to', 'dẫn tới'),
      step: 2,
    },
    {
      id: 'to-fate',
      from: 'web',
      to: 'fate',
      type: 'navigation',
      label: text('links to', 'dẫn tới'),
    },
    {
      id: 'to-ledger',
      from: 'web',
      to: 'ledger',
      type: 'navigation',
      label: text('links to', 'dẫn tới'),
    },
    {
      id: 'to-photosite',
      from: 'web',
      to: 'photosite',
      type: 'navigation',
      label: text('links to', 'dẫn tới'),
    },
    {
      id: 'download',
      from: 'photosite',
      to: 'desktop',
      type: 'data',
      label: text('release download', 'tải bản phát hành'),
      step: 3,
    },
    {
      id: 'to-portfolio',
      from: 'web',
      to: 'portfolio',
      type: 'navigation',
      label: text('links to', 'dẫn tới'),
    },
    {
      id: 'snapshot',
      from: 'portfolio',
      to: 'web',
      type: 'data',
      label: text('profile snapshot', 'bản chụp hồ sơ'),
      step: 4,
    },
  ],
  boundaries: [
    {
      id: 'products',
      kind: 'runtime',
      label: text('Independent web products', 'Sản phẩm web độc lập'),
      nodes: ['knowledge', 'fate', 'ledger', 'photosite'],
    },
    {
      id: 'private',
      kind: 'trust',
      label: text('No public route', 'Không mở công khai'),
      nodes: ['bot'],
    },
    {
      id: 'device',
      kind: 'runtime',
      label: text('On the user’s PC', 'Trên máy người dùng'),
      nodes: ['desktop'],
    },
  ],
  steps: [
    text(
      'A visitor reads about ApexVoid on apexvoid.net.',
      'Người truy cập tìm hiểu ApexVoid tại apexvoid.net.',
    ),
    text(
      'A link leads to a product’s own site, with its own data and sign-in where it has one.',
      'Liên kết dẫn sang trang riêng của sản phẩm, với dữ liệu và đăng nhập riêng nếu có.',
    ),
    text(
      'The Photobooth is downloaded once and then runs locally.',
      'Photobooth được tải về một lần rồi chạy ngay trên máy.',
    ),
    text(
      'The founder page is built from a reviewed snapshot of the portfolio’s data; nothing is fetched at run time.',
      'Trang người sáng lập được dựng từ bản chụp đã duyệt của portfolio; không tải dữ liệu lúc chạy.',
    ),
  ],
  rules: [
    text(
      'The products share no backend, database, message broker or sign-in.',
      'Các sản phẩm không dùng chung backend, cơ sở dữ liệu, hàng đợi hay đăng nhập.',
    ),
  ],
  layouts: ecosystemLayouts,
  sources: [
    source('apexvoid-web', 'src/data/products.ts', 'src/data/founder/'),
    source('apexvoid-routing', 'README.md'),
    source('portfolio', 'docs/public-profile.md'),
  ],
};
