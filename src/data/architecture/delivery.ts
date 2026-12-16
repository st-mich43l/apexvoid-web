import { source } from './sources';
import { deliveryLayouts } from './layouts/delivery';
import { text, type Connection, type Diagram } from './types';

const step = (
  id: string,
  from: string,
  to: string,
  number: number,
  en: string,
  vi: string,
  type: Connection['type'] = 'deployment',
): Connection => ({ id, from, to, type, label: text(en, vi), step: number });

const next = (id: string, from: string, to: string): Connection => ({
  id,
  from,
  to,
  type: 'deployment',
  label: text('then', 'rồi'),
});

export const delivery: Diagram = {
  id: 'delivery',
  number: '03',
  title: text('Delivery pipeline', 'Quy trình phát hành'),
  description: text(
    'How this website reaches production, and how the other release paths differ. The full chain of checks below is the website’s own.',
    'Website này lên production ra sao, và các đường phát hành khác khác ở đâu. Chuỗi kiểm tra đầy đủ bên dưới là của riêng website.',
  ),
  principle: text(
    'A successful build is not a successful release until production verification passes.',
    'Build thành công chưa phải là phát hành thành công cho tới khi kiểm tra trên production đạt.',
  ),
  nodes: [
    {
      id: 'pr',
      type: 'client',
      name: text('Pull request', 'Pull request'),
      tech: 'GitHub',
      lines: [text('Branch, review', 'Nhánh, xem xét')],
      responsibility: text(
        'Every change arrives on a branch and is merged through a pull request.',
        'Mọi thay đổi đi trên một nhánh và được gộp qua pull request.',
      ),
    },
    {
      id: 'checks',
      type: 'service',
      name: text('Validation', 'Kiểm định'),
      tech: 'GitHub Actions',
      lines: [
        text('Tests, types, budgets', 'Test, kiểu, ngân sách'),
        text('Browser, container', 'Trình duyệt, container'),
      ],
      responsibility: text(
        'Lints, type-checks, tests, builds, runs browser and screenshot suites and checks the container. It runs again on the merged commit.',
        'Lint, kiểm kiểu, test, build, chạy bộ test trình duyệt và ảnh chụp, kiểm container. Chạy lại trên commit đã gộp.',
      ),
    },
    {
      id: 'environment',
      type: 'infrastructure',
      name: text('Production gate', 'Cổng production'),
      tech: 'environment',
      lines: [
        text('Record the release', 'Ghi lại bản phát hành'),
        text('being replaced', 'sắp được thay'),
      ],
      responsibility: text(
        'Runs in the GitHub production environment after the merge and records the running release as the rollback reference.',
        'Chạy trong môi trường production của GitHub sau khi gộp và ghi bản đang chạy làm mốc quay lui.',
      ),
    },
    {
      id: 'build',
      type: 'service',
      name: text('Build and scan', 'Build và quét'),
      tech: 'action-library',
      lines: [
        text('Docker image', 'Image Docker'),
        text('Vulnerability scan', 'Quét lỗ hổng'),
      ],
      responsibility: text(
        'A shared, pinned workflow builds the image and scans it before publishing.',
        'Workflow dùng chung, ghim phiên bản, build image và quét trước khi đẩy lên.',
      ),
    },
    {
      id: 'registry',
      type: 'database',
      name: text('Registry', 'Kho image'),
      tech: 'Docker Hub',
      lines: [text('Immutable digest', 'Digest bất biến')],
      responsibility: text(
        'Stores the image; the release refers to it by digest.',
        'Lưu image; bản phát hành tham chiếu bằng digest.',
      ),
    },
    {
      id: 'deploy',
      type: 'service',
      name: text('Deploy', 'Triển khai'),
      tech: 'ansible-library',
      lines: [text('By image digest', 'Theo digest của image')],
      responsibility: text(
        'A pinned playbook renders the compose file with that digest and starts it on the host.',
        'Playbook ghim phiên bản dựng tệp compose với đúng digest đó và khởi chạy trên máy chủ.',
      ),
    },
    {
      id: 'verify',
      type: 'service',
      name: text('Verify', 'Xác minh'),
      tech: 'production',
      lines: [
        text('Version and commit', 'Phiên bản và commit'),
        text('Running image digest', 'Digest đang chạy'),
      ],
      responsibility: text(
        'Requires the public site to report this version and commit, and the host to run this digest.',
        'Yêu cầu trang công khai báo đúng phiên bản, commit và máy chủ chạy đúng digest này.',
      ),
    },
    {
      id: 'health',
      type: 'service',
      name: text('Ecosystem check', 'Kiểm hệ sinh thái'),
      tech: 'GitHub Actions',
      lines: [text('No new failures', 'Không phát sinh lỗi mới')],
      responsibility: text(
        'Compares the other products’ health with the snapshot taken before the release.',
        'So tình trạng các sản phẩm khác với bản chụp trước khi phát hành.',
      ),
    },
    {
      id: 'shared',
      type: 'service',
      name: text('Shared workflow', 'Workflow dùng chung'),
      tech: 'action-library',
      lines: [text('Build, push, deploy', 'Build, đẩy, triển khai')],
      responsibility: text(
        'The other web products and the Trading Bot call the same build and deploy workflow, each with its own checks.',
        'Các sản phẩm web khác và Trading Bot gọi chung workflow build và triển khai, mỗi bên có bộ kiểm tra riêng.',
      ),
    },
    {
      id: 'sharedhost',
      type: 'infrastructure',
      name: text('Product containers', 'Container sản phẩm'),
      tech: 'Ansible',
      lines: [text('Deployed by commit tag', 'Triển khai theo tag commit')],
      responsibility: text(
        'Receives those images. Digest pinning and the website’s post-release checks are not assumed here.',
        'Nhận các image đó. Ở đây không mặc định có ghim digest hay bước kiểm sau phát hành của website.',
      ),
    },
    {
      id: 'winbuild',
      type: 'service',
      product: 'photobooth',
      name: text('Windows build', 'Build Windows'),
      tech: 'GitHub Actions',
      lines: [text('Build and self-test', 'Build và tự kiểm')],
      responsibility: text(
        'Builds and validates the Windows executable. It is never built into, or run by, a web container.',
        'Build và kiểm định tệp chạy Windows. Tệp này không bao giờ được build vào hay chạy trong container web.',
      ),
    },
    {
      id: 'wingates',
      type: 'service',
      product: 'photobooth',
      name: text('Release gates', 'Điều kiện phát hành'),
      tech: 'Photobooth',
      lines: [text('Notes, licences, version', 'Ghi chú, giấy phép, bản')],
      responsibility: text(
        'Publishes only from the main branch, with approved release notes, licence gates and a newer version.',
        'Chỉ phát hành từ nhánh chính, khi ghi chú và giấy phép đã duyệt và phiên bản mới hơn.',
      ),
    },
    {
      id: 'winstore',
      type: 'database',
      product: 'photobooth',
      name: text('Download storage', 'Kho tải về'),
      tech: 'Ansible publish',
      lines: [text('SHA-256 verified', 'Đối chiếu SHA-256')],
      responsibility: text(
        'Holds published versions; the file is downloaded again from the public address and checked.',
        'Lưu các phiên bản đã phát hành; tệp được tải lại từ địa chỉ công khai để đối chiếu.',
      ),
    },
    {
      id: 'sitebuild',
      type: 'service',
      name: text('Static build', 'Build tĩnh'),
      tech: 'mich43l.pro',
      lines: [text('Checked in CI', 'Kiểm trong CI')],
      responsibility: text(
        'The portfolio is validated in CI and built as static files.',
        'Portfolio được kiểm trong CI và build thành tệp tĩnh.',
      ),
    },
    {
      id: 'sitehost',
      type: 'infrastructure',
      name: text('AWS hosting', 'Lưu trữ AWS'),
      tech: 'S3 · CloudFront',
      lines: [text('Published manually', 'Đăng thủ công')],
      responsibility: text(
        'The maintainer uploads the build and refreshes the content network. This is not the container pipeline.',
        'Người duy trì tải bản build lên và làm mới CDN. Đây không phải quy trình container.',
      ),
    },
  ],
  connections: [
    step('validate', 'pr', 'checks', 1, 'pull request', 'pull request'),
    step('merge', 'checks', 'environment', 2, 'merge', 'gộp'),
    step('start', 'environment', 'build', 3, 'start build', 'bắt đầu build'),
    step('publish', 'build', 'registry', 4, 'publish', 'đẩy lên'),
    step('digest', 'registry', 'deploy', 5, 'digest', 'digest'),
    step('rollout', 'deploy', 'verify', 6, 'rollout', 'khởi chạy'),
    step(
      'observe',
      'verify',
      'health',
      7,
      'then compare',
      'rồi so sánh',
      'feedback',
    ),
    next('shared-deploy', 'shared', 'sharedhost'),
    next('gate', 'winbuild', 'wingates'),
    next('store', 'wingates', 'winstore'),
    next('upload', 'sitebuild', 'sitehost'),
  ],
  boundaries: [
    {
      id: 'others',
      kind: 'deployment',
      label: text('Other web products', 'Sản phẩm web khác'),
      nodes: ['shared', 'sharedhost'],
    },
    {
      id: 'windows',
      kind: 'deployment',
      label: text('Photobooth for Windows', 'Photobooth cho Windows'),
      nodes: ['winbuild', 'wingates', 'winstore'],
    },
    {
      id: 'founder',
      kind: 'deployment',
      label: text('Founder portfolio', 'Portfolio người sáng lập'),
      nodes: ['sitebuild', 'sitehost'],
    },
  ],
  steps: [
    text(
      'A pull request is validated by GitHub Actions.',
      'Pull request được GitHub Actions kiểm định.',
    ),
    text(
      'Merging to the main branch is the release decision; the checks run again.',
      'Gộp vào nhánh chính là quyết định phát hành; các kiểm tra chạy lại.',
    ),
    text(
      'The production environment records the release being replaced.',
      'Môi trường production ghi lại bản đang được thay.',
    ),
    text(
      'The image is built, scanned and published to the registry.',
      'Image được build, quét và đẩy lên kho.',
    ),
    text(
      'Ansible deploys that exact image by its digest.',
      'Ansible triển khai đúng image đó theo digest.',
    ),
    text(
      'The live site and the running container must both match the release.',
      'Trang đang chạy và container đều phải khớp bản phát hành.',
    ),
    text(
      'The other products are checked for new failures.',
      'Các sản phẩm khác được kiểm xem có lỗi mới không.',
    ),
  ],
  rules: [
    text(
      'Rolling back means redeploying the recorded previous image digest.',
      'Quay lui nghĩa là triển khai lại digest của image trước đó đã ghi.',
    ),
  ],
  layouts: deliveryLayouts,
  sources: [
    source(
      'apexvoid-web',
      '.github/workflows/ci.yml',
      '.github/workflows/release.yml',
      'deploy/verify-running.yml',
    ),
    source('action-library', '.github/workflows/build-push-deploy.yml'),
    source('ansible-library', 'playbooks/deploy.yml', 'roles/deploy_image/'),
    source(
      'apexvoid-photobooth',
      'docs/RELEASING.md',
      '.github/workflows/ci.yml',
    ),
    source('portfolio', '.github/workflows/ci.yml', 'infra/README.md'),
  ],
};
