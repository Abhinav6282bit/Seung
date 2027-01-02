const BLOOD_MAP = new Set(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);

export const FIELD_LABELS = {
  fullName: 'Name',
  email: 'Email',
  phone: 'Phone',
  whatsappNumber: 'WhatsApp',
  dateOfBirth: 'DOB',
  gender: 'Gender',
  aadhaarNumber: 'Aadhaar',
  bloodGroup: 'Blood Group',
  nationality: 'Nationality',
  schoolOrOccupation: 'School/Occupation',
  guardianName: 'Guardian',
  address: 'Address',
  pinCode: 'PIN Code',
  medicalConditions: 'Medical Notes',
  monthlyFee: 'Monthly Fee',
  currentBeltId: 'Belt',
};

export const WHATSAPP_ADMISSION_TEMPLATE = `SEUNG TAEKWONDO ACADEMY — Admission Details
Please reply with the student details below:

Name: 
DOB (DD/MM/YYYY): 
Gender (Male/Female): 
Blood Group: 
Aadhaar: 
Phone: 
WhatsApp: 
Email: 
School / College: 
Guardian Name: 
Address: 
PIN Code: 
Medical Notes (if any): `;

// Ordered longest-first inside each group so more specific labels win
const LABEL_PATTERNS = [
  { key: 'fullName', re: /^(?:student(?:'s)?\s*name|full\s*name|applicant(?:'s)?\s*name|candidate(?:'s)?\s*name|ward(?:'s)?\s*name|child(?:'s)?\s*name|name\s*of\s*(?:the\s*)?student|name)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'dateOfBirth', re: /^(?:date\s*of\s*birth|d\s*\.?\s*o\s*\.?\s*b\s*\.?|birth\s*date|birthday|born)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'whatsappNumber', re: /^(?:whatsapp\s*(?:no|number|num|#)?|whats\s*app\s*(?:no|number)?|w\s*\.?\s*a\s*\.?\s*(?:no|number)?)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'phone', re: /^(?:mobile\s*(?:no|number|num)?|phone\s*(?:no|number|num)?|contact\s*(?:no|number|num)?|mob\s*(?:no)?|cell|ph\s*(?:no)?|tel)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'email', re: /^(?:e\s*-?\s*mail\s*(?:id|address)?|mail\s*(?:id|address)?|gmail)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'aadhaarNumber', re: /^(?:aadhaar\s*(?:no|number|card|id)?|aadhar\s*(?:no|number|card|id)?|adhaar\s*(?:no|number)?|adhar\s*(?:no|number)?|uidai?\s*(?:no|number)?)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'bloodGroup', re: /^(?:blood\s*(?:group|grp|type)?|b\s*\/\s*g)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'gender', re: /^(?:gender|sex)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'nationality', re: /^(?:nationality|country)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'schoolOrOccupation', re: /^(?:school\s*(?:\/\s*college)?(?:\s*\/\s*occupation)?|college|institution|school\s*name|occupation|studying\s*in)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'guardianName', re: /^(?:guardian(?:'s)?\s*name|parent(?:'s)?\s*name|father(?:'s)?\s*name|mother(?:'s)?\s*name|guardian|parent|father|mother)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'pinCode', re: /^(?:pin\s*code|pincode|postal\s*code|zip\s*code|pin|zip)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'address', re: /^(?:residential\s*address|permanent\s*address|home\s*address|house\s*name|address|addr)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'medicalConditions', re: /^(?:medical\s*(?:conditions?|notes?|history|issues?)?|allergies?|health\s*notes?)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'monthlyFee', re: /^(?:monthly\s*fees?|fees?|tuition)\s*[:=\-–—]\s*(.*)$/i },
  { key: 'beltName', re: /^(?:current\s*belt|belt\s*(?:rank|colour|color)?|rank)\s*[:=\-–—]\s*(.*)$/i },
];

const MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function pad2(n) {
  return String(n).padStart(2, '0');
}

function validDateIso(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return '';
  if (y < 1920 || y > new Date().getFullYear()) return '';
  if (m < 1 || m > 12 || d < 1 || d > 31) return '';
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return '';
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function normalizeYear(rawYear) {
  const n = Number(rawYear);
  if (String(rawYear).length === 2) {
    const curr2 = new Date().getFullYear() % 100;
    return n > curr2 ? 1900 + n : 2000 + n;
  }
  return n;
}

export function parseDateToIso(raw) {
  if (!raw) return '';
  const s = String(raw).trim().replace(/(\d)(st|nd|rd|th)\b/gi, '$1');

  // YYYY-MM-DD or YYYY/MM/DD
  let m = s.match(/\b(\d{4})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\b/);
  if (m) return validDateIso(m[1], m[2], m[3]);

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY (Indian order default)
  m = s.match(/\b(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2,4})\b/);
  if (m) {
    let d = Number(m[1]);
    let mo = Number(m[2]);
    if (mo > 12 && d <= 12) [d, mo] = [mo, d];
    return validDateIso(normalizeYear(m[3]), mo, d);
  }

  // 12 May 2014 or 12-May-2014
  m = s.match(/\b(\d{1,2})[\s,\-\/]+([a-zA-Z]{3,9})[\s,\-\/]+(\d{2,4})\b/);
  if (m && MONTHS[m[2].toLowerCase()]) {
    return validDateIso(normalizeYear(m[3]), MONTHS[m[2].toLowerCase()], m[1]);
  }

  // May 12, 2014
  m = s.match(/\b([a-zA-Z]{3,9})[\s,\-\/]+(\d{1,2})[\s,\-\/]+(\d{2,4})\b/);
  if (m && MONTHS[m[1].toLowerCase()]) {
    return validDateIso(normalizeYear(m[3]), MONTHS[m[1].toLowerCase()], m[2]);
  }

  return '';
}

function normalizePhone(raw) {
  if (!raw) return '';
  const digits = String(raw).replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  if (digits.length >= 10) return digits.slice(-10);
  return '';
}

function normalizeAadhaar(raw) {
  if (!raw) return '';
  // Fix common OCR digit confusions only inside Aadhaar field value
  const cleaned = String(raw)
    .replace(/[oO]/g, '0')
    .replace(/[lI|]/g, '1')
    .replace(/\D/g, '');
  if (cleaned.length !== 12) return '';
  return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 8)} ${cleaned.slice(8, 12)}`;
}

function normalizeBloodGroup(raw) {
  if (!raw) return '';
  let s = String(raw).toUpperCase().trim();
  s = s
    .replace(/POSITIVE|\+VE|POS\.?/g, '+')
    .replace(/NEGATIVE|\-VE|NEG\.?/g, '-')
    .replace(/\s+/g, '');
  const m = s.match(/^(AB|A|B|O)([+\-])/);
  if (!m) return '';
  const bg = `${m[1]}${m[2]}`;
  return BLOOD_MAP.has(bg) ? bg : '';
}

function normalizeGender(raw) {
  if (!raw) return '';
  const s = String(raw).trim().toLowerCase();
  if (/^(m|male|boy|man|mr)\b/.test(s)) return 'male';
  if (/^(f|female|girl|woman|ms|miss|mrs)\b/.test(s)) return 'female';
  if (/^(o|other|non[\s-]?binary)/.test(s)) return 'other';
  return '';
}

function cleanValue(v) {
  return String(v || '')
    .replace(/^[\s:：=\-–—•*]+/, '')
    .replace(/[\s,]+$/, '')
    .trim();
}

function matchBeltId(raw, belts = []) {
  if (!raw || !belts.length) return '';
  const q = String(raw).toLowerCase().replace(/belt/g, '').replace(/\s+/g, ' ').trim();
  if (!q) return '';
  const exact = belts.find((b) => b.name.toLowerCase().replace(/belt/g, '').trim() === q);
  if (exact) return exact._id;
  const partial = belts.find((b) => {
    const bn = b.name.toLowerCase().replace(/belt/g, '').trim();
    return bn.includes(q) || q.includes(bn);
  });
  return partial?._id || '';
}

/**
 * Parses pasted WhatsApp text or OCR-extracted admission form text
 * into Student form fields without mutating any empty/unrecognized values.
 */
export function parseStudentText(rawText, belts = []) {
  const text = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/[：]/g, ':');

  if (!text.trim()) return { fields: {}, filledKeys: [] };

  const lines = text
    .split('\n')
    .map((l) => l.replace(/^[\s•*\-–—\u2022\u25CF]+/, '').trim())
    .filter(Boolean);

  const rawMap = {};
  let lastKey = null;

  for (const line of lines) {
    // Strip WhatsApp timestamps like "[12:04 PM, 02/01/2027] Parent:"
    const stripped = line.replace(/^\[[^\]]{4,30}\]\s*[^:]{1,35}:\s*/, '').trim();
    if (!stripped) continue;

    let matched = false;
    for (const { key, re } of LABEL_PATTERNS) {
      const m = stripped.match(re);
      if (m) {
        const val = cleanValue(m[1]);
        if (val && !rawMap[key]) {
          rawMap[key] = val;
        }
        lastKey = key;
        matched = true;
        break;
      }
    }

    // Continuation lines for address (stops at next label)
    if (!matched && lastKey === 'address') {
      if (stripped.length <= 120 && !/^please\b/i.test(stripped)) {
        rawMap.address = rawMap.address ? `${rawMap.address}, ${stripped}` : stripped;
      } else {
        lastKey = null;
      }
    } else if (!matched && lastKey !== 'address') {
      lastKey = null;
    }
  }

  const fields = {};

  if (rawMap.fullName && rawMap.fullName.length >= 2) {
    fields.fullName = rawMap.fullName.replace(/\s+/g, ' ');
  }

  if (rawMap.email) {
    const em = rawMap.email.match(/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/i);
    if (em) fields.email = em[0].toLowerCase();
  }
  if (!fields.email) {
    const em = text.match(/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/i);
    if (em) fields.email = em[0].toLowerCase();
  }

  const parsedPhone = normalizePhone(rawMap.phone);
  if (parsedPhone) fields.phone = parsedPhone;

  const parsedWa = normalizePhone(rawMap.whatsappNumber);
  if (parsedWa) fields.whatsappNumber = parsedWa;

  // Fallback phone detection if neither labeled phone matched
  if (!fields.phone) {
    const pm = text.match(/(?:\+91[\s\-]?)?[6-9]\d{4}[\s\-]?\d{5}\b/);
    if (pm) {
      const p = normalizePhone(pm[0]);
      if (p) fields.phone = p;
    }
  }

  if (rawMap.dateOfBirth) {
    const iso = parseDateToIso(rawMap.dateOfBirth);
    if (iso) fields.dateOfBirth = iso;
  }

  if (!fields.dateOfBirth) {
    // Strip WhatsApp "[time, date] Sender:" headers before scanning fallback DOB
    const noHeaders = text.replace(/^\[[^\]]{4,35}\][^:\n]{0,40}:?/gm, '');
    const dm = noHeaders.match(/\b(\d{1,2}\s*[\/\-.]\s*\d{1,2}\s*[\/\-.]\s*\d{4})\b/)
      || noHeaders.match(/\b(\d{4}\s*[\/\-.]\s*\d{1,2}\s*[\/\-.]\s*\d{1,2})\b/);
    if (dm) {
      const iso = parseDateToIso(dm[1]);
      if (iso) fields.dateOfBirth = iso;
    }
  }

  if (rawMap.gender) {
    const g = normalizeGender(rawMap.gender);
    if (g) fields.gender = g;
  }
  if (!fields.gender) {
    const gm = text.match(/^\s*(?:male|female|boy|girl)\s*$/im);
    if (gm) {
      const g = normalizeGender(gm[0]);
      if (g) fields.gender = g;
    }
  }

  if (rawMap.aadhaarNumber) {
    const a = normalizeAadhaar(rawMap.aadhaarNumber);
    if (a) fields.aadhaarNumber = a;
  }
  if (!fields.aadhaarNumber) {
    // Fallback: explicit 4-4-4 grouped Aadhaar pattern
    const am = text.match(/\b(\d{4})[\s\-](\d{4})[\s\-](\d{4})\b/);
    if (am) {
      fields.aadhaarNumber = `${am[1]} ${am[2]} ${am[3]}`;
    }
  }

  if (rawMap.bloodGroup) {
    const bg = normalizeBloodGroup(rawMap.bloodGroup);
    if (bg) fields.bloodGroup = bg;
  }
  if (!fields.bloodGroup) {
    const bm = text.match(/\b(AB|A|B|O)\s*(?:\+ve|\-ve|positive|negative|[+\-])(?=\s|$|[,;.)])/i);
    if (bm) {
      const bg = normalizeBloodGroup(bm[0]);
      if (bg) fields.bloodGroup = bg;
    }
  }

  if (rawMap.nationality) fields.nationality = rawMap.nationality;
  if (rawMap.schoolOrOccupation) fields.schoolOrOccupation = rawMap.schoolOrOccupation;
  if (rawMap.guardianName) fields.guardianName = rawMap.guardianName;
  if (rawMap.medicalConditions) fields.medicalConditions = rawMap.medicalConditions;

  if (rawMap.monthlyFee) {
    const fee = Number(String(rawMap.monthlyFee).replace(/[^\d.]/g, ''));
    if (Number.isFinite(fee) && fee > 0) fields.monthlyFee = String(fee);
  }

  if (rawMap.pinCode) {
    const pin = String(rawMap.pinCode).replace(/\D/g, '').match(/\d{6}/);
    if (pin) fields.pinCode = pin[0];
  }

  if (rawMap.address) {
    let addr = rawMap.address.replace(/\s+/g, ' ').trim();
    if (!fields.pinCode) {
      const pinInAddr = addr.match(/\b([1-9]\d{5})\b/);
      if (pinInAddr) fields.pinCode = pinInAddr[1];
    }
    addr = addr.replace(/[\s,\-]+(?:pin(?:\s*code)?[:=\s\-]*)?[1-9]\d{5}\s*$/i, '').trim();
    if (addr) fields.address = addr;
  }

  if (!fields.pinCode) {
    // Fallback: Indian PIN code starting with 6 (Kerala/South India) or labeled anywhere
    const pm = text.match(/\bpin(?:\s*code)?\s*[:=\-]?\s*(\d{6})\b/i) || text.match(/\b(6\d{5})\b/);
    if (pm) fields.pinCode = pm[1];
  }

  if (rawMap.beltName) {
    const bid = matchBeltId(rawMap.beltName, belts);
    if (bid) fields.currentBeltId = bid;
  }

  if (!fields.fullName) {
    const candidate = lines.find((line) => {
      const clean = line.replace(/^\[[^\]]{4,30}\]\s*[^:]{1,35}:\s*/, '').trim();
      if (!clean || /[:=@\d]/.test(clean)) return false;
      if (/\b(seung|taekwondo|academy|admission|please|details|form|student|hello|hi|sir|madam)\b/i.test(clean)) return false;
      if (/^(AB|A|B|O)\s*(?:\+ve|\-ve|positive|negative|[+\-])$/i.test(clean)) return false;
      return /^[A-Za-z][A-Za-z.\s]{2,45}$/.test(clean);
    });
    if (candidate) fields.fullName = candidate.replace(/\s+/g, ' ').trim();
  }

  const filledKeys = Object.keys(fields);
  return { fields, filledKeys };
}
