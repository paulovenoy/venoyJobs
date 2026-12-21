// Motor de extração de texto (Prints/Imagens via OCR, PDF, DOCX, TXT, JSON)
// e organização inteligente em estrutura de currículo PT-BR

export async function extractTextFromFile(file, onProgress = () => {}) {
  const name = (file.name || '').toLowerCase();
  const type = (file.type || '').toLowerCase();

  if (name.endsWith('.json') || type === 'application/json') {
    onProgress(50, 'Lendo backup JSON...');
    const text = await file.text();
    onProgress(100, 'JSON carregado!');
    return { kind: 'json', text };
  }

  if (name.endsWith('.txt') || name.endsWith('.md') || type.startsWith('text/')) {
    onProgress(60, 'Lendo arquivo de texto...');
    const text = await file.text();
    onProgress(100, 'Texto extraído!');
    return { kind: 'text', text };
  }

  if (name.endsWith('.pdf') || type === 'application/pdf') {
    onProgress(15, 'Abrindo PDF...');
    const pdfjsLib = window.pdfjsLib;
    if (!pdfjsLib) {
      throw new Error('Biblioteca PDF.js ainda está carregando. Tente novamente em 2 segundos.');
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      onProgress(Math.round((i / pdf.numPages) * 90), `Lendo página ${i} de ${pdf.numPages} do PDF...`);
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const lines = groupPdfItemsIntoLines(content.items);
      fullText += lines.join('\n') + '\n\n';
    }
    onProgress(100, 'PDF extraído com sucesso!');
    return { kind: 'text', text: fullText.trim() };
  }

  if (name.endsWith('.docx') || type.includes('wordprocessingml')) {
    onProgress(30, 'Lendo documento Word (.docx)...');
    const mammoth = window.mammoth;
    if (!mammoth) {
      throw new Error('Biblioteca Mammoth ainda está carregando.');
    }
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    onProgress(100, 'DOCX extraído com sucesso!');
    return { kind: 'text', text: (result.value || '').trim() };
  }

  if (type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(name)) {
    onProgress(10, 'Iniciando OCR no print/imagem (Português)...');
    const Tesseract = window.Tesseract;
    if (!Tesseract) {
      throw new Error('Motor de OCR ainda está carregando. Aguarde um instante.');
    }
    const result = await Tesseract.recognize(file, 'por+eng', {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          const pct = Math.max(15, Math.min(98, Math.round((m.progress || 0) * 100)));
          onProgress(pct, `Lendo texto do print (OCR): ${pct}%`);
        } else if (m.status) {
          onProgress(12, `Preparando OCR (${m.status})...`);
        }
      }
    });
    onProgress(100, 'Print lido com sucesso!');
    return { kind: 'text', text: (result.data?.text || '').trim() };
  }

  throw new Error(`Formato não suportado: ${file.name}`);
}

function groupPdfItemsIntoLines(items) {
  const rows = [];
  for (const item of items) {
    const str = (item.str || '').trim();
    if (!str) continue;
    const y = Math.round(item.transform[5] / 4) * 4;
    let row = rows.find((r) => Math.abs(r.y - y) <= 4);
    if (!row) {
      row = { y, parts: [] };
      rows.push(row);
    }
    row.parts.push({ x: item.transform[4], str });
  }
  rows.sort((a, b) => b.y - a.y);
  return rows.map((r) =>
    r.parts
      .sort((a, b) => a.x - b.x)
      .map((p) => p.str)
      .join(' ')
  );
}

// Parser inteligente de texto livre (vindo de OCR, PDF, DOCX ou colagem) -> Estrutura vJobs
export function parseResumeText(rawText) {
  const cleanLines = rawText
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const parsed = {
    personal: {
      firstName: '',
      lastName: '',
      headline: '',
      phone: '',
      email: '',
      location: '',
      birthDate: '',
      summary: ''
    },
    experiences: [],
    education: [],
    objectives: [],
    skills: [],
    languages: [],
    certifications: [],
    interests: []
  };

  const fullText = cleanLines.join('\n');

  // E-mail
  const emailMatch = fullText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) parsed.personal.email = emailMatch[0];

  // Telefone BR
  const phoneMatch = fullText.match(/(?:\+?55\s?)?(?:\(?\d{2}\)?[\s.-]?)?\d{4,5}[-\s.]?\d{4}/);
  if (phoneMatch) parsed.personal.phone = phoneMatch[0].trim();

  // Data de nascimento (dd/mm/aaaa)
  const birthMatch = fullText.match(/\b\d{2}\/\d{2}\/(?:19|20)\d{2}\b/);
  if (birthMatch) parsed.personal.birthDate = birthMatch[0];

  // Localização (Cidade - UF ou CEP + Cidade)
  const locMatch = fullText.match(/(?:\d{5}-?\d{3}\s+)?[A-ZÀ-Ú][a-zà-ú]+(?:\s+[A-ZÀ-Úa-zà-ú]+){0,3}\s*-\s*[A-Z]{2}\b/);
  if (locMatch) parsed.personal.location = locMatch[0].trim();

  // Mapeamento de seções conhecidas
  const sectionMatchers = [
    { key: 'experience', re: /^(?:experi[eê]ncia(?:\s+profissional)?|hist[oó]rico\s+profissional|atua[cç][aã]o)$/i },
    { key: 'education', re: /^(?:educa[cç][aã]o|forma[cç][aã]o(?:\s+acad[eê]mica)?|escolaridade)$/i },
    { key: 'objectives', re: /^(?:objetivo(?:\s+profissional)?|objetivos)$/i },
    { key: 'skills', re: /^(?:habilidades|compet[eê]ncias|conhecimentos|skills)$/i },
    { key: 'languages', re: /^(?:idiomas|l[ií]nguas)$/i },
    { key: 'certifications', re: /^(?:certifica[cç][oõ]es|cursos(?:\s+complementares)?|certificados)$/i },
    { key: 'interests', re: /^(?:interesses|hobbies)$/i },
    { key: 'summary', re: /^(?:resumo(?:\s+profissional)?|sobre(?:\s+mim)?|perfil)$/i }
  ];

  const buckets = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    objectives: [],
    skills: [],
    languages: [],
    certifications: [],
    interests: []
  };

  let currentSection = 'header';

  for (const line of cleanLines) {
    const normalized = line.replace(/[:\-–—]+$/, '').trim();
    const matched = sectionMatchers.find((m) => m.re.test(normalized));
    if (matched) {
      currentSection = matched.key;
      continue;
    }
    buckets[currentSection].push(line);
  }

  // Nome e Resumo do cabeçalho
  if (buckets.header.length > 0) {
    const nameCandidate = buckets.header.find(
      (l) => !l.includes('@') && !/\d{4,}/.test(l) && l.length <= 45
    );
    if (nameCandidate) {
      const parts = nameCandidate.split(/\s+/);
      parsed.personal.firstName = (parts[0] || '').toUpperCase();
      parsed.personal.lastName = parts.slice(1).join(' ').toUpperCase();
    }

    const headlineCandidate = buckets.header.find(
      (l) =>
        l !== nameCandidate &&
        !l.includes('@') &&
        !l.includes(parsed.personal.phone || '___') &&
        (l.includes('|') || l === l.toUpperCase() || l.length < 70)
    );
    if (headlineCandidate) {
      parsed.personal.headline = headlineCandidate.toUpperCase();
    }

    const summaryLines = buckets.header.filter(
      (l) =>
        l !== nameCandidate &&
        l !== headlineCandidate &&
        !l.includes('@') &&
        l.length > 45
    );
    if (summaryLines.length > 0) {
      parsed.personal.summary = summaryLines.join(' ');
    }
  }

  if (buckets.summary.length > 0) {
    parsed.personal.summary = buckets.summary.join(' ');
  }

  // Experiências
  parsed.experiences = parseExperienceLines(buckets.experience);

  // Educação
  parsed.education = parseEducationLines(buckets.education);

  // Objetivos
  if (buckets.objectives.length > 0) {
    let currentObj = null;
    for (const line of buckets.objectives) {
      if (line.length < 48 && !line.endsWith('.')) {
        if (currentObj) parsed.objectives.push(currentObj);
        currentObj = { id: `obj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: line, description: '' };
      } else {
        if (!currentObj) {
          currentObj = { id: `obj-${Date.now()}`, title: 'Objetivo Principal', description: '' };
        }
        currentObj.description = (currentObj.description + ' ' + line).trim();
      }
    }
    if (currentObj) parsed.objectives.push(currentObj);
  }

  // Listas simples (Habilidades, Idiomas, Certificações, Interesses)
  const cleanBullet = (s) => s.replace(/^[•\-–—*●▪]\s*/, '').trim();
  const splitTags = (arr) =>
    arr
      .flatMap((l) => cleanBullet(l).split(/[,;|•]/))
      .map((s) => s.trim())
      .filter(Boolean);

  parsed.skills = splitTags(buckets.skills);
  parsed.languages = buckets.languages.map(cleanBullet).filter(Boolean);
  parsed.certifications = buckets.certifications.map(cleanBullet).filter(Boolean);
  parsed.interests = splitTags(buckets.interests);

  return parsed;
}

function parseExperienceLines(lines) {
  if (!lines.length) return [];
  const entries = [];
  let current = null;
  const dateRe = /(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez|\d{4}|atual)/i;

  for (const line of lines) {
    const isBullet = /^[•\-–—*●▪]/.test(line);
    if (isBullet) {
      if (!current) {
        current = {
          id: `exp-${Date.now()}-${entries.length}`,
          role: 'Experiência Profissional',
          company: '',
          startDate: '',
          endDate: '',
          bullets: []
        };
      }
      current.bullets.push(line.replace(/^[•\-–—*●▪]\s*/, '').trim());
    } else if (!current || (current.bullets.length > 0 && line.length < 80)) {
      if (current) entries.push(current);
      current = {
        id: `exp-${Date.now()}-${entries.length}`,
        role: line,
        company: '',
        startDate: '',
        endDate: '',
        bullets: []
      };
    } else if (!current.company && line.length < 65 && !dateRe.test(line)) {
      current.company = line;
    } else if (dateRe.test(line) && line.length < 40 && !current.startDate) {
      const parts = line.split(/[-–—]|até/i).map((s) => s.trim());
      current.startDate = parts[0] || line;
      current.endDate = parts[1] || '';
    } else {
      current.bullets.push(line);
    }
  }
  if (current) entries.push(current);
  return entries;
}

function parseEducationLines(lines) {
  if (!lines.length) return [];
  const entries = [];
  let current = null;

  for (const line of lines) {
    const isBullet = /^[•\-–—*●▪]/.test(line);
    if (isBullet && current) {
      current.details.push(line.replace(/^[•\-–—*●▪]\s*/, '').trim());
    } else if (!current || (line.length > 12 && /^(?:bacharel|tecn[oó]logo|ensino|p[oó]s|mba|curso|t[eé]cnico|gradua)/i.test(line))) {
      if (current) entries.push(current);
      current = {
        id: `edu-${Date.now()}-${entries.length}`,
        degree: line,
        institution: '',
        startDate: '',
        endDate: '',
        details: []
      };
    } else if (/^\d{4}/.test(line) && line.length < 25) {
      const parts = line.split(/[-–—]/).map((s) => s.trim());
      current.startDate = parts[0] || line;
      current.endDate = parts[1] || '';
    } else if (!current.institution) {
      current.institution = line;
    } else {
      current.details.push(line);
    }
  }
  if (current) entries.push(current);
  return entries;
}
