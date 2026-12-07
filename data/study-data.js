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
    },
    {
      id: 'sub-skill',
      code: 'SKILL',
      name: 'Khóa học Tự học & Kỹ năng',
      color: '#0891b2',
      icon: '🚀'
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
      id: 'res-ee2039-drive',
      subjectId: 'sub-ee2039',
      title: 'Vi xử lý (VXL) — Thư mục Học liệu Google Drive (HK261)',
      url: 'https://drive.google.com/drive/folders/1KhFYMjTXRmGLzdY31cSl0nLIHCd973Ee',
      type: 'folder',
      tags: ['HK261', 'EE2039', 'VXL', 'Drive'],
      note: 'Thư mục Google Drive tổng hợp slide, giáo trình, tập lệnh và tài liệu thí nghiệm Vi xử lý (EE2040).',
      checklist: [
        { id: 'chk-vxl-1', text: 'Ôn kiến trúc vi điều khiển, bộ nhớ và tập lệnh' },
        { id: 'chk-vxl-2', text: 'Hoàn thành bài thí nghiệm EE2040 (Nhóm L08)' },
        { id: 'chk-vxl-3', text: 'Luyện giải đề thi cuối kỳ Vi xử lý' }
      ],
      createdAt: '2026-11-28T13:20:00.000Z',
      updatedAt: '2026-11-28T13:20:00.000Z'
    },
    {
      id: 'res-ee2019-drive',
      subjectId: 'sub-ee2019',
      title: 'Cơ sở Điều khiển Tự động — Thư mục Học liệu Google Drive (HK261)',
      url: 'https://drive.google.com/drive/folders/1pQ1vP4gEjZarYq1Nw0eUIAqruIPUasNM',
      type: 'folder',
      tags: ['HK261', 'EE2019', 'ĐKTĐ', 'Drive'],
      note: 'Thư mục Google Drive lưu slide bài giảng, bài tập, đề thi và tài liệu thí nghiệm EE2020.',
      checklist: [
        { id: 'chk-dktd-1', text: 'Ôn hàm truyền, tiêu chuẩn Routh-Hurwitz & Quỹ đạo nghiệm số' },
        { id: 'chk-dktd-2', text: 'Thành thạo vẽ giản đồ Bode & thiết kế bộ bù' },
        { id: 'chk-dktd-3', text: 'Hoàn thành thí nghiệm EE2020 (CS1 - B3-207)' }
      ],
      createdAt: '2026-11-28T13:21:00.000Z',
      updatedAt: '2026-11-28T13:21:00.000Z'
    },
    {
      id: 'res-ee2021-drive',
      subjectId: 'sub-ee2021',
      title: 'Cơ sở Điện tử Công suất — Thư mục Học liệu Google Drive (HK261)',
      url: 'https://drive.google.com/drive/folders/1Nm6QAdTAr841ZK9H_rhEy6gh1ZN3ZnK7',
      type: 'folder',
      tags: ['HK261', 'EE2021', 'ĐTCS', 'Drive'],
      note: 'Thư mục Google Drive lưu giáo trình, slide, bài tập và tài liệu thí nghiệm Điện tử Công suất (EE2022).',
      checklist: [
        { id: 'chk-dtcs-1', text: 'Ôn mạch chỉnh lưu không điều khiển & có điều khiển SCR' },
        { id: 'chk-dtcs-2', text: 'Ôn mạch biến đổi DC-DC (Buck, Boost) & Nghịch lưu' },
        { id: 'chk-dtcs-3', text: 'Hoàn thành thí nghiệm EE2022 (Nhóm L02)' }
      ],
      createdAt: '2026-11-28T13:22:00.000Z',
      updatedAt: '2026-11-28T13:22:00.000Z'
    },
    {
      id: 'res-ee3029-drive',
      subjectId: 'sub-ee3029',
      title: 'Thiết bị và Hệ thống Tự động (TBHT) — Thư mục Học liệu Google Drive (HK261)',
      url: 'https://drive.google.com/drive/folders/19wg7SazfyWBjgmbwTnmsbMcAwvMLNHCP',
      type: 'folder',
      tags: ['HK261', 'EE3029', 'TBHT', 'Drive'],
      note: 'Thư mục Google Drive lưu slide bài giảng, tài liệu cảm biến/PLC và thí nghiệm EE3030.',
      checklist: [
        { id: 'chk-tbht-1', text: 'Ôn cảm biến công nghiệp, cơ cấu chấp hành & PLC' },
        { id: 'chk-tbht-2', text: 'Hoàn thành thí nghiệm EE3030 (CS1 - B3-208)' },
        { id: 'chk-tbht-3', text: 'Tổng hợp câu hỏi ôn thi cuối kỳ TBHT' }
      ],
      createdAt: '2026-11-28T13:23:00.000Z',
      updatedAt: '2026-11-28T13:23:00.000Z'
    },
    {
      id: 'res-sp1035-drive',
      subjectId: 'sub-sp1035',
      title: 'Chủ nghĩa Xã hội Khoa học (CNXH) — Thư mục Học liệu Google Drive (HK261)',
      url: 'https://drive.google.com/drive/folders/1xHHfrFjHyJ2gOVoz4RmjFSA3FGQtCiof',
      type: 'folder',
      tags: ['HK261', 'SP1035', 'CNXH', 'Drive'],
      note: 'Thư mục Google Drive lưu giáo trình, slide, đề cương và bộ câu hỏi ôn tập môn CNXHKH.',
      checklist: [
        { id: 'chk-cnxh-1', text: 'Đọc tóm tắt đề cương các chương trọng tâm' },
        { id: 'chk-cnxh-2', text: 'Luyện bộ câu hỏi trắc nghiệm ôn thi cuối kỳ' }
      ],
      createdAt: '2026-11-28T13:24:00.000Z',
      updatedAt: '2026-11-28T13:24:00.000Z'
    },
    {
      id: 'res-ee2025-drive',
      subjectId: 'sub-ee2025',
      title: 'Thực tập Điện 1 — Thư mục Học liệu Google Drive (HK261)',
      url: 'https://drive.google.com/drive/folders/1PFO22WG6DwkULfc1660KjsOPx4BXWZAw',
      type: 'folder',
      tags: ['HK261', 'EE2025', 'thực tập', 'Drive'],
      note: 'Thư mục Google Drive lưu hướng dẫn thực hành, sơ đồ đấu nối và tài liệu báo cáo Thực tập Điện 1 (Nhóm L02).',
      checklist: [
        { id: 'chk-ttd1-1', text: 'Đọc quy định an toàn điện & sơ đồ mạch trước buổi thực tập' },
        { id: 'chk-ttd1-2', text: 'Hoàn thiện báo cáo & tổng kết Thực tập Điện 1' }
      ],
      createdAt: '2026-11-28T13:25:00.000Z',
      updatedAt: '2026-11-28T13:25:00.000Z'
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
    },
    {
      id: 'res-skill-espidf',
      subjectId: 'sub-skill',
      title: 'Khóa học ESP-IDF (ESP32 Firmware & FreeRTOS) — Google Drive',
      url: 'https://drive.google.com/drive/folders/1LFECiald5iAR92G9u83eTxHpwjxwc86I',
      type: 'folder',
      tags: ['ESP32', 'ESP-IDF', 'FreeRTOS', 'Embedded', 'Drive'],
      note: 'Kho video & source code thực hành lập trình nhúng ESP32 bằng ESP-IDF chính hãng.',
      checklist: [
        { id: 'chk-esp-1', text: 'Cài đặt môi trường ESP-IDF & build/flash dự án Blink đầu tiên' },
        { id: 'chk-esp-2', text: 'Thực hành FreeRTOS Task, Queue, GPIO, UART/I2C/SPI' },
        { id: 'chk-esp-3', text: 'Làm dự án Wi-Fi / MQTT kết nối thực tế' }
      ],
      createdAt: '2026-11-28T13:50:00.000Z',
      updatedAt: '2026-11-28T13:50:00.000Z'
    },
    {
      id: 'res-skill-kysudien',
      subjectId: 'sub-skill',
      title: 'Thực chiến Kỹ sư Điện — Google Drive',
      url: 'https://drive.google.com/drive/folders/1WKJ406KwztrtnhA6sQWypUOXaUBhH4Lw',
      type: 'folder',
      tags: ['Kỹ sư Điện', 'thực chiến', 'tủ điện', 'Drive'],
      note: 'Tài liệu & bài giảng thực chiến kỹ năng thiết kế, đọc bản vẽ và triển khai hệ thống điện công nghiệp.',
      checklist: [
        { id: 'chk-ksd-1', text: 'Ôn kỹ năng đọc bản vẽ sơ đồ nguyên lý & tủ điện công nghiệp' },
        { id: 'chk-ksd-2', text: 'Ghi chú tiêu chuẩn chọn khí cụ điện, CB, Contactor & dây dẫn' }
      ],
      createdAt: '2026-11-28T13:51:00.000Z',
      updatedAt: '2026-11-28T13:51:00.000Z'
    },
    {
      id: 'res-skill-c28tech',
      subjectId: 'sub-skill',
      title: 'Lập trình C (28Tech) — Google Drive',
      url: 'https://drive.google.com/drive/folders/1cWgQTmG7Kxm6kxpJPNXslXhUzOLNc1nd',
      type: 'folder',
      tags: ['C', '28Tech', 'lập trình', 'nền tảng', 'Drive'],
      note: 'Khóa học lập trình C bài bản (con trỏ, mảng, struct, bit manipulation) làm nền tảng cho Vi xử lý & ESP-IDF.',
      checklist: [
        { id: 'chk-c28-1', text: 'Nắm chắc Con trỏ (Pointer), Mảng động & Struct' },
        { id: 'chk-c28-2', text: 'Thực hành xử lý Bitwise phục vụ lập trình thanh ghi Vi điều khiển' }
      ],
      createdAt: '2026-11-28T13:52:00.000Z',
      updatedAt: '2026-11-28T13:52:00.000Z'
    },
    {
      id: 'res-skill-plcvideo',
      subjectId: 'sub-skill',
      title: 'Video Khóa học PLC Online (9/2026) — Google Drive',
      url: 'https://drive.google.com/drive/folders/1W6YoyYyV-DA4AvaUEHuqGk1fcu2d6Qne',
      type: 'folder',
      tags: ['PLC', 'video', 'khóa học', 'Drive'],
      note: 'Video bài giảng khóa học PLC online khai giảng tháng 9/2026.',
      checklist: [],
      createdAt: '2026-12-07T03:20:00.000Z',
      updatedAt: '2026-12-07T03:20:00.000Z'
    },
    {
      id: 'res-skill-tudonghoa',
      subjectId: 'sub-skill',
      title: 'Tài liệu điện Tự Động Hóa — Google Drive',
      url: 'https://drive.google.com/drive/folders/1kMNik58QEGpwOiDsRvHz74CjlGnoXHEg',
      type: 'folder',
      tags: ['tự động hóa', 'điện', 'Drive'],
      note: 'Tổng hợp tài liệu ngành điện và tự động hóa.',
      checklist: [],
      createdAt: '2026-11-29T03:55:00.000Z',
      updatedAt: '2026-11-29T03:55:00.000Z'
    },
    {
      id: 'res-skill-cppoop',
      subjectId: 'sub-skill',
      title: 'Hướng đối tượng C++ — Google Drive',
      url: 'https://drive.google.com/drive/folders/12VA9oAtAolPLmlnZpG-gQj1t1U-WPqfh',
      type: 'folder',
      tags: ['C++', 'OOP', 'lập trình', 'Drive'],
      note: 'Tài liệu lập trình hướng đối tượng với C++ (class, kế thừa, đa hình, template).',
      checklist: [],
      createdAt: '2026-11-29T03:56:00.000Z',
      updatedAt: '2026-11-29T03:56:00.000Z'
    },
    {
      id: 'res-misc-tailieu',
      subjectId: 'sub-skill',
      title: 'Tài liệu leak được — Google Drive',
      url: 'https://drive.google.com/drive/folders/1fq1deTlBSMiTvpw2LBTYY1tTSvk45vrx',
      type: 'folder',
      tags: ['tổng hợp', 'Drive'],
      note: 'Thư mục tài liệu tổng hợp chưa phân loại theo môn.',
      checklist: [],
      createdAt: '2026-11-29T03:30:00.000Z',
      updatedAt: '2026-11-29T03:30:00.000Z'
    },
    {
      id: 'res-skill-tiaportal15',
      subjectId: 'sub-skill',
      title: 'THINH — TIA Portal V15 (PLC Siemens) — Google Drive',
      url: 'https://drive.google.com/drive/folders/1Q-S0oE9LhD9cLcKaboJPcngk9BJttbP_',
      type: 'folder',
      tags: ['PLC', 'TIA Portal V15', 'Siemens', 'tự động hóa', 'Drive'],
      note: 'Bộ tài liệu & bài giảng thực hành lập trình PLC Siemens trên TIA Portal V15 (hỗ trợ tốt cho EE3029 TBHT).',
      checklist: [
        { id: 'chk-tia-1', text: 'Làm quen cấu hình phần cứng S7-1200/1500 & lập trình Ladder cơ bản' },
        { id: 'chk-tia-2', text: 'Thực hành Timer, Counter, Analog & mô phỏng PLCSIM / HMI' }
      ],
      createdAt: '2026-11-28T13:53:00.000Z',
      updatedAt: '2026-11-28T13:53:00.000Z'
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

  exams: [
    {
      id: 'exam-hk261-ee3029-ck',
      subjectId: 'sub-ee3029',
      code: 'EE3029',
      name: 'Thiết bị và Hệ thống Tự động',
      type: 'CK',
      date: '2026-12-14',
      startTime: '15:30',
      duration: 90,
      room: 'BK.B6-415',
      campus: 'CS2',
      group: 'L02_B_Thi',
      materialsNote: 'Kiểm tra kỹ quy định mang tài liệu của GV, thẻ sinh viên & máy tính bỏ túi.'
    },
    {
      id: 'exam-hk261-ge1013-ck',
      subjectId: 'sub-ge1013',
      code: 'GE1013',
      name: 'Khoa học Trái đất',
      type: 'CK',
      date: '2026-12-16',
      startTime: '07:00',
      duration: 60,
      room: 'BK.B6-211',
      campus: 'CS2',
      group: 'L03_A_Thi',
      materialsNote: 'Chuẩn bị thẻ sinh viên, bút chì 2B, gôm tẩy & đến phòng thi sớm 15 phút.'
    },
    {
      id: 'exam-hk261-ee2021-ck',
      subjectId: 'sub-ee2021',
      code: 'EE2021',
      name: 'Cơ sở Điện tử Công suất',
      type: 'CK',
      date: '2026-12-22',
      startTime: '09:30',
      duration: 90,
      room: 'BK.B6-206',
      campus: 'CS2',
      group: 'L01_A_Thi',
      materialsNote: 'Chuẩn bị máy tính bỏ túi, thước vẽ dạng sóng & tài liệu được phép theo thông báo lớp.'
    },
    {
      id: 'exam-hk261-ee2019-ck',
      subjectId: 'sub-ee2019',
      code: 'EE2019',
      name: 'Cơ sở Điều khiển Tự động',
      type: 'CK',
      date: '2026-12-23',
      startTime: '07:00',
      duration: 90,
      room: 'BK.B6-210',
      campus: 'CS2',
      group: 'L02_A_Thi',
      materialsNote: 'Chuẩn bị thước thẳng vẽ Bode/Root Locus, máy tính bỏ túi & thẻ sinh viên.'
    },
    {
      id: 'exam-hk261-ee2039-ck',
      subjectId: 'sub-ee2039',
      code: 'EE2039',
      name: 'Vi xử lý',
      type: 'CK',
      date: '2026-12-29',
      startTime: '07:00',
      duration: 90,
      room: 'BK.B6-413',
      campus: 'CS2',
      group: 'L03_A_Thi',
      materialsNote: 'Kiểm tra bảng tập lệnh / tài liệu được phép mang theo thông báo của bộ môn.'
    },
    {
      id: 'exam-hk261-sp1035-ck',
      subjectId: 'sub-sp1035',
      code: 'SP1035',
      name: 'Chủ nghĩa Xã hội Khoa học',
      type: 'CK',
      date: '2026-12-30',
      startTime: '15:30',
      duration: 50,
      room: 'BK.B6-214',
      campus: 'CS2',
      group: 'L01_E_Thi',
      materialsNote: 'Chuẩn bị thẻ sinh viên, bút chì 2B và tẩy.'
    },
    {
      id: 'exam-hk261-ee2019-gk',
      subjectId: 'sub-ee2019',
      code: 'EE2019',
      name: 'Cơ sở Điều khiển Tự động',
      type: 'GK',
      date: '2026-10-12',
      startTime: '09:00',
      duration: 60,
      room: 'BK.B6-210',
      campus: 'CS2',
      group: 'L02_A_Ktr',
      materialsNote: 'Kiểm tra giữa kỳ HK261.'
    },
    {
      id: 'exam-hk261-ee2039-gk',
      subjectId: 'sub-ee2039',
      code: 'EE2039',
      name: 'Vi xử lý',
      type: 'GK',
      date: '2026-10-13',
      startTime: '09:00',
      duration: 60,
      room: 'BK.B2-207',
      campus: 'CS2',
      group: 'L03_A_Ktr',
      materialsNote: 'Kiểm tra giữa kỳ HK261.'
    },
    {
      id: 'exam-hk261-ee2021-gk',
      subjectId: 'sub-ee2021',
      code: 'EE2021',
      name: 'Cơ sở Điện tử Công suất',
      type: 'GK',
      date: '2026-10-17',
      startTime: '07:00',
      duration: 50,
      room: 'BK.B6-210',
      campus: 'CS2',
      group: 'L01_A_Ktr',
      materialsNote: 'Kiểm tra giữa kỳ HK261.'
    }
  ],

  userProgress: {
    resourceStatus: {
      'res-ge1013-drive': 'studying',
      'res-ee2039-drive': 'studying',
      'res-ee2019-drive': 'studying',
      'res-ee2021-drive': 'studying',
      'res-ee3029-drive': 'studying',
      'res-sp1035-drive': 'studying',
      'res-ee2025-drive': 'studying',
      'res-ee2019-pid-yt': 'todo',
      'res-skill-espidf': 'todo',
      'res-skill-kysudien': 'todo',
      'res-skill-c28tech': 'todo',
      'res-skill-tiaportal15': 'todo',
      'res-misc-tailieu': 'todo',
      'res-skill-tudonghoa': 'todo',
      'res-skill-plcvideo': 'todo',
      'res-skill-cppoop': 'todo'
    },
    pinnedIds: [
      'res-ge1013-drive',
      'res-ee2039-drive',
      'res-ee2019-drive',
      'res-ee2021-drive',
      'res-ee3029-drive',
      'res-sp1035-drive',
      'res-ee2025-drive'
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
