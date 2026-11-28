/**
 * Study Hub — Dữ liệu Học tập Cá nhân HK261 (Nguyễn Hồ Bảo Phúc - 2412731 - Khoa Điện - Điện tử)
 * Tương thích 100% file:// và GitHub Pages (không dùng ES Modules / fetch).
 * Khi cập nhật dữ liệu lên GitHub Pages, xuất file study-data.js từ ứng dụng và chép đè vào đây.
 */
if (typeof window === 'undefined') { globalThis.window = globalThis; }

window.DEFAULT_STUDY_DATA = {
  subjects: [
    {
      id: 'sub-ge1013',
      code: 'GE1013',
      name: 'Khoa học Trái đất',
      color: '#16a34a',
      icon: '🌍'
    },
    {
      id: 'sub-ee2039',
      code: 'EE2039',
      name: 'Vi xử lý',
      color: '#2563eb',
      icon: '💻'
    },
    {
      id: 'sub-ee2019',
      code: 'EE2019',
      name: 'Cơ sở Điều khiển Tự động',
      color: '#4f46e5',
      icon: '🎛️'
    },
    {
      id: 'sub-ee2021',
      code: 'EE2021',
      name: 'Cơ sở Điện tử Công suất',
      color: '#ea580c',
      icon: '⚡'
    },
    {
      id: 'sub-ee3029',
      code: 'EE3029',
      name: 'Thiết bị và Hệ thống Tự động',
      color: '#0d9488',
      icon: '🤖'
    },
    {
      id: 'sub-sp1035',
      code: 'SP1035',
      name: 'Chủ nghĩa Xã hội Khoa học',
      color: '#dc2626',
      icon: '📕'
    },
    {
      id: 'sub-ee2025',
      code: 'EE2025',
      name: 'Thực tập Điện 1',
      color: '#9333ea',
      icon: '🔌'
    }
  ],

  resources: [
    {
      id: 'res-ge1013-drive',
      subjectId: 'sub-ge1013',
      title: 'Khoa học Trái đất — Thư mục Học liệu Google Drive (HK261)',
      url: 'https://drive.google.com/drive/folders/1Q-rPikY2Y7ITsGdGlQ3GMewG8faPXj8X',
      type: 'folder',
      tags: ['HK261', 'GE1013', 'Drive', 'giáo trình'],
      note: 'Thư mục Google Drive chính thức lưu toàn bộ slide, tài liệu và bài tập môn Khoa học Trái đất.',
      checklist: [
        { id: 'chk-ge-1', text: 'Tổng hợp slide bài giảng các chương trọng tâm' },
        { id: 'chk-ge-2', text: 'Hoàn thành báo cáo thí nghiệm GE1014 (Nhóm L07)' },
        { id: 'chk-ge-3', text: 'Ôn tập câu hỏi trắc nghiệm cuối kỳ' }
      ],
      createdAt: '2026-11-28T12:00:00.000Z',
      updatedAt: '2026-11-28T12:00:00.000Z'
    },
    {
      id: 'res-ee2019-pid-yt',
      subjectId: 'sub-ee2019',
      title: 'Video Trực quan Bộ điều khiển PID & Ổn định Hệ thống (Brian Douglas)',
      url: 'https://www.youtube.com/watch?v=wkfEZmsQqiA',
      type: 'youtube',
      tags: ['EE2019', 'PID', 'video', 'ôn tập'],
      note: 'Tài liệu tham khảo trực quan giải thích 3 khâu P - I - D cho môn Cơ sở Điều khiển Tự động.',
      checklist: [
        { id: 'chk-ee2019-1', text: 'Xem phân tích vai trò khâu tỉ lệ (P), tích phân (I), vi phân (D)' },
        { id: 'chk-ee2019-2', text: 'Ôn quy tắc vẽ Quỹ đạo nghiệm số và Giản đồ Bode' }
      ],
      createdAt: '2026-11-28T12:05:00.000Z',
      updatedAt: '2026-11-28T12:05:00.000Z'
    }
  ],

  timetable: [
    {
      id: 'tt-hk261-sa0002',
      subjectId: '',
      code: 'SA0002',
      name: 'Sinh hoạt Sinh viên',
      group: 'L036',
      day: null,
      periods: '',
      time: '',
      room: 'CS2',
      campus: 'CS2',
      weeks: [35, 36, 37, 38, 39, 43, 44, 45, 46, 47, 48, 49, 50],
      note: 'Môn chưa phân Thứ/Tiết cố định — theo dõi thông báo từ Khoa/Trường.'
    },
    {
      id: 'tt-hk261-ge1014',
      subjectId: 'sub-ge1013',
      code: 'GE1014',
      name: 'Khoa học Trái đất (Thí nghiệm)',
      group: 'L07',
      day: null,
      periods: '',
      time: '',
      room: 'CS2',
      campus: 'CS2',
      weeks: [35, 36, 37, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50],
      note: 'Thí nghiệm chưa phân Thứ/Tiết cố định — liên hệ Bộ môn/GV hướng dẫn.'
    },
    {
      id: 'tt-hk261-mon-sp1035',
      subjectId: 'sub-sp1035',
      code: 'SP1035',
      name: 'Chủ nghĩa Xã hội Khoa học',
      group: 'L01',
      day: 2,
      periods: '2 - 3',
      time: '07:00 - 08:50',
      room: 'BK.B6-GDBK.B6',
      campus: 'CS2',
      weeks: [35, 37, 38, 39, 40, 41, 43, 44, 45, 46, 47],
      note: '2 tín chỉ • Giảng đường B6.'
    },
    {
      id: 'tt-hk261-mon-ee2039',
      subjectId: 'sub-ee2039',
      code: 'EE2039',
      name: 'Vi xử lý',
      group: 'L03',
      day: 2,
      periods: '4 - 5',
      time: '09:00 - 10:50',
      room: 'BK.B6-205',
      campus: 'CS2',
      weeks: [35, 37, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50],
      note: '3 tín chỉ • Lý thuyết Vi xử lý.'
    },
    {
      id: 'tt-hk261-mon-ee2022',
      subjectId: 'sub-ee2021',
      code: 'EE2022',
      name: 'Cơ sở Điện tử Công suất (Thí nghiệm)',
      group: 'L02',
      day: 2,
      periods: '8 - 12',
      time: '13:00 - 17:50',
      room: 'BK.B6-002',
      campus: 'CS2',
      weeks: [38, 46, 50],
      note: 'Thí nghiệm chiều Thứ Hai các tuần 38, 46, 50.'
    },
    {
      id: 'tt-hk261-tue-ee2025',
      subjectId: 'sub-ee2025',
      code: 'EE2025',
      name: 'Thực tập Điện 1',
      group: 'L02',
      day: 3,
      periods: '8 - 11',
      time: '13:00 - 16:50',
      room: 'BK.B6-012',
      campus: 'CS2',
      weeks: [37, 38, 39, 40, 41, 43],
      note: '1 tín chỉ • Thực tập xưởng điện.'
    },
    {
      id: 'tt-hk261-tue-ee2020',
      subjectId: 'sub-ee2019',
      code: 'EE2020',
      name: 'Cơ sở Điều khiển Tự động (Thí nghiệm)',
      group: 'L04',
      day: 3,
      periods: '8 - 12',
      time: '13:00 - 17:50',
      room: 'B3-207',
      campus: 'CS1',
      weeks: [44, 46, 50],
      note: 'Thí nghiệm tại Cơ sở 1 (Lý Thường Kiệt) các tuần 44, 46, 50.'
    },
    {
      id: 'tt-hk261-wed-ee2019',
      subjectId: 'sub-ee2019',
      code: 'EE2019',
      name: 'Cơ sở Điều khiển Tự động',
      group: 'L02',
      day: 4,
      periods: '2 - 3',
      time: '07:00 - 08:50',
      room: 'BK.B1-106',
      campus: 'CS2',
      weeks: [35, 37, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50],
      note: '3 tín chỉ • Lý thuyết Điều khiển Tự động.'
    },
    {
      id: 'tt-hk261-wed-ee2021',
      subjectId: 'sub-ee2021',
      code: 'EE2021',
      name: 'Cơ sở Điện tử Công suất',
      group: 'L01',
      day: 4,
      periods: '4 - 5',
      time: '09:00 - 10:50',
      room: 'BK.B6-414',
      campus: 'CS2',
      weeks: [35, 37, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50],
      note: '3 tín chỉ • Lý thuyết Điện tử Công suất.'
    },
    {
      id: 'tt-hk261-thu-ee3029',
      subjectId: 'sub-ee3029',
      code: 'EE3029',
      name: 'Thiết bị và Hệ thống Tự động',
      group: 'L02',
      day: 5,
      periods: '2 - 3',
      time: '07:00 - 08:50',
      room: 'BK.B3-505',
      campus: 'CS2',
      weeks: [35, 36, 37, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50],
      note: '3 tín chỉ • Lý thuyết Thiết bị & Hệ thống Tự động.'
    },
    {
      id: 'tt-hk261-thu-ge1013',
      subjectId: 'sub-ge1013',
      code: 'GE1013',
      name: 'Khoa học Trái đất',
      group: 'L03',
      day: 5,
      periods: '8 - 9',
      time: '13:00 - 14:50',
      room: 'BK.B6-201',
      campus: 'CS2',
      weeks: [35, 36, 37, 38, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 50],
      note: '4 tín chỉ • Lý thuyết Khoa học Trái đất.'
    },
    {
      id: 'tt-hk261-fri-ee2040',
      subjectId: 'sub-ee2039',
      code: 'EE2040',
      name: 'Vi xử lý (Thí nghiệm)',
      group: 'L08',
      day: 6,
      periods: '2 - 6',
      time: '07:00 - 11:50',
      room: 'BK.B6-303.2',
      campus: 'CS2',
      weeks: [39, 41, 43, 45, 47, 49],
      note: 'Thí nghiệm sáng Thứ Sáu các tuần lẻ 39, 41, 43, 45, 47, 49.'
    },
    {
      id: 'tt-hk261-fri-ee3030',
      subjectId: 'sub-ee3029',
      code: 'EE3030',
      name: 'Thiết bị và Hệ thống Tự động (Thí nghiệm)',
      group: 'L04',
      day: 6,
      periods: '8 - 12',
      time: '13:00 - 17:50',
      room: 'B3-208',
      campus: 'CS1',
      weeks: [45, 46, 47, 48],
      note: 'Thí nghiệm tại Cơ sở 1 (Lý Thường Kiệt) các tuần 45-48.'
    },
    {
      id: 'tt-hk261-sat-ee2039-bu',
      subjectId: 'sub-ee2039',
      code: 'EE2039',
      name: 'Vi xử lý',
      group: 'L03',
      day: 7,
      periods: '4 - 5',
      time: '09:00 - 10:50',
      room: 'BK.B6-205',
      campus: 'CS2',
      weeks: [37],
      note: 'Buổi học bù tuần 37.'
    },
    {
      id: 'tt-hk261-sun-sp1035-bu',
      subjectId: 'sub-sp1035',
      code: 'SP1035',
      name: 'Chủ nghĩa Xã hội Khoa học',
      group: 'L01',
      day: 8,
      periods: '2 - 3',
      time: '07:00 - 08:50',
      room: 'BK.B6-GDBK.B6',
      campus: 'CS2',
      weeks: [37],
      note: 'Buổi học bù tuần 37.'
    }
  ],

  exams: [],

  userProgress: {
    resourceStatus: {
      'res-ge1013-drive': 'studying',
      'res-ee2019-pid-yt': 'todo'
    },
    pinnedIds: [
      'res-ge1013-drive'
    ],
    lastOpenedMap: {},
    checklistDone: {},
    preferences: {
      theme: 'light',
      sidebarCollapsed: false,
      docsViewMode: 'grid',
      focusDurations: {
        focus: 25,
        short: 5,
        long: 15
      },
      soundMode: 'off',
      volume: 0.5
    },
    pomodoroStats: {}
  }
};
