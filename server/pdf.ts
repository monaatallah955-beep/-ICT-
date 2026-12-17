interface PdfCourseInput {
  slug: string;
  app_name: string;
  title_ar: string;
  summary_ar: string;
  grade_level: string;
  pdf_title_ar: string;
  pdf_sections: Array<{ heading: string; body: string; prompt: string }>;
}

const ASCII_UNIT_SUMMARIES: Record<
  string,
  {
    gradeLabel: string;
    englishTitle: string;
    keyTopics: string[];
    checklist: string[];
  }
> = {
  'prep1-ict-basics': {
    gradeLabel: 'Preparatory Year 1 - Unit 1',
    englishTitle: 'ICT Systems, Networks & Cloud Computing',
    keyTopics: [
      'Smart Digital Systems: CPU, RAM, Storage & Input/Output flow.',
      'Computer Networks: LAN vs WAN, Routers, Switches, and IP addressing.',
      'Cloud Computing: Online storage, real-time collaboration, and backup.'
    ],
    checklist: [
      'Identify hardware roles inside a school or home computer.',
      'Distinguish between wired Ethernet and wireless Wi-Fi signals.',
      'Complete the post-video quiz after each lesson to earn points.'
    ]
  },
  'prep1-digital-tools': {
    gradeLabel: 'Preparatory Year 1 - Unit 2',
    englishTitle: 'Green ICT, Databases & Digital Safety',
    keyTopics: [
      'Green Computing: Energy saving modes and responsible e-waste recycling.',
      'Tables & Databases: Organizing student and library records cleanly.',
      'Digital Safety: Strong passwords, two-factor auth, and safe browsing.'
    ],
    checklist: [
      'Apply power-saving settings on laptops and tablets.',
      'Structure rows and columns without duplicate records.',
      'Score 100% on every post-video interactive quiz.'
    ]
  },
  'prep2-web-ai': {
    gradeLabel: 'Preparatory Year 2 - Unit 1',
    englishTitle: 'Web Design (HTML & CSS) and Intro to AI',
    keyTopics: [
      'HTML5 Structure: Headings, paragraphs, images, links, and semantic tags.',
      'CSS3 Styling: Colors, typography, flexbox spacing, and responsive layout.',
      'Artificial Intelligence Basics: Smart assistants, training data, and ethics.'
    ],
    checklist: [
      'Write a valid HTML page with proper head and body elements.',
      'Style headings and cards using external or internal CSS rules.',
      'Pass every post-video quiz to climb the Prep 2 leaderboard.'
    ]
  },
  'prep2-cyber-data': {
    gradeLabel: 'Preparatory Year 2 - Unit 2',
    englishTitle: 'Cybersecurity, Algorithms & Data Analysis',
    keyTopics: [
      'Cybersecurity: Detecting phishing links, encryption, and malware defense.',
      'Flowcharts & Algorithms: Step-by-step logical problem solving.',
      'Spreadsheets & Data Charts: Sorting, filtering, and visual insights.'
    ],
    checklist: [
      'Verify HTTPS and sender identity before clicking any link.',
      'Draw clear Start -> Process -> Decision -> End flowcharts.',
      'Review key explanations right after submitting each lesson quiz.'
    ]
  }
};

function sanitizePdfAscii(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .trim();
}

export function buildCoursePdfBuffer(course: PdfCourseInput): Buffer {
  const gradeStr = course.grade_level === 'prep2' ? 'Preparatory Year 2' : 'Preparatory Year 1';
  const info = ASCII_UNIT_SUMMARIES[course.slug] || {
    gradeLabel: gradeStr,
    englishTitle: sanitizePdfAscii(course.app_name) || 'ICT Besata Unit',
    keyTopics: course.pdf_sections.map(
      (s, i) => `Section ${i + 1}: ${sanitizePdfAscii(s.heading) || 'Core ICT Topic'}`
    ),
    checklist: [
      'Watch each lesson video attentively from start to finish.',
      'Complete the interactive quiz immediately after every video.',
      'Ask your ICT teacher via the Contact Teacher page if needed.'
    ]
  };

  const lines: Array<{ text: string; size: number; yGap: number }> = [
    { text: 'ICT Besata - Preparatory Stage Learning Platform', size: 18, yGap: 28 },
    { text: `${info.gradeLabel} | ${info.englishTitle}`, size: 13, yGap: 22 },
    { text: `Unit Slug: ${sanitizePdfAscii(course.slug)}`, size: 10, yGap: 22 },
    { text: '------------------------------------------------------------------', size: 10, yGap: 18 },
    { text: 'Core Curriculum Topics & Lesson Highlights:', size: 12, yGap: 20 }
  ];

  info.keyTopics.forEach((topic, idx) => {
    lines.push({ text: `${idx + 1}. ${sanitizePdfAscii(topic)}`, size: 10, yGap: 18 });
  });

  lines.push({ text: ' ', size: 10, yGap: 14 });
  lines.push({ text: 'Student Study Checklist & Quiz Preparation:', size: 12, yGap: 20 });

  info.checklist.forEach((item, idx) => {
    lines.push({ text: `[ ] Step ${idx + 1}: ${sanitizePdfAscii(item)}`, size: 10, yGap: 18 });
  });

  lines.push({ text: ' ', size: 10, yGap: 18 });
  lines.push({
    text: 'Note: Full Arabic lesson summaries and post-video quizzes are inside ICT Besata.',
    size: 9,
    yGap: 16
  });

  const streamOps: string[] = ['BT'];
  let y = 760;
  for (const line of lines) {
    if (y < 60) break;
    streamOps.push(`/F1 ${line.size} Tf`);
    streamOps.push(`1 0 0 1 54 ${y} Tm`);
    streamOps.push(`(${line.text}) Tj`);
    y -= line.yGap;
  }
  streamOps.push('ET');
  const contentStream = streamOps.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}
