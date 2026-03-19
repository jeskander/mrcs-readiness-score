// netlify/functions/submit-mrcs-readiness.js
// Receives POST from the MRCS readiness scorecard and writes to Notion

const NOTION_API = 'https://api.notion.com/v1/pages';
const DATABASE_ID = 'd31fc1cd-f4da-4141-9b54-f5d01f1c1998';
const NOTION_VERSION = '2022-06-28';

exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: ''
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: corsHeaders(), body: 'Method Not Allowed' };
  }

  const token = process.env.NOTION_TOKEN;
  if (!token) {
    return { statusCode: 500, headers: corsHeaders(), body: JSON.stringify({ error: 'Missing NOTION_TOKEN' }) };
  }

  let data;
  try {
    data = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, headers: corsHeaders(), body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  // Build Notion page properties
  const properties = {
    'Name':              title(data.name || 'Unknown'),
    'Email':             email(data.email),
    'Phone':             phone(data.phone),
    'Status':            select(data.status),
    'Part':              select(data.part),
    'Score':             number(data.score),
    'Tier':              select(data.tier),
    'Questions Answered':number(data.questions_answered),
    'Exam Timing':       richText(data.exam_timing),
    'Study Hours Per Day':number(data.study_hours),
    'Study Plan':        richText(data.study_plan),
    'Mock Exams':        richText(data.mock_exams),
    'Mentor':            select(data.mentor),
    'Study Group':       select(data.study_group),
    'Training Post':     richText(data.training_post),
    'Confidence':        number(data.confidence),
    'PA Coverage':       richText(data.pa_coverage),
    'PA Mock Scores':    richText(data.pa_mock_scores),
    'PA Questions Done': richText(data.pa_questions_done),
    'PA Weak Areas':     richText(data.pa_weak_areas),
    'PB Mock Stations':  richText(data.pb_mock_stations),
    'PB Feedback':       richText(data.pb_feedback),
    'PB Exam Comfort':   richText(data.pb_exam_comfort),
    'PB Comms And Viva': richText(data.pb_comms_viva),
  };

  // Remove undefined/null properties
  Object.keys(properties).forEach(k => {
    if (!properties[k] || properties[k] === null) delete properties[k];
  });

  try {
    const res = await fetch(NOTION_API, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Notion-Version': NOTION_VERSION
      },
      body: JSON.stringify({
        parent: { database_id: DATABASE_ID },
        properties
      })
    });

    const json = await res.json();

    if (!res.ok) {
      console.error('Notion error:', json);
      return { statusCode: 500, headers: corsHeaders(), body: JSON.stringify({ error: json.message }) };
    }

    return { statusCode: 200, headers: corsHeaders(), body: JSON.stringify({ success: true }) };

  } catch (err) {
    console.error('Function error:', err);
    return { statusCode: 500, headers: corsHeaders(), body: JSON.stringify({ error: err.message }) };
  }
};

// ── Notion property helpers ───────────────────────────────────────────────────

function title(val) {
  if (!val) return null;
  return { title: [{ text: { content: String(val) } }] };
}

function richText(val) {
  if (!val) return null;
  return { rich_text: [{ text: { content: String(val) } }] };
}

function email(val) {
  if (!val) return null;
  return { email: String(val) };
}

function phone(val) {
  if (!val) return null;
  return { phone_number: String(val) };
}

function select(val) {
  if (!val) return null;
  return { select: { name: String(val) } };
}

function number(val) {
  if (val === undefined || val === null || val === '') return null;
  const n = parseFloat(val);
  return isNaN(n) ? null : { number: n };
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };
}
