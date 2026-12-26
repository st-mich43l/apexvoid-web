import type {
  BoundaryKind,
  ConnectionType,
  NodeType,
} from '../data/architecture/types';
import type { ProductAccess } from '../data/products';
export type Locale = 'en' | 'vi';
export type Page =
  | 'home'
  | 'products'
  | 'architecture'
  | 'portfolio'
  | 'about'
  | 'contact'
  | 'notFound';
export const locales: Locale[] = ['en', 'vi'];
export function localePath(locale: Locale, path = '/'): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return locale === 'vi' ? `/vi${normalized}` : normalized;
}
export function currentLocale(path: string): Locale {
  return path === '/vi' || path.startsWith('/vi/') ? 'vi' : 'en';
}
export function switchLocale(path: string, locale: Locale): string {
  if (
    path === '/404.html' ||
    path === '/vi/404/' ||
    path === '/vi/404/index.html'
  )
    return locale === 'vi' ? '/vi/404/' : '/404.html';
  const withoutLocale = path.replace(/^\/vi(?=\/|$)/, '') || '/';
  return localePath(locale, withoutLocale);
}
interface Dictionary {
  nav: {
    home: string;
    products: string;
    architecture: string;
    portfolio: string;
    about: string;
    contact: string;
    updates: string;
    language: string;
    skip: string;
    menu: string;
    homeLabel: string;
    explore: string;
    connect: string;
    tradingChannel: string;
    allProducts: string;
    productsMenu: string;
  };
  theme: { label: string; light: string; dark: string; system: string };
  architecture: {
    eyebrow: string;
    first: string;
    second: string;
    intro: string;
    onThisPage: string;
    directory: string;
    directoryText: string;
    principles: string;
    sourcesTitle: string;
    sourcesText: string;
    productTitle: string;
    productText: string;
    seeAll: string;
    home: {
      eyebrow: string;
      first: string;
      second: string;
      text: string;
      link: string;
    };
    drawingLabel: string;
    legend: string;
    principle: string;
    rules: string;
    details: string;
    connections: string;
    to: string;
    checked: string;
    expand: string;
    close: string;
    clear: string;
    nodeTypes: Record<NodeType, string>;
    linkTypes: Record<ConnectionType, string>;
    boundaryKinds: Record<BoundaryKind, string>;
  };
  metadata: Record<Page, { title: string; description: string }>;
  hero: {
    kicker: string;
    headline: string;
    second: string;
    description: string;
    primary: string;
    secondary: string;
    scroll: string;
    pauseMotion: string;
    playMotion: string;
  };
  ecosystem: {
    eyebrow: string;
    line1: string;
    line2: string;
    description: string;
    all: string;
  };
  approach: {
    eyebrow: string;
    line1: string;
    line2: string;
    description: string;
    link: string;
    principles: { title: string; text: string }[];
  };
  statement: {
    eyebrow: string;
    first: string;
    second: string;
    link: string;
  };
  cta: {
    eyebrow: string;
    first: string;
    second: string;
    text: string;
    primary: string;
    secondary: string;
  };
  about: {
    eyebrow: string;
    first: string;
    second: string;
    intro: string;
    vision: string;
    visionFirst: string;
    visionSecond: string;
    paragraph1: string;
    paragraph2: string;
    valuesLabel: string;
    values: { title: string; text: string }[];
  };
  productsPage: { first: string; second: string; intro: string };
  founder: {
    eyebrow: string;
    role: string;
    explore: string;
    portraitAlt: string;
    impact: string;
    impactNote: string;
    projectsEyebrow: string;
    projectsTitle: string;
    allProjects: string;
    details: string;
    source: string;
    website: string;
    technologies: string;
    capabilitiesEyebrow: string;
    capabilitiesTitle: string;
    productsEyebrow: string;
    productsTitle: string;
    recordTitle: string;
    recordText: string;
    recordLink: string;
    built: string;
    contact: string;
    aboutText: string;
    meet: string;
  };
  contact: {
    eyebrow: string;
    first: string;
    second: string;
    intro: string;
  };
  error: {
    eyebrow: string;
    first: string;
    second: string;
    text: string;
    back: string;
  };
  footer: { description: string; tagline: string; note: string };
  product: {
    details: string;
    features: string;
    facts: string;
    access: string;
    platform: string;
    languages: string;
    liveAs: string;
    back: string;
    documentation: string;
    repository: string;
    gallery: string;
    start: string;
    enlarge: string;
    breadcrumb: string;
    accessLabels: Record<ProductAccess, string>;
    related: string;
    jump: string;
  };
}
export const dictionaries: Record<Locale, Dictionary> = {
  en: {
    nav: {
      home: 'Home',
      products: 'Products',
      architecture: 'Architecture',
      portfolio: 'Portfolio',
      about: 'About',
      contact: 'Contact',
      updates: 'Updates',
      language: 'Language',
      skip: 'Skip to content',
      menu: 'Menu',
      homeLabel: 'ApexVoid home',
      explore: 'Explore',
      connect: 'Connect',
      tradingChannel: 'Trading channel',
      allProducts: 'Explore all products',
      productsMenu: 'Show products',
    },
    architecture: {
      eyebrow: 'Architecture',
      first: 'How it is',
      second: 'put together.',
      intro:
        'How ApexVoid’s products are built, hosted, released and kept apart. Each drawing was checked against the source it names.',
      onThisPage: 'On this page',
      directory: 'Product architecture',
      directoryText: 'Each product has its own drawings on its own page.',
      principles: 'Design principles',
      sourcesTitle: 'Sources and products',
      sourcesText:
        'The product repositories are the authority. These drawings summarise them as of {date} and leave out addresses, credentials and security configuration.',
      productTitle: 'How {name} is built',
      productText: 'Components, boundaries and the path a request takes.',
      seeAll: 'The whole ApexVoid architecture',
      home: {
        eyebrow: 'Architecture',
        first: 'Separate products.',
        second: 'Visible boundaries.',
        text: 'See how the products are hosted, how a release reaches production and which service owns each decision.',
        link: 'Explore the architecture',
      },
      drawingLabel:
        'Diagram: {title}. The steps and components follow as text.',
      legend: 'Legend',
      principle: 'Engineering principle',
      rules: 'Boundaries and rules',
      details: 'Components and connections',
      connections: 'Connections',
      to: 'to',
      checked: 'Checked on {date} against',
      expand: 'Expand diagram',
      close: 'Close',
      clear: 'Clear highlight',
      nodeTypes: {
        service: 'Service',
        external: 'External system',
        database: 'Data store',
        cache: 'Cache and live state',
        broker: 'Message broker',
        client: 'Client',
        infrastructure: 'Infrastructure',
        hardware: 'Hardware',
        state: 'Stage or outcome',
      },
      linkTypes: {
        request: 'Request',
        event: 'Event',
        data: 'Data flow',
        command: 'Command',
        feedback: 'State returned',
        deployment: 'Delivery step',
        navigation: 'Link',
      },
      boundaryKinds: {
        runtime: 'Runtime boundary',
        deployment: 'Deployment boundary',
        trust: 'Trust boundary',
      },
    },
    theme: {
      label: 'Color theme',
      light: 'Cosmic Dawn, light theme',
      dark: 'Cosmic Void, dark theme',
      system: 'Follow system theme',
    },
    metadata: {
      home: {
        title: 'Home',
        description:
          'ApexVoid builds purposeful software, creative applications, and automation systems.',
      },
      products: {
        title: 'Products',
        description:
          'ApexVoid products for cultural knowledge, trading education, personal finance and photography.',
      },
      architecture: {
        title: 'Architecture',
        description:
          'How ApexVoid products are built, hosted and released: verified diagrams of the services, boundaries and delivery pipeline.',
      },
      portfolio: {
        title: 'Michael Dang — Founder & Engineer | ApexVoid',
        description:
          'Meet the engineer behind ApexVoid, with experience in cloud infrastructure, platform engineering, distributed systems and independent software development.',
      },
      about: {
        title: 'About',
        description:
          'Discover the vision, values, and engineering philosophy behind ApexVoid.',
      },
      contact: {
        title: 'Contact',
        description:
          'Connect with ApexVoid and explore the technology behind the brand.',
      },
      notFound: {
        title: 'Page not found',
        description: 'The page you are looking for could not be found.',
      },
    },
    hero: {
      kicker: 'Independent technology',
      headline: 'Beyond the known.',
      second: 'Into the extraordinary.',
      description:
        'Purposeful software, made for real life. Independent thinking for what comes next.',
      primary: 'Explore our ecosystem',
      secondary: 'Discover ApexVoid',
      scroll: 'Scroll to explore',
      pauseMotion: 'Pause galaxy animation',
      playMotion: 'Play galaxy animation',
    },
    ecosystem: {
      eyebrow: 'The ecosystem',
      line1: 'Different worlds.',
      line2: 'One vision.',
      description:
        'Four distinct experiences, connected by independent thinking and purposeful engineering.',
      all: 'All products',
    },
    approach: {
      eyebrow: 'Our approach',
      line1: 'Built with',
      line2: 'intention.',
      description:
        'We believe the best technology starts with a reason and earns its place in the real world.',
      link: 'The ApexVoid philosophy',
      principles: [
        {
          title: 'Engineered with purpose',
          text: 'Every decision starts with a problem worth solving.',
        },
        {
          title: 'Designed for real-world use',
          text: 'Thoughtful experiences shaped around practical needs.',
        },
        {
          title: 'Reliability by design',
          text: 'Careful foundations for software people can depend on.',
        },
        {
          title: 'Continuous innovation',
          text: 'Curiosity and iteration keep good ideas moving forward.',
        },
      ],
    },
    statement: {
      eyebrow: 'How we build',
      first: 'Built with purpose.',
      second: 'Designed without limits.',
      link: 'Get to know us',
    },
    cta: {
      eyebrow: 'The next chapter',
      first: 'Create beyond',
      second: 'boundaries.',
      text: 'Explore purposeful software and independent products built to make ideas useful.',
      primary: 'Explore products',
      secondary: 'Get in touch',
    },
    about: {
      eyebrow: 'About ApexVoid',
      first: 'Independent',
      second: 'by design.',
      intro:
        'ApexVoid is an independent technology brand exploring what software can be when purpose and imagination work together.',
      vision: 'Our vision',
      visionFirst: 'Build beyond',
      visionSecond: 'the expected.',
      paragraph1:
        'We create software products, automation systems, and creative applications for real needs. Our approach begins with a question: how can technology make an idea more useful, expressive, or accessible?',
      paragraph2:
        'From first concept to ongoing improvement, we value considered design, dependable engineering, and the freedom to explore new possibilities.',
      valuesLabel: 'What guides us',
      values: [
        {
          title: 'Purpose',
          text: 'Build with a clear reason and focus on what matters.',
        },
        {
          title: 'Craft',
          text: 'Care about the details, from foundations to experience.',
        },
        {
          title: 'Independence',
          text: 'Think openly and make deliberate choices.',
        },
        {
          title: 'Progress',
          text: 'Keep learning, refining, and moving forward.',
        },
      ],
    },
    productsPage: {
      first: 'Technology',
      second: 'with purpose.',
      intro:
        'Each ApexVoid product has its own subject, audience and way of working. Here is what each one does, who can use it and where it runs.',
    },
    founder: {
      eyebrow: 'The engineer behind ApexVoid',
      role: 'Founder',
      explore: 'Explore my full portfolio',
      portraitAlt: 'Portrait of Michael Dang',
      impact: 'Engineering impact',
      impactNote:
        'Results from my engineering roles as of {date}, not ApexVoid product figures.',
      projectsEyebrow: 'Selected engineering',
      projectsTitle: 'Selected engineering work',
      allProjects: 'All projects and details',
      details: 'Details',
      source: 'Source code',
      website: 'Website',
      technologies: 'Technologies',
      capabilitiesEyebrow: 'Capabilities',
      capabilitiesTitle: 'What I work with',
      productsEyebrow: 'Building ApexVoid',
      productsTitle: 'Products I founded',
      recordTitle: 'The full record',
      recordText:
        'Experience, projects, education and certifications are on my personal portfolio.',
      recordLink: 'View experience and projects',
      built: 'How my portfolio is built',
      contact: 'Get in touch',
      aboutText: 'ApexVoid was founded by',
      meet: 'Meet the founder',
    },
    contact: {
      eyebrow: 'Contact',
      first: 'Let’s make',
      second: 'something matter.',
      intro:
        'Questions about a product or the ideas behind ApexVoid? Send an email or connect through the profiles below.',
    },
    error: {
      eyebrow: '404 / Signal lost',
      first: 'Off the',
      second: 'map.',
      text: 'This page couldn’t be found. Let’s get you back to familiar space.',
      back: 'Return home',
    },
    footer: {
      description: 'Independent technology, engineered with purpose.',
      tagline: 'Beyond boundaries. Into the void.',
      note: 'Ideas move further when purpose leads.',
    },
    product: {
      details: 'Product details',
      features: 'What it does',
      facts: 'At a glance',
      access: 'Access',
      platform: 'Platform',
      languages: 'Language',
      liveAs: 'Live under the name',
      back: 'All products',
      documentation: 'Documentation',
      repository: 'Source code',
      gallery: 'More views',
      start: 'Getting started',
      enlarge: 'Full size',
      breadcrumb: 'Breadcrumb',
      accessLabels: {
        web: 'Open in your browser',
        knowledge: 'Open to read, no account',
        account: 'Account by invitation',
        download: 'Windows download',
      },
      related: 'More from ApexVoid',
      jump: 'Jump to a product',
    },
  },
  vi: {
    nav: {
      home: 'Trang chủ',
      products: 'Sản phẩm',
      architecture: 'Kiến trúc',
      portfolio: 'Hồ sơ',
      about: 'Giới thiệu',
      contact: 'Liên hệ',
      updates: 'Tin mới',
      language: 'Ngôn ngữ',
      skip: 'Chuyển đến nội dung',
      menu: 'Menu',
      homeLabel: 'Trang chủ ApexVoid',
      explore: 'Khám phá',
      connect: 'Kết nối',
      tradingChannel: 'Kênh giao dịch',
      allProducts: 'Xem tất cả sản phẩm',
      productsMenu: 'Hiện danh sách sản phẩm',
    },
    architecture: {
      eyebrow: 'Kiến trúc',
      first: 'Mọi thứ',
      second: 'ghép lại ra sao.',
      intro:
        'Sản phẩm của ApexVoid được xây dựng, lưu trữ, phát hành và tách biệt thế nào. Mỗi sơ đồ đều được đối chiếu với nguồn ghi bên dưới.',
      onThisPage: 'Trong trang này',
      directory: 'Kiến trúc từng sản phẩm',
      directoryText: 'Mỗi sản phẩm có sơ đồ riêng trên trang của nó.',
      principles: 'Nguyên tắc thiết kế',
      sourcesTitle: 'Nguồn và sản phẩm',
      sourcesText:
        'Kho mã của từng sản phẩm là nguồn chuẩn. Các sơ đồ tóm lược theo ngày {date} và không nêu địa chỉ, thông tin xác thực hay cấu hình bảo mật.',
      productTitle: '{name} được xây thế nào',
      productText: 'Thành phần, ranh giới và đường đi của một yêu cầu.',
      seeAll: 'Toàn bộ kiến trúc ApexVoid',
      home: {
        eyebrow: 'Kiến trúc',
        first: 'Sản phẩm tách biệt.',
        second: 'Ranh giới rõ ràng.',
        text: 'Xem sản phẩm được lưu trữ ra sao, một bản phát hành tới production thế nào và dịch vụ nào quyết định việc gì.',
        link: 'Khám phá kiến trúc',
      },
      drawingLabel:
        'Sơ đồ: {title}. Các bước và thành phần được viết lại bên dưới.',
      legend: 'Chú giải',
      principle: 'Nguyên tắc kỹ thuật',
      rules: 'Ranh giới và quy tắc',
      details: 'Thành phần và kết nối',
      connections: 'Kết nối',
      to: 'tới',
      checked: 'Đối chiếu ngày {date} với',
      expand: 'Phóng to sơ đồ',
      close: 'Đóng',
      clear: 'Bỏ đánh dấu',
      nodeTypes: {
        service: 'Dịch vụ',
        external: 'Hệ thống bên ngoài',
        database: 'Kho dữ liệu',
        cache: 'Cache, trạng thái sống',
        broker: 'Hàng đợi sự kiện',
        client: 'Phía người dùng',
        infrastructure: 'Hạ tầng',
        hardware: 'Phần cứng',
        state: 'Giai đoạn, kết quả',
      },
      linkTypes: {
        request: 'Yêu cầu',
        event: 'Sự kiện',
        data: 'Luồng dữ liệu',
        command: 'Lệnh',
        feedback: 'Trạng thái trả về',
        deployment: 'Bước phát hành',
        navigation: 'Liên kết',
      },
      boundaryKinds: {
        runtime: 'Ranh giới thực thi',
        deployment: 'Ranh giới triển khai',
        trust: 'Ranh giới tin cậy',
      },
    },
    theme: {
      label: 'Giao diện màu',
      light: 'Cosmic Dawn, giao diện sáng',
      dark: 'Cosmic Void, giao diện tối',
      system: 'Theo giao diện thiết bị',
    },
    metadata: {
      home: {
        title: 'Trang chủ',
        description:
          'ApexVoid phát triển phần mềm, ứng dụng sáng tạo và hệ thống tự động hóa có mục đích.',
      },
      products: {
        title: 'Sản phẩm',
        description:
          'Sản phẩm ApexVoid về tri thức văn hóa, kiến thức giao dịch, tài chính cá nhân và nhiếp ảnh.',
      },
      architecture: {
        title: 'Kiến trúc',
        description:
          'Sản phẩm ApexVoid được xây, lưu trữ và phát hành ra sao: sơ đồ đã đối chiếu về dịch vụ, ranh giới và quy trình phát hành.',
      },
      portfolio: {
        title: 'Đặng Bảo Phong — Nhà sáng lập & Kỹ sư | ApexVoid',
        description:
          'Gặp người kỹ sư đằng sau ApexVoid, với kinh nghiệm về hạ tầng đám mây, kỹ thuật nền tảng, hệ thống phân tán và phát triển phần mềm độc lập.',
      },
      about: {
        title: 'Giới thiệu',
        description:
          'Tìm hiểu tầm nhìn, giá trị và triết lý kỹ thuật của ApexVoid.',
      },
      contact: {
        title: 'Liên hệ',
        description:
          'Kết nối với ApexVoid và tìm hiểu công nghệ đằng sau thương hiệu.',
      },
      notFound: {
        title: 'Không tìm thấy trang',
        description: 'Không tìm thấy trang bạn đang tìm kiếm.',
      },
    },
    hero: {
      kicker: 'Công nghệ độc lập',
      headline: 'Vượt khỏi điều đã biết.',
      // The non-breaking space keeps the compound word together.
      second: 'Chạm tới điều phi\u00a0thường.',
      description:
        'Phần mềm có mục đích, tạo ra cho đời sống thực. Tư duy độc lập cho những điều sắp tới.',
      primary: 'Khám phá hệ sinh thái',
      secondary: 'Tìm hiểu ApexVoid',
      scroll: 'Cuộn để khám phá',
      pauseMotion: 'Tạm dừng chuyển động thiên hà',
      playMotion: 'Phát chuyển động thiên hà',
    },
    ecosystem: {
      eyebrow: 'Hệ sinh thái',
      line1: 'Những thế giới riêng.',
      line2: 'Chung một tầm nhìn.',
      description:
        'Bốn trải nghiệm riêng biệt, gắn kết bởi tư duy độc lập và kỹ thuật có chủ đích.',
      all: 'Tất cả sản phẩm',
    },
    approach: {
      eyebrow: 'Cách tiếp cận',
      line1: 'Xây dựng bằng',
      line2: 'sự chủ đích.',
      description:
        'Chúng tôi tin rằng công nghệ tốt bắt đầu từ một mục đích rõ ràng và mang lại giá trị trong thực tế.',
      link: 'Triết lý của ApexVoid',
      principles: [
        {
          title: 'Kỹ thuật có mục đích',
          text: 'Mỗi quyết định bắt đầu từ một vấn đề đáng giải quyết.',
        },
        {
          title: 'Thiết kế cho thực tế',
          text: 'Trải nghiệm được cân nhắc dựa trên nhu cầu thiết thực.',
        },
        {
          title: 'Tin cậy từ nền tảng',
          text: 'Nền tảng vững chắc cho phần mềm có thể tin dùng.',
        },
        {
          title: 'Không ngừng đổi mới',
          text: 'Sự tò mò và cải tiến liên tục giúp ý tưởng tiến xa hơn.',
        },
      ],
    },
    statement: {
      eyebrow: 'Cách chúng tôi xây dựng',
      first: 'Xây dựng có mục đích.',
      second: 'Thiết kế không giới hạn.',
      link: 'Tìm hiểu thêm',
    },
    cta: {
      eyebrow: 'Chặng đường tiếp theo',
      first: 'Sáng tạo vượt',
      second: 'mọi giới hạn.',
      text: 'Khám phá phần mềm có mục đích và những sản phẩm độc lập biến ý tưởng thành giá trị.',
      primary: 'Khám phá sản phẩm',
      secondary: 'Liên hệ',
    },
    about: {
      eyebrow: 'Về ApexVoid',
      first: 'Độc lập',
      second: 'từ tư duy.',
      intro:
        'ApexVoid là thương hiệu công nghệ độc lập, khám phá những khả năng mới khi mục đích và trí tưởng tượng cùng song hành.',
      vision: 'Tầm nhìn',
      visionFirst: 'Vượt qua',
      visionSecond: 'những giới hạn.',
      paragraph1:
        'Chúng tôi xây dựng phần mềm, hệ thống tự động hóa và ứng dụng sáng tạo cho những nhu cầu thực tế. Chúng tôi luôn đặt câu hỏi: công nghệ có thể giúp một ý tưởng trở nên hữu ích, giàu tính biểu đạt hoặc dễ tiếp cận hơn như thế nào?',
      paragraph2:
        'Từ ý tưởng ban đầu đến quá trình cải tiến, chúng tôi coi trọng thiết kế thấu đáo, kỹ thuật đáng tin cậy và sự tự do khám phá những khả năng mới.',
      valuesLabel: 'Điều dẫn lối',
      values: [
        {
          title: 'Mục đích',
          text: 'Xây dựng với lý do rõ ràng và tập trung vào điều quan trọng.',
        },
        {
          title: 'Chất lượng',
          text: 'Chú trọng từng chi tiết, từ nền tảng đến trải nghiệm.',
        },
        {
          title: 'Độc lập',
          text: 'Tư duy cởi mở và đưa ra lựa chọn có cân nhắc.',
        },
        {
          title: 'Tiến bộ',
          text: 'Không ngừng học hỏi, hoàn thiện và tiến về phía trước.',
        },
      ],
    },
    productsPage: {
      first: 'Công nghệ',
      second: 'có mục đích.',
      intro:
        'Mỗi sản phẩm ApexVoid có lĩnh vực, người dùng và cách làm riêng. Dưới đây là việc từng sản phẩm làm được, ai dùng được và chạy ở đâu.',
    },
    founder: {
      eyebrow: 'Người kỹ sư đằng sau ApexVoid',
      role: 'Nhà sáng lập',
      explore: 'Xem hồ sơ đầy đủ',
      portraitAlt: 'Chân dung Đặng Bảo Phong',
      impact: 'Dấu ấn kỹ thuật',
      impactNote:
        'Kết quả từ công việc kỹ sư của tôi tính đến {date}, không phải số liệu sản phẩm ApexVoid.',
      projectsEyebrow: 'Dự án chọn lọc',
      projectsTitle: 'Dự án kỹ thuật tiêu biểu',
      allProjects: 'Tất cả dự án và chi tiết',
      details: 'Chi tiết',
      source: 'Mã nguồn',
      website: 'Trang web',
      technologies: 'Công nghệ',
      capabilitiesEyebrow: 'Năng lực',
      capabilitiesTitle: 'Lĩnh vực chuyên môn',
      productsEyebrow: 'Xây dựng ApexVoid',
      productsTitle: 'Sản phẩm tôi sáng lập',
      recordTitle: 'Hồ sơ đầy đủ',
      recordText:
        'Kinh nghiệm, dự án, học vấn và chứng chỉ có trên trang hồ sơ cá nhân của tôi.',
      recordLink: 'Xem kinh nghiệm và dự án',
      built: 'Portfolio được xây thế nào',
      contact: 'Liên hệ',
      aboutText: 'ApexVoid được sáng lập bởi',
      meet: 'Gặp nhà sáng lập',
    },
    contact: {
      eyebrow: 'Liên hệ',
      first: 'Cùng tạo nên',
      second: 'điều ý nghĩa.',
      intro:
        'Bạn có câu hỏi về sản phẩm hoặc ý tưởng đằng sau ApexVoid? Hãy gửi email hoặc kết nối qua các trang dưới đây.',
    },
    error: {
      eyebrow: '404 / Mất tín hiệu',
      first: 'Lạc khỏi',
      second: 'bản đồ.',
      text: 'Không tìm thấy trang này. Hãy trở về nơi quen thuộc.',
      back: 'Về trang chủ',
    },
    footer: {
      description: 'Công nghệ độc lập, được xây dựng có mục đích.',
      tagline: 'Vượt mọi giới hạn. Bước vào khoảng không.',
      note: 'Ý tưởng tiến xa hơn khi có mục đích dẫn đường.',
    },
    product: {
      details: 'Chi tiết sản phẩm',
      features: 'Tính năng',
      facts: 'Thông tin chính',
      access: 'Truy cập',
      platform: 'Nền tảng',
      languages: 'Ngôn ngữ',
      liveAs: 'Hoạt động với tên',
      back: 'Tất cả sản phẩm',
      documentation: 'Tài liệu',
      repository: 'Mã nguồn',
      gallery: 'Hình ảnh khác',
      start: 'Bắt đầu',
      enlarge: 'Xem cỡ lớn',
      breadcrumb: 'Đường dẫn',
      accessLabels: {
        web: 'Dùng trên trình duyệt',
        knowledge: 'Đọc tự do, không cần tài khoản',
        account: 'Tài khoản theo lời mời',
        download: 'Tải về cho Windows',
      },
      related: 'Sản phẩm khác của ApexVoid',
      jump: 'Đến một sản phẩm',
    },
  },
};
