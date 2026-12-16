import { source } from './sources';
import { photoboothLayouts } from './layouts/photobooth';
import { text, type Diagram } from './types';

export const photobooth: Diagram = {
  id: 'photobooth',
  number: '09',
  product: 'photobooth',
  title: text(
    'Photobooth desktop architecture',
    'Kiến trúc Photobooth trên máy',
  ),
  description: text(
    'One Windows application that drives the camera, runs the guest session and keeps every file on the machine. No server is involved.',
    'Một ứng dụng Windows điều khiển máy ảnh, dẫn khách qua lượt chụp và giữ mọi tệp ngay trên máy. Không có máy chủ nào.',
  ),
  principle: text(
    'Local-first media ownership, native hardware access and reliable offline operation.',
    'Ảnh thuộc về máy tại chỗ, truy cập phần cứng trực tiếp và vận hành ngoại tuyến tin cậy.',
  ),
  nodes: [
    {
      id: 'studio',
      type: 'client',
      name: 'Studio',
      lines: [text('Operator', 'Vận hành')],
      responsibility: text(
        'The operator’s screens: camera, frames, library, printer and settings.',
        'Màn hình của người vận hành: máy ảnh, khung, thư viện, máy in và cài đặt.',
      ),
    },
    {
      id: 'booth',
      type: 'client',
      name: 'Booth Mode',
      lines: [text('Guest', 'Khách')],
      responsibility: text(
        'The fullscreen guest journey, with a restricted set of actions.',
        'Hành trình toàn màn hình của khách, chỉ được một số thao tác.',
      ),
    },
    {
      id: 'bridge',
      type: 'service',
      name: text('Wails bridge', 'Cầu nối Wails'),
      tech: 'React · TS',
      lines: [text('UI to Go', 'Giao diện ↔ Go')],
      responsibility: text(
        'Connects the web interface to the Go services inside one process.',
        'Nối giao diện web với dịch vụ Go trong cùng một tiến trình.',
      ),
    },
    {
      id: 'session',
      type: 'service',
      name: text('Capture session', 'Lượt chụp'),
      tech: 'Go',
      lines: [
        text('Countdown, capture', 'Đếm ngược, chụp'),
        text('Photo selection', 'Chọn ảnh'),
      ],
      responsibility: text(
        'Runs the shooting state machine and records the session.',
        'Chạy máy trạng thái chụp và ghi lại lượt chụp.',
      ),
    },
    {
      id: 'camera',
      type: 'service',
      name: text('Camera adapters', 'Adapter máy ảnh'),
      tech: 'Go',
      lines: [text('One interface, any camera', 'Một giao diện cho máy ảnh')],
      responsibility: text(
        'One abstraction over the supported cameras, plus a clearly labelled simulated one.',
        'Một lớp chung cho các loại máy ảnh, kèm một máy giả lập được ghi rõ.',
      ),
    },
    {
      id: 'canon',
      type: 'hardware',
      name: 'Canon EOS',
      tech: 'EDSDK',
      responsibility: text(
        'Canon cameras through the vendor’s SDK. Not yet verified on the physical target camera.',
        'Máy Canon qua SDK của hãng. Chưa xác minh trên máy ảnh thật dự kiến dùng.',
      ),
    },
    {
      id: 'webcam',
      type: 'hardware',
      name: 'Webcam',
      tech: 'FFmpeg',
      responsibility: text(
        'USB cameras, driven through a separate FFmpeg process.',
        'Máy ảnh USB, điều khiển qua một tiến trình FFmpeg riêng.',
      ),
    },
    {
      id: 'metadata',
      type: 'database',
      name: 'SQLite',
      lines: [text('Sessions, history', 'Lượt chụp, lịch sử')],
      responsibility: text(
        'Session, media and print metadata.',
        'Siêu dữ liệu lượt chụp, ảnh và lệnh in.',
      ),
    },
    {
      id: 'media',
      type: 'database',
      name: text('Media files', 'Tệp ảnh'),
      lines: [text('Originals kept', 'Giữ ảnh gốc')],
      responsibility: text(
        'Originals are written before their database row and are never overwritten.',
        'Ảnh gốc được ghi trước bản ghi dữ liệu và không bao giờ bị ghi đè.',
      ),
    },
    {
      id: 'enhance',
      type: 'service',
      name: text('Colour looks', 'Chỉnh màu'),
      lines: [text('Optional, off by default', 'Tùy chọn, mặc định tắt')],
      responsibility: text(
        'Grades copies of the selected photos. Originals are left unchanged.',
        'Chỉnh màu trên bản sao của ảnh được chọn. Ảnh gốc giữ nguyên.',
      ),
    },
    {
      id: 'compose',
      type: 'service',
      name: text('Frame composition', 'Ghép khung'),
      lines: [text('Print-size render', 'Kết xuất đúng cỡ in')],
      responsibility: text(
        'Places the photos in the chosen frame at the exact print size.',
        'Đặt ảnh vào khung đã chọn đúng kích thước in.',
      ),
    },
    {
      id: 'print',
      type: 'service',
      name: text('Print and export', 'In và xuất'),
      lines: [text('Windows print system', 'Hệ in của Windows')],
      responsibility: text(
        'Sends the finished picture to the Windows spooler or exports it, and keeps a print history.',
        'Gửi ảnh hoàn chỉnh tới hàng đợi in Windows hoặc xuất tệp, và giữ lịch sử in.',
      ),
    },
    {
      id: 'printer',
      type: 'hardware',
      name: text('Printer', 'Máy in'),
      responsibility: text(
        'Physical output has not been verified on real printers.',
        'Kết quả in vật lý chưa được xác minh trên máy in thật.',
      ),
    },
  ],
  connections: [
    {
      id: 'operate',
      from: 'studio',
      to: 'bridge',
      type: 'request',
      label: text('actions', 'thao tác'),
    },
    {
      id: 'guest',
      from: 'booth',
      to: 'bridge',
      type: 'request',
      label: text('guest actions', 'thao tác của khách'),
      step: 1,
    },
    {
      id: 'call',
      from: 'bridge',
      to: 'session',
      type: 'request',
      label: text('calls', 'gọi'),
    },
    {
      id: 'shoot',
      from: 'session',
      to: 'camera',
      type: 'command',
      label: text('preview, capture', 'xem trước, chụp'),
      step: 2,
    },
    {
      id: 'canon-link',
      from: 'camera',
      to: 'canon',
      type: 'command',
      label: text('EDSDK', 'EDSDK'),
    },
    {
      id: 'webcam-link',
      from: 'camera',
      to: 'webcam',
      type: 'command',
      label: text('FFmpeg', 'FFmpeg'),
    },
    {
      id: 'originals',
      from: 'camera',
      to: 'media',
      type: 'data',
      label: text('originals', 'ảnh gốc'),
    },
    {
      id: 'record',
      from: 'session',
      to: 'metadata',
      type: 'data',
      label: text('metadata', 'siêu dữ liệu'),
    },
    {
      id: 'chosen',
      from: 'media',
      to: 'enhance',
      type: 'data',
      label: text('selected photos', 'ảnh đã chọn'),
      step: 3,
    },
    {
      id: 'plain',
      from: 'media',
      to: 'compose',
      type: 'data',
      label: text('without a look', 'không chỉnh màu'),
    },
    {
      id: 'graded',
      from: 'enhance',
      to: 'compose',
      type: 'data',
      label: text('graded copy', 'bản đã chỉnh'),
      step: 4,
    },
    {
      id: 'save',
      from: 'compose',
      to: 'media',
      type: 'data',
      label: text('composed file', 'ảnh ghép'),
      step: 5,
    },
    {
      id: 'send',
      from: 'compose',
      to: 'print',
      type: 'data',
      label: text('finished picture', 'ảnh hoàn chỉnh'),
      step: 6,
    },
    {
      id: 'paper',
      from: 'print',
      to: 'printer',
      type: 'command',
      label: text('spooler', 'hàng đợi in'),
    },
  ],
  boundaries: [
    {
      id: 'app',
      kind: 'runtime',
      label: text(
        'One Windows app · offline',
        'Một ứng dụng Windows · offline',
      ),
      nodes: [
        'studio',
        'booth',
        'bridge',
        'session',
        'camera',
        'metadata',
        'media',
        'enhance',
        'compose',
        'print',
      ],
    },
  ],
  steps: [
    text(
      'A guest picks a frame in Booth Mode.',
      'Khách chọn khung trong Booth Mode.',
    ),
    text(
      'Live preview and countdown lead to the captures.',
      'Xem trước và đếm ngược rồi chụp.',
    ),
    text('The guest selects the photos.', 'Khách chọn ảnh.'),
    text(
      'If the operator enabled it, a colour look is applied to copies.',
      'Nếu người vận hành bật, màu được áp lên bản sao.',
    ),
    text(
      'The frame is composed and saved on the machine.',
      'Ảnh được ghép khung và lưu trên máy.',
    ),
    text(
      'The result is printed or exported.',
      'Ảnh thành phẩm được in hoặc xuất.',
    ),
  ],
  rules: [
    text(
      'There is no cloud storage, remote server or cloud AI.',
      'Không có lưu trữ đám mây, máy chủ từ xa hay AI trên đám mây.',
    ),
    text(
      'Automated tests use simulated cameras and software printers; physical camera and printer results are not yet verified.',
      'Test tự động dùng máy ảnh giả lập và máy in phần mềm; kết quả trên máy ảnh và máy in thật chưa được xác minh.',
    ),
  ],
  layouts: photoboothLayouts,
  sources: [
    source(
      'apexvoid-photobooth',
      'docs/ARCHITECTURE.md',
      'docs/CAMERAS.md',
      'docs/PHOTO_ENHANCEMENT.md',
      'docs/PRINTING.md',
      'docs/BOOTH_SECURITY.md',
      'README.md',
    ),
  ],
};
