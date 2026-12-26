import type { Locale } from '../i18n';
export type ProductVisibility = 'public' | 'unlisted' | 'private' | 'archived';
export type ProductStatus =
  'Development' | 'Preview' | 'Available' | 'Archived';
/** Names a set of accent tokens in styles/products.css. */
export type ProductAccent = 'amethyst' | 'emerald' | 'sapphire' | 'rose';
/**
 * How a visitor gets in. Separate from the lifecycle status: an available
 * application can still be invitation only.
 */
export type ProductAccess =
  /** An application used in the browser without an account. */
  | 'web'
  /** A published knowledge site, open to read. */
  | 'knowledge'
  /** An application whose accounts an administrator creates. */
  | 'account'
  /** A desktop application to download. */
  | 'download';
/** A screenshot of the real product; see docs/product-media.md. */
export interface ProductMedia {
  /** Path under public/ without width and extension. */
  base: string;
  /** Published widths: `<base>-<width>.avif` and `.webp`. */
  widths: readonly number[];
  /** Intrinsic size of the widest file. */
  width: number;
  height: number;
  alt: Record<Locale, string>;
  /** Says what is shown and where its data comes from. */
  caption: Record<Locale, string>;
}
export interface ProductStep {
  media: ProductMedia;
  title: Record<Locale, string>;
  text: Record<Locale, string>;
}
export interface ProductAction {
  label: string;
  /** An HTTPS address, or a `#section` of the product's own page. */
  href: string;
}
export interface ProductContent {
  category: string;
  headline: string;
  short: string;
  description: string;
  /** Three short terms shown on the homepage panel. */
  highlights: string[];
  features: { title: string; text: string }[];
  /** Heading of the workflow shown with screenshots. */
  experience: string;
  /** How to get started, in order. */
  start: string[];
  access: string;
  languages: string;
  note: string;
  primary: ProductAction;
  secondary: ProductAction;
}
export interface Product {
  id: string;
  slug: string;
  name: string;
  /** The name the product uses on its own website. */
  officialName: string;
  visibility: ProductVisibility;
  status?: ProductStatus;
  featured: boolean;
  order: number;
  theme: ProductAccent;
  access: ProductAccess;
  schemaType: 'WebSite' | 'WebApplication' | 'SoftwareApplication';
  content: Record<Locale, ProductContent>;
  cover: ProductMedia;
  workflow: ProductStep[];
  gallery: ProductMedia[];
  website?: string;
  documentation?: string;
  download?: string;
  repository?: string;
  platforms: string[];
  seo?: Partial<Record<Locale, { title?: string; description?: string }>>;
}

type Text = [en: string, vi: string];
const localized = ([en, vi]: Text): Record<Locale, string> => ({ en, vi });
const shapes = {
  wide: { widths: [640, 960, 1440], width: 1440 },
  tall: { widths: [390, 780], width: 780 },
} as const;
function media(
  path: string,
  height: number,
  alt: Text,
  caption: Text,
  shape: keyof typeof shapes = 'wide',
): ProductMedia {
  return {
    base: `/images/products/${path}`,
    ...shapes[shape],
    height,
    alt: localized(alt),
    caption: localized(caption),
  };
}
const step = (shot: ProductMedia, title: Text, text: Text): ProductStep => ({
  media: shot,
  title: localized(title),
  text: localized(text),
});

// Only approved public information belongs in this repository. Visibility is not access control.
export const products: Product[] = [
  {
    id: 'fate',
    slug: 'fate',
    name: 'ApexVoid Fate',
    officialName: 'ApexVoid Occult',
    visibility: 'public',
    featured: true,
    order: 1,
    theme: 'amethyst',
    access: 'web',
    schemaType: 'WebApplication',
    content: {
      en: {
        category: 'Eastern metaphysics and cultural knowledge',
        headline: 'Ancient wisdom. Modern perspectives.',
        short:
          'Explore traditional Eastern metaphysical systems through thoughtfully engineered digital experiences.',
        description:
          'Fate, live as ApexVoid Occult, brings Zi Wei Dou Shu and BaZi chart tools together with I Ching reading guides, presented as cultural traditions to study and reflect on.',
        highlights: ['Zi Wei Dou Shu', 'BaZi', 'I Ching'],
        features: [
          {
            title: 'Zi Wei Dou Shu charts',
            text: 'Build a Tử Vi birth chart in the Nam Phái or Trung Châu school, with the Four Transformations, major fortune periods and annual views.',
          },
          {
            title: 'BaZi, the Four Pillars',
            text: 'Chart Bát Tự with Na Yin, symbolic stars and luck pillars, calculated from astronomical solar terms. Enter a two-hour period or an exact time.',
          },
          {
            title: 'I Ching and Liu Yao guides',
            text: 'Three searchable guides to Lục Hào, from the fundamentals to moving lines and combinations. Bookmarks and progress stay on your device.',
          },
          {
            title: 'Copy and export',
            text: 'Copy a Zi Wei or BaZi chart, or save it as text or as an image.',
          },
          {
            title: 'AI-assisted interpretation',
            text: 'Ask about a Nam Phái Zi Wei chart. The chart and your question are sent to Google Gemini; answers can be wrong.',
          },
        ],
        experience: 'From birth details to a chart you can study',
        start: [
          'Open the site in a browser; there is nothing to install or sign up for.',
          'Choose a chart tool or a reading guide.',
          'The chart forms arrive filled with example values. Replace them with the details you want to explore.',
        ],
        access: 'Open in the browser. No account needed.',
        languages: 'Vietnamese interface',
        note: 'Metaphysical readings are a cultural tradition, not scientifically established prediction. Do not rely on them for medical, legal or financial decisions.',
        primary: { label: 'Open Fate', href: 'https://fate.apexvoid.net' },
        secondary: { label: 'Explore features', href: '#features' },
      },
      vi: {
        category: 'Huyền học phương Đông và tri thức văn hóa',
        headline: 'Tri thức cổ xưa. Góc nhìn hôm nay.',
        short:
          'Khám phá các hệ thống huyền học phương Đông qua trải nghiệm số được chăm chút.',
        description:
          'Fate, hiện hoạt động với tên ApexVoid Occult, kết hợp công cụ lập lá số Tử Vi Đẩu Số, Bát Tự cùng tài liệu Kinh Dịch, được giới thiệu như truyền thống văn hóa để tìm hiểu và chiêm nghiệm.',
        highlights: ['Tử Vi Đẩu Số', 'Bát Tự', 'Kinh Dịch'],
        features: [
          {
            title: 'Lá số Tử Vi Đẩu Số',
            text: 'Lập lá số theo Nam Phái hoặc Trung Châu, có Tứ Hóa, đại vận và lưu niên.',
          },
          {
            title: 'Lá số Bát Tự',
            text: 'An Tứ Trụ với Nạp Âm, Thần Sát và Đại Vận, tính theo tiết khí thiên văn. Nhập khoảng giờ hoặc giờ phút sinh.',
          },
          {
            title: 'Kinh Dịch và Lục Hào',
            text: 'Ba bài đọc về Lục Hào có tìm kiếm, từ nền tảng đến hào động và các quan hệ hợp, xung. Dấu trang và tiến độ lưu trên thiết bị.',
          },
          {
            title: 'Sao chép và xuất lá số',
            text: 'Sao chép lá số Tử Vi, Bát Tự hoặc lưu dưới dạng văn bản hay hình ảnh.',
          },
          {
            title: 'Luận giải có AI hỗ trợ',
            text: 'Đặt câu hỏi về lá số Tử Vi Nam Phái. Lá số và câu hỏi được gửi tới Google Gemini; câu trả lời có thể sai.',
          },
        ],
        experience: 'Từ ngày giờ sinh đến lá số để chiêm nghiệm',
        start: [
          'Mở trang trên trình duyệt; không cần cài đặt hay đăng ký.',
          'Chọn công cụ lập lá số hoặc tài liệu luận giải.',
          'Biểu mẫu lá số có sẵn giá trị ví dụ. Hãy thay bằng thông tin bạn muốn tìm hiểu.',
        ],
        access: 'Dùng trực tiếp trên trình duyệt, không cần tài khoản.',
        languages: 'Giao diện tiếng Việt',
        note: 'Luận giải huyền học là một truyền thống văn hóa, không phải dự đoán đã được khoa học kiểm chứng. Đừng dựa vào đó cho các quyết định về y tế, pháp lý hay tài chính.',
        primary: { label: 'Mở Fate', href: 'https://fate.apexvoid.net' },
        secondary: { label: 'Xem tính năng', href: '#features' },
      },
    },
    website: 'https://fate.apexvoid.net',
    platforms: ['Web'],
    cover: media(
      'fate/ziwei-chart',
      1080,
      [
        'Zi Wei chart tool showing the palaces of an example chart beside the palace summary and the AI question panel',
        'Công cụ lập lá số Tử Vi với các cung của một lá số ví dụ, cạnh phần tóm tắt cung và khung hỏi đáp AI',
      ],
      [
        'Zi Wei chart · Made-up birth details',
        'Lá số Tử Vi · Ngày sinh giả định',
      ],
    ),
    workflow: [
      step(
        media(
          'fate/ziwei-mobile',
          1560,
          [
            'The same example chart on a phone, with its twelve palaces and a button to ask about it',
            'Cùng lá số ví dụ trên điện thoại, với mười hai cung và nút hỏi về lá số',
          ],
          [
            'Zi Wei on a phone · Made-up birth details',
            'Tử Vi trên điện thoại · Ngày sinh giả định',
          ],
          'tall',
        ),
        ['Build a Zi Wei chart', 'Lập lá số Tử Vi'],
        [
          'Enter a date, hour and school, then build the chart. It is calculated on your device and can be copied or saved.',
          'Nhập ngày, giờ sinh, chọn phái rồi lập lá số. Lá số được tính trên thiết bị, có thể sao chép hoặc lưu lại.',
        ],
      ),
      step(
        media(
          'fate/bazi-chart',
          900,
          [
            'BaZi tool showing the year, month, day and hour pillars of an example birth moment',
            'Công cụ Bát Tự hiển thị bốn trụ năm, tháng, ngày, giờ của một thời điểm sinh ví dụ',
          ],
          [
            'BaZi Four Pillars · Made-up birth details',
            'Tứ Trụ Bát Tự · Ngày sinh giả định',
          ],
        ),
        ['Read the Four Pillars', 'Xem Tứ Trụ'],
        [
          'The same moment as a BaZi chart, with stems, branches and hidden stems in one table.',
          'Cùng thời điểm ấy theo Bát Tự, với thiên can, địa chi và tàng can trong một bảng.',
        ],
      ),
      step(
        media(
          'fate/iching-guide',
          900,
          [
            'Liu Yao guide with a table of contents, open at how a hexagram is cast with three coins',
            'Bài đọc Lục Hào có mục lục, mở ở phần cách gieo quẻ bằng ba đồng xu',
          ],
          ['Liu Yao reading guide', 'Tài liệu luận giải Lục Hào'],
        ),
        ['Study the I Ching', 'Tìm hiểu Kinh Dịch'],
        [
          'Reading guides walk through casting a hexagram and interpreting its lines, from the basics upward.',
          'Tài liệu hướng dẫn từ cách gieo quẻ đến cách luận các hào, bắt đầu từ nền tảng.',
        ],
      ),
    ],
    gallery: [],
    seo: {
      en: { title: 'Fate: Zi Wei, BaZi and I Ching' },
      vi: { title: 'Fate: Tử Vi, Bát Tự và Kinh Dịch' },
    },
  },
  {
    id: 'trading',
    slug: 'trading',
    name: 'ApexVoid Trading',
    officialName: 'ApexVoid Trading',
    visibility: 'public',
    featured: true,
    order: 2,
    theme: 'emerald',
    access: 'knowledge',
    schemaType: 'WebSite',
    content: {
      en: {
        category: 'Trading technology and education',
        headline: 'Clarity in complexity.',
        short:
          'A modern trading ecosystem combining structured market education, interactive learning tools and trading automation technology.',
        description:
          'A bilingual knowledge base for studying how markets move and how to manage risk, with a public introduction to the ApexVoid Trading Bot.',
        highlights: ['Knowledge Base', 'Trading toolkit', 'Trading Bot'],
        features: [
          {
            title: 'Trading Knowledge Base',
            text: 'Lessons in English and Vietnamese, searchable and arranged into guided learning paths.',
          },
          {
            title: 'Market structure and price action',
            text: 'Study structure, key levels, liquidity and technical analysis with annotated chart examples.',
          },
          {
            title: 'Strategies and risk management',
            text: 'Strategy lessons that state their conditions and invalidation, and a module on position sizing and drawdown.',
          },
          {
            title: 'Interactive tools',
            text: 'Simulators and quizzes built into the lessons.',
          },
          {
            title: 'Trading toolkit',
            text: 'Eight tools for planning a trade and its risk, among them position size, pip value, expectancy and drawdown.',
          },
          {
            title: 'ApexVoid Trading Bot',
            text: 'A public introduction to a self-hosted cTrader system that keeps market data, analysis, risk policy and execution in separate services.',
          },
        ],
        experience: 'Study the structure, then plan the risk',
        start: [
          'Open the knowledge base; there is nothing to sign up for.',
          'Follow a learning path or search for a topic, in English or Vietnamese.',
          'Work out a position size in the toolkit before you risk anything.',
        ],
        access: 'The knowledge base is open in the browser. No account needed.',
        languages: 'English and Vietnamese',
        note: 'Educational material only, not financial advice. Trading carries risk, and neither study nor automation guarantees a profit.',
        primary: {
          label: 'Explore Knowledge Base',
          href: 'https://trading.apexvoid.net/knowledge-base',
        },
        secondary: {
          label: 'About Trading Bot',
          href: 'https://trading.apexvoid.net/trading-bot',
        },
      },
      vi: {
        category: 'Công nghệ và giáo dục giao dịch',
        headline: 'Rõ ràng giữa phức tạp.',
        short:
          'Hệ sinh thái giao dịch kết hợp kiến thức thị trường bài bản, công cụ học tương tác và công nghệ tự động hóa.',
        description:
          'Kho kiến thức song ngữ để tìm hiểu cách thị trường vận động và quản trị rủi ro, kèm phần giới thiệu công khai về ApexVoid Trading Bot.',
        highlights: ['Kho kiến thức', 'Bộ công cụ', 'Trading Bot'],
        features: [
          {
            title: 'Kho kiến thức giao dịch',
            text: 'Bài học tiếng Anh và tiếng Việt, tìm kiếm được và sắp xếp theo lộ trình.',
          },
          {
            title: 'Cấu trúc thị trường và hành động giá',
            text: 'Học về cấu trúc, vùng giá quan trọng, thanh khoản và phân tích kỹ thuật qua biểu đồ có chú thích.',
          },
          {
            title: 'Chiến lược và quản trị rủi ro',
            text: 'Bài học chiến lược nêu rõ điều kiện và điểm vô hiệu, cùng chuyên đề về khối lượng lệnh và mức sụt giảm vốn.',
          },
          {
            title: 'Công cụ tương tác',
            text: 'Mô phỏng và câu hỏi trắc nghiệm nằm ngay trong bài học.',
          },
          {
            title: 'Bộ công cụ giao dịch',
            text: 'Tám công cụ để lên kế hoạch lệnh và rủi ro, gồm khối lượng lệnh, giá trị pip, kỳ vọng và mức sụt giảm vốn.',
          },
          {
            title: 'ApexVoid Trading Bot',
            text: 'Giới thiệu công khai về hệ thống cTrader tự vận hành, tách riêng dữ liệu thị trường, phân tích, quản trị rủi ro và khớp lệnh.',
          },
        ],
        experience: 'Hiểu cấu trúc, rồi lên kế hoạch rủi ro',
        start: [
          'Mở kho kiến thức; không cần đăng ký.',
          'Đi theo lộ trình học hoặc tìm chủ đề, bằng tiếng Anh hay tiếng Việt.',
          'Tính khối lượng lệnh bằng bộ công cụ trước khi chấp nhận rủi ro.',
        ],
        access: 'Kho kiến thức mở trên trình duyệt, không cần tài khoản.',
        languages: 'Tiếng Anh và tiếng Việt',
        note: 'Nội dung chỉ nhằm mục đích giáo dục, không phải lời khuyên tài chính. Giao dịch có rủi ro; việc học hay tự động hóa đều không bảo đảm lợi nhuận.',
        primary: {
          label: 'Vào kho kiến thức',
          href: 'https://trading.apexvoid.net/knowledge-base',
        },
        secondary: {
          label: 'Về Trading Bot',
          href: 'https://trading.apexvoid.net/trading-bot',
        },
      },
    },
    website: 'https://trading.apexvoid.net',
    repository: 'https://github.com/st-mich43l/apexvoid-trading',
    platforms: ['Web'],
    cover: media(
      'trading/knowledge-base',
      900,
      [
        'Trading knowledge base with its topic list, lesson search and learning paths',
        'Kho kiến thức giao dịch với danh mục chủ đề, ô tìm bài học và lộ trình học',
      ],
      ['Knowledge base', 'Kho kiến thức'],
    ),
    workflow: [
      step(
        media(
          'trading/lesson-chart',
          900,
          [
            'Market structure lesson with an interactive chart for labelling swing points',
            'Bài học cấu trúc thị trường với biểu đồ tương tác để đánh dấu các điểm xoay',
          ],
          [
            'Lesson with an interactive chart · Teaching data',
            'Bài học có biểu đồ tương tác · Dữ liệu giảng dạy',
          ],
        ),
        ['Learn on the chart', 'Học ngay trên biểu đồ'],
        [
          'A lesson explains a concept and lets you apply it, here by labelling the swings that make up a trend.',
          'Bài học giải thích khái niệm rồi để bạn áp dụng, ở đây là đánh dấu các điểm xoay tạo nên xu hướng.',
        ],
      ),
      step(
        media(
          'trading/position-size',
          900,
          [
            'Position size calculator turning an example account, risk and stop distance into a lot size',
            'Máy tính khối lượng lệnh đổi số dư, rủi ro và khoảng dừng lỗ ví dụ thành số lot',
          ],
          [
            'Position size calculator · Example figures',
            'Máy tính khối lượng lệnh · Số liệu ví dụ',
          ],
        ),
        ['Size the position', 'Tính khối lượng lệnh'],
        [
          'Set the entry, the stop and how much you would risk. The calculator shows the size and what it assumes.',
          'Nhập điểm vào, điểm dừng lỗ và mức rủi ro. Máy tính cho ra khối lượng cùng các giả định của nó.',
        ],
      ),
      step(
        media(
          'trading/bot-overview',
          900,
          [
            'Public Trading Bot page showing the stages from market data to execution',
            'Trang giới thiệu Trading Bot cho thấy các bước từ dữ liệu thị trường đến khớp lệnh',
          ],
          [
            'Public introduction to the Trading Bot',
            'Trang giới thiệu công khai về Trading Bot',
          ],
        ),
        ['See how automation is built', 'Xem tự động hóa được xây thế nào'],
        [
          'The bot page describes which service owns each step, from closed bars to risk policy and execution.',
          'Trang về bot mô tả dịch vụ nào đảm nhận từng bước, từ nến đã đóng đến quản trị rủi ro và khớp lệnh.',
        ],
      ),
    ],
    gallery: [],
    seo: {
      en: { title: 'Trading: market education and tools' },
      vi: { title: 'Trading: kiến thức và công cụ giao dịch' },
    },
  },
  {
    id: 'ledger',
    slug: 'ledger',
    name: 'ApexVoid Ledger',
    officialName: 'ApexVoid Ledger',
    visibility: 'public',
    featured: true,
    order: 3,
    theme: 'sapphire',
    access: 'account',
    schemaType: 'WebApplication',
    content: {
      en: {
        category: 'Personal finance and management',
        headline: 'Your finances. In perspective.',
        short:
          'A personal finance platform designed to bring clarity to spending, cash flow, budgets, assets and financial obligations.',
        description:
          'Ledger keeps monthly cash flow, budgets, net worth and loans in one place. It is a private, account-based application rather than an open dashboard.',
        highlights: ['Cash flow', 'Budgets', 'Loans'],
        features: [
          {
            title: 'Income and expenses',
            text: 'Record transactions, sort them into your own categories and keep recurring costs in view.',
          },
          {
            title: 'Monthly budgets',
            text: 'Plan savings and category allowances, then compare them with actual spending.',
          },
          {
            title: 'Cash flow',
            text: 'Charts of income against expenses and spending by category, with automatic month-end snapshots.',
          },
          {
            title: 'Net worth',
            text: 'Balances from linked bank accounts, set against outstanding loans.',
          },
          {
            title: 'Saving pot',
            text: 'A savings balance with its own activity history.',
          },
          {
            title: 'Loans and repayment',
            text: 'Estimates of monthly payments, accrued interest and remaining terms.',
          },
          {
            title: 'Bank activity',
            text: 'An optional SePay connection brings bank activity in for review and classification.',
          },
        ],
        experience: 'Record, plan and see where you stand',
        start: [
          'Ask an administrator for an account; there is no public sign-up.',
          'Sign in, set your own password and choose a currency.',
          'Record transactions, or connect a bank through SePay if you want to.',
        ],
        access:
          'By invitation. An administrator creates accounts; there is no public sign-up.',
        languages: 'English interface',
        note: 'Screenshots come from a separate demo copy with invented figures. No real balances or transactions appear on this site.',
        primary: { label: 'Open Ledger', href: 'https://ledger.apexvoid.net' },
        secondary: { label: 'Learn about Ledger', href: '#features' },
      },
      vi: {
        category: 'Tài chính và quản lý cá nhân',
        headline: 'Tài chính của bạn, thật rõ ràng.',
        short:
          'Nền tảng tài chính cá nhân giúp nhìn rõ chi tiêu, dòng tiền, ngân sách, tài sản và các nghĩa vụ tài chính.',
        description:
          'Ledger gom dòng tiền hằng tháng, ngân sách, tài sản ròng và khoản vay về một nơi. Đây là ứng dụng riêng tư theo tài khoản, không phải bảng điều khiển mở.',
        highlights: ['Dòng tiền', 'Ngân sách', 'Khoản vay'],
        features: [
          {
            title: 'Thu và chi',
            text: 'Ghi lại giao dịch, phân loại theo danh mục riêng và theo dõi các khoản cố định.',
          },
          {
            title: 'Ngân sách tháng',
            text: 'Lên kế hoạch tiết kiệm và hạn mức theo danh mục, rồi so với chi tiêu thực tế.',
          },
          {
            title: 'Dòng tiền',
            text: 'Biểu đồ thu, chi và chi tiêu theo danh mục, có chốt số tự động cuối tháng.',
          },
          {
            title: 'Tài sản ròng',
            text: 'Số dư từ tài khoản ngân hàng đã liên kết, trừ đi dư nợ khoản vay.',
          },
          {
            title: 'Quỹ tiết kiệm',
            text: 'Số dư tiết kiệm kèm lịch sử biến động riêng.',
          },
          {
            title: 'Khoản vay và trả nợ',
            text: 'Ước tính số tiền trả hằng tháng, lãi cộng dồn và số kỳ còn lại.',
          },
          {
            title: 'Biến động ngân hàng',
            text: 'Kết nối SePay tùy chọn, đưa biến động tài khoản vào để xem lại và phân loại.',
          },
        ],
        experience: 'Ghi chép, lên kế hoạch và biết mình đang ở đâu',
        start: [
          'Đề nghị quản trị viên tạo tài khoản; không mở đăng ký công khai.',
          'Đăng nhập, đặt mật khẩu riêng và chọn đơn vị tiền tệ.',
          'Ghi lại giao dịch, hoặc kết nối ngân hàng qua SePay nếu muốn.',
        ],
        access:
          'Theo lời mời. Quản trị viên tạo tài khoản; không mở đăng ký công khai.',
        languages: 'Giao diện tiếng Anh',
        note: 'Ảnh chụp lấy từ một bản demo riêng với số liệu tự đặt. Trang này không hiển thị số dư hay giao dịch thật nào.',
        primary: { label: 'Mở Ledger', href: 'https://ledger.apexvoid.net' },
        secondary: { label: 'Tìm hiểu Ledger', href: '#features' },
      },
    },
    website: 'https://ledger.apexvoid.net',
    platforms: ['Web'],
    cover: media(
      'ledger/overview',
      900,
      [
        'Ledger overview with financial position, monthly income and expenses and budget health, using invented figures',
        'Trang tổng quan Ledger với vị thế tài chính, thu chi trong tháng và tình trạng ngân sách, dùng số liệu tự đặt',
      ],
      [
        'Overview · Demo with invented figures',
        'Tổng quan · Demo, số liệu tự đặt',
      ],
    ),
    workflow: [
      step(
        media(
          'ledger/cash-flow',
          900,
          [
            'Cash flow page with the month’s income, expenses, savings rate and list of transactions',
            'Trang dòng tiền với thu, chi, tỷ lệ tiết kiệm và danh sách giao dịch trong tháng',
          ],
          [
            'Cash flow · Demo with invented figures',
            'Dòng tiền · Demo, số liệu tự đặt',
          ],
        ),
        ['Record the month', 'Ghi lại trong tháng'],
        [
          'Income and expenses go into your own categories, next to the fixed costs already scheduled.',
          'Thu và chi được xếp vào danh mục riêng, cạnh các khoản cố định đã lên lịch.',
        ],
      ),
      step(
        media(
          'ledger/budget',
          900,
          [
            'Budget page showing what is safe to spend and progress for each category',
            'Trang ngân sách cho thấy số tiền còn tiêu được và tiến độ từng danh mục',
          ],
          [
            'Budget · Demo with invented figures',
            'Ngân sách · Demo, số liệu tự đặt',
          ],
        ),
        ['Plan the spending', 'Lên kế hoạch chi tiêu'],
        [
          'Set planned savings and an allowance per category, then watch how much is still safe to spend.',
          'Đặt mức tiết kiệm và hạn mức từng danh mục, rồi theo dõi số tiền còn có thể tiêu.',
        ],
      ),
      step(
        media(
          'ledger/loans',
          900,
          [
            'Loans page with estimated monthly payments and balances for two example loans',
            'Trang khoản vay với số trả hằng tháng ước tính và dư nợ của hai khoản vay ví dụ',
          ],
          [
            'Loans · Demo with invented figures',
            'Khoản vay · Demo, số liệu tự đặt',
          ],
        ),
        ['Keep obligations in view', 'Nắm rõ nghĩa vụ trả nợ'],
        [
          'Each loan shows its estimated payment, accrued interest, balance and when it ends.',
          'Mỗi khoản vay hiển thị số trả ước tính, lãi cộng dồn, dư nợ và thời điểm tất toán.',
        ],
      ),
    ],
    gallery: [
      media(
        'ledger/overview-mobile',
        1560,
        [
          'Ledger on a phone with the position summary, this month’s spending and the tab bar',
          'Ledger trên điện thoại với tóm tắt vị thế, chi tiêu tháng này và thanh điều hướng',
        ],
        [
          'On a phone · Demo with invented figures',
          'Trên điện thoại · Demo, số liệu tự đặt',
        ],
        'tall',
      ),
    ],
    seo: {
      en: { title: 'Ledger: personal finance' },
      vi: { title: 'Ledger: tài chính cá nhân' },
    },
  },
  {
    id: 'photobooth',
    slug: 'photobooth',
    name: 'ApexVoid Photobooth',
    officialName: 'ApexVoid Photobooth',
    visibility: 'public',
    featured: true,
    order: 4,
    theme: 'rose',
    access: 'download',
    schemaType: 'SoftwareApplication',
    content: {
      en: {
        category: 'Photography and creative experiences',
        headline: 'Make moments memorable.',
        short:
          'Professional desktop photobooth software that transforms photography sessions into memorable creative experiences.',
        description:
          'A local-first Windows photobooth for events: connect a camera, guide guests through a session, compose a frame, then print or export the result.',
        highlights: ['Canon and webcam', 'Custom frames', 'Printing'],
        features: [
          {
            title: 'Cameras',
            text: 'Compatible Canon EOS cameras through the Canon EDSDK, Windows webcams, and a clearly labelled simulated camera for testing.',
          },
          {
            title: 'Guest sessions',
            text: 'A fullscreen Booth Mode with live preview, countdown and a review where guests choose the photos for their frame.',
          },
          {
            title: 'Frames',
            text: 'Built-in layouts, a frame builder and your own PNG artwork.',
          },
          {
            title: 'Colour styles',
            text: 'Optional photo enhancement with eight styles and an intensity control, and a choice of looks for guests. Originals are never changed.',
          },
          {
            title: 'Local media library',
            text: 'Sessions stay on the computer, with search, ZIP export and a recoverable trash.',
          },
          {
            title: 'Printing and export',
            text: 'Windows printing with print history and reprints.',
          },
        ],
        experience: 'Pick a frame, shoot, print',
        start: [
          'Download the executable from the official page and check its SHA-256.',
          'Run it on Windows 10 or 11 x64 with Microsoft Edge WebView2.',
          'Connect a camera, or turn on the simulated camera to look around first.',
        ],
        access:
          'Download from the official site. The application code is MIT licensed.',
        languages: 'English and Vietnamese',
        note: 'Screenshots show demo mode with a simulated camera. The executable is not code-signed yet; check its SHA-256 on the download page.',
        primary: {
          label: 'Download for Windows',
          href: 'https://photobooth.apexvoid.net/download/',
        },
        secondary: {
          label: 'Explore documentation',
          href: 'https://photobooth.apexvoid.net/docs/',
        },
      },
      vi: {
        category: 'Nhiếp ảnh và trải nghiệm sáng tạo',
        headline: 'Lưu giữ khoảnh khắc đáng nhớ.',
        short:
          'Phần mềm photobooth trên máy tính, biến mỗi buổi chụp thành một trải nghiệm đáng nhớ.',
        description:
          'Photobooth trên Windows ưu tiên lưu tại máy cho sự kiện: kết nối camera, hướng dẫn khách chụp, ghép khung rồi in hoặc xuất ảnh.',
        highlights: ['Canon và webcam', 'Khung tùy chỉnh', 'In ảnh'],
        features: [
          {
            title: 'Camera',
            text: 'Máy ảnh Canon EOS tương thích qua Canon EDSDK, webcam trên Windows và camera mô phỏng có ghi nhãn rõ ràng để thử nghiệm.',
          },
          {
            title: 'Phiên chụp của khách',
            text: 'Chế độ Booth toàn màn hình với xem trước, đếm ngược và bước chọn ảnh cho khung.',
          },
          {
            title: 'Khung ảnh',
            text: 'Bố cục có sẵn, trình tạo khung và hình PNG của riêng bạn.',
          },
          {
            title: 'Phong cách màu',
            text: 'Tùy chọn chỉnh ảnh với tám phong cách, thanh cường độ và cho khách tự chọn. Ảnh gốc không bao giờ bị sửa.',
          },
          {
            title: 'Thư viện lưu tại máy',
            text: 'Ảnh nằm trên máy tính, có tìm kiếm, xuất ZIP và thùng rác khôi phục được.',
          },
          {
            title: 'In và xuất ảnh',
            text: 'In trên Windows, có lịch sử in và in lại.',
          },
        ],
        experience: 'Chọn khung, chụp, in',
        start: [
          'Tải tệp chạy từ trang chính thức và kiểm tra mã SHA-256.',
          'Chạy trên Windows 10 hoặc 11 x64 có Microsoft Edge WebView2.',
          'Kết nối camera, hoặc bật camera mô phỏng để xem thử trước.',
        ],
        access: 'Tải từ trang chính thức. Mã ứng dụng theo giấy phép MIT.',
        languages: 'Tiếng Anh và tiếng Việt',
        note: 'Ảnh chụp màn hình thể hiện chế độ demo với camera mô phỏng. Tệp chạy chưa được ký số; hãy kiểm tra SHA-256 trên trang tải xuống.',
        primary: {
          label: 'Tải cho Windows',
          href: 'https://photobooth.apexvoid.net/vi/download/',
        },
        secondary: {
          label: 'Đọc tài liệu',
          href: 'https://photobooth.apexvoid.net/docs/',
        },
      },
    },
    website: 'https://photobooth.apexvoid.net',
    documentation: 'https://photobooth.apexvoid.net/docs/',
    download: 'https://photobooth.apexvoid.net/download/',
    repository: 'https://github.com/st-mich43l/apexvoid-photobooth',
    platforms: ['Windows 10/11 x64'],
    cover: media(
      'photobooth/booth-welcome',
      810,
      [
        'ApexVoid Photobooth guest welcome screen in demo mode with sample content',
        'Màn hình chào khách của ApexVoid Photobooth ở chế độ demo với nội dung mẫu',
      ],
      [
        'Booth Mode · Demo with a simulated camera',
        'Chế độ Booth · Demo với camera mô phỏng',
      ],
    ),
    workflow: [
      step(
        media(
          'photobooth/booth-frames',
          810,
          [
            'Guest frame selection screen in demo mode with sample portraits',
            'Màn hình khách chọn khung ở chế độ demo với chân dung mẫu',
          ],
          ['Frame selection · Sample portraits', 'Chọn khung · Chân dung mẫu'],
        ),
        ['Choose a frame', 'Chọn khung ảnh'],
        [
          'Guests pick a layout and colour on the touchscreen, then follow the countdown.',
          'Khách chọn bố cục và màu trên màn hình cảm ứng, rồi chụp theo đếm ngược.',
        ],
      ),
      step(
        media(
          'photobooth/guest-looks',
          810,
          [
            'Guest screen offering several colour looks, previewed on drawn sample figures',
            'Màn hình khách với nhiều phong cách màu, xem trước trên hình vẽ mẫu',
          ],
          [
            'Optional guest choice · Drawn sample figures',
            'Tùy chọn cho khách · Hình vẽ mẫu',
          ],
        ),
        ['Pick a look', 'Chọn phong cách'],
        [
          'If the operator allows it, guests choose a colour style and see it on their own photos before approving.',
          'Nếu người vận hành cho phép, khách chọn phong cách màu và xem trên ảnh của mình trước khi duyệt.',
        ],
      ),
      step(
        media(
          'photobooth/booth-result',
          810,
          [
            'Finished photo strip with buttons to print or change the design, from a simulated camera',
            'Dải ảnh hoàn chỉnh cùng nút in hoặc đổi thiết kế, chụp bằng camera mô phỏng',
          ],
          [
            'Finished strip · Simulated camera test pattern',
            'Dải ảnh hoàn chỉnh · Ảnh thử từ camera mô phỏng',
          ],
        ),
        ['Print or export', 'In hoặc xuất ảnh'],
        [
          'The finished composition can be printed through Windows, and every session stays in the local library.',
          'Ảnh ghép xong có thể in qua Windows, và mọi phiên chụp được lưu trong thư viện trên máy.',
        ],
      ),
    ],
    gallery: [
      media(
        'photobooth/studio-dashboard',
        900,
        [
          'Operator dashboard in demo mode with simulated camera, printer and storage status',
          'Bảng điều khiển ở chế độ demo với trạng thái camera mô phỏng, máy in và dung lượng',
        ],
        [
          'Studio dashboard · Demo mode',
          'Bảng điều khiển Studio · Chế độ demo',
        ],
      ),
      media(
        'photobooth/enhancement-studio',
        810,
        [
          'Enhancement Studio comparing a colour style with the original on drawn sample figures',
          'Enhancement Studio so sánh phong cách màu với ảnh gốc trên hình vẽ mẫu',
        ],
        [
          'Enhancement Studio · Drawn sample figures',
          'Enhancement Studio · Hình vẽ mẫu',
        ],
      ),
    ],
    seo: {
      en: { title: 'Photobooth: software for Windows' },
      vi: { title: 'Photobooth: phần mềm cho Windows' },
    },
  },
];
export const visibleProducts = (items: Product[]) =>
  items
    .filter((product) => product.visibility === 'public')
    .sort((a, b) => a.order - b.order);
