import fs from "node:fs/promises";

const username = process.env.GITHUB_USERNAME || "sanjaisaravananj";
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required.");

const now = new Date();
const from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1)).toISOString();
const query = "query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){name followers{totalCount} repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER,orderBy:{field:UPDATED_AT,direction:DESC}){totalCount nodes{name stargazerCount isFork languages(first:8,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}} contributionsCollection{contributionCalendar(from:$from,to:$to){totalContributions weeks{contributionDays{date contributionCount color}}}}}}";
const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", "User-Agent": "profile-engine" },
  body: JSON.stringify({ query, variables: { login: username, from, to: now.toISOString() } })
});
if (!response.ok) throw new Error("GitHub API " + response.status + ": " + await response.text());
const payload = await response.json();
if (payload.errors && payload.errors.length) throw new Error(payload.errors.map(x => x.message).join("; "));
const user = payload.data.user;
const repos = user.repositories.nodes;
const stars = repos.reduce((n, r) => n + r.stargazerCount, 0);
const originalCount = repos.filter(r => !r.isFork).length;
const calendar = user.contributionsCollection.contributionCalendar;
const days = calendar.weeks.flatMap(w => w.contributionDays);
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const svg = (w, h, body) => '<?xml version="1.0" encoding="UTF-8"?>' +
  '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
  '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#071426"/><stop offset="55%" stop-color="#0A2540"/><stop offset="100%" stop-color="#071A2F"/></linearGradient>' +
  '<linearGradient id="cyan"><stop stop-color="#0077B6"/><stop offset="100%" stop-color="#00CFFF"/></linearGradient></defs>' + body + '</svg>';

const hero = svg(1200, 260,
  '<rect width="1200" height="260" rx="20" fill="url(#bg)"/>' +
  '<circle cx="1000" cy="125" r="112" fill="none" stroke="#12618B"/><circle cx="1000" cy="125" r="78" fill="none" stroke="#12618B"/>' +
  '<ellipse cx="1000" cy="125" rx="145" ry="45" fill="none" stroke="#00CFFF" transform="rotate(-28 1000 125)"/>' +
  '<circle cx="1000" cy="125" r="18" fill="url(#cyan)"/><circle cx="869" cy="63" r="5" fill="#00CFFF"><animate attributeName="opacity" values=".3;1;.3" dur="2.8s" repeatCount="indefinite"/></circle>' +
  '<text x="54" y="78" fill="#8AB5D6" font-family="monospace" font-size="13" letter-spacing="4">SOFTWARE ENGINEERING / AI / SPACE</text>' +
  '<text x="54" y="132" fill="#FFFFFF" font-family="Arial" font-size="43" font-weight="700">' + esc((user.name || username).toUpperCase()) + '</text>' +
  '<rect x="54" y="153" width="76" height="4" rx="2" fill="url(#cyan)"/>' +
  '<text x="54" y="190" fill="#00CFFF" font-family="Arial" font-size="17">Full-Stack Developer · AI/ML Enthusiast</text>' +
  '<text x="54" y="218" fill="#A9C5D9" font-family="Arial" font-size="12">Building practical software. Exploring intelligent systems and SpaceTech.</text>' +
  '<text x="1145" y="238" text-anchor="end" fill="#527A99" font-family="monospace" font-size="9">PROFILE ENGINE / ' + now.getUTCFullYear() + '</text>');

const metrics = [
  ["PUBLIC REPOSITORIES", user.repositories.totalCount],
  ["ORIGINAL PROJECTS", originalCount],
  ["TOTAL STARS", stars],
  ["FOLLOWERS", user.followers.totalCount]
];
let metricSvg = "";
metrics.forEach((m, i) => {
  const x = 34 + i * 258;
  metricSvg += '<rect x="' + x + '" y="126" width="230" height="91" rx="13" fill="#0C2A45" stroke="#174766"/>' +
    '<text x="' + (x + 17) + '" y="153" fill="#8AB5D6" font-family="monospace" font-size="10">' + m[0] + '</text>' +
    '<text x="' + (x + 17) + '" y="192" fill="#FFFFFF" font-family="Arial" font-size="29" font-weight="700">' + Number(m[1]).toLocaleString("en-US") + '</text>' +
    '<rect x="' + x + '" y="213" width="230" height="3" fill="url(#cyan)"/>';
});
const languageTotals = new Map();
repos.forEach(r => r.languages.edges.forEach(e => {
  const item = languageTotals.get(e.node.name) || { bytes: 0, color: e.node.color || "#00CFFF" };
  item.bytes += e.size;
  languageTotals.set(e.node.name, item);
}));
const topLanguages = Array.from(languageTotals.entries()).sort((a,b) => b[1].bytes-a[1].bytes).slice(0,5);
let languageSvg = "";
topLanguages.forEach((entry, i) => {
  languageSvg += '<circle cx="' + (590 + i * 88) + '" cy="296" r="5" fill="' + esc(entry[1].color) + '"/>' +
    '<text x="' + (600 + i * 88) + '" y="300" fill="#D5E9F7" font-family="Arial" font-size="10">' + esc(entry[0]) + '</text>';
});
const dashboard = svg(1072,350,
  '<rect width="1072" height="350" rx="22" fill="url(#bg)" stroke="#163A58"/>' +
  '<text x="34" y="43" fill="#00CFFF" font-family="monospace" font-size="13" letter-spacing="3">MISSION CONTROL / PUBLIC GITHUB DATA</text>' +
  '<text x="34" y="76" fill="#FFFFFF" font-family="Arial" font-size="25" font-weight="700">' + esc(username.toUpperCase()) + '</text>' +
  '<text x="34" y="101" fill="#8AB5D6" font-family="Arial" font-size="12">Live profile snapshot · Updated ' + now.toISOString().slice(0,10) + '</text>' +
  metricSvg +
  '<rect x="34" y="239" width="1004" height="91" rx="13" fill="#0C2A45" stroke="#174766"/>' +
  '<text x="54" y="267" fill="#00CFFF" font-family="monospace" font-size="11">CONTRIBUTION OUTPUT / ' + now.getUTCFullYear() + '</text>' +
  '<text x="54" y="309" fill="#FFFFFF" font-family="Arial" font-size="31" font-weight="700">' + calendar.totalContributions.toLocaleString("en-US") + '</text>' +
  '<text x="178" y="307" fill="#8AB5D6" font-family="Arial" font-size="13">contributions this year</text>' +
  '<text x="590" y="267" fill="#00CFFF" font-family="monospace" font-size="11">TOP LANGUAGES BY REPOSITORY SIZE</text>' + languageSvg);

let monthSvg = "", previousMonth = -1;
calendar.weeks.forEach((week, i) => {
  const first = week.contributionDays[0];
  if (!first) return;
  const month = new Date(first.date + "T00:00:00Z").getUTCMonth();
  if (month !== previousMonth) {
    monthSvg += '<text x="' + (28 + i * 14) + '" y="82" fill="#8AB5D6" font-family="Arial" font-size="10">' +
      new Date(first.date + "T00:00:00Z").toLocaleString("en", {month:"short", timeZone:"UTC"}) + '</text>';
    previousMonth = month;
  }
});
let cells = "";
days.forEach(day => {
  const d = new Date(day.date + "T00:00:00Z");
  const start = new Date(Date.UTC(now.getUTCFullYear(),0,1));
  const index = Math.floor((d - start) / 86400000);
  const week = Math.floor((index + start.getUTCDay()) / 7);
  const x = 28 + week * 14, y = 94 + d.getUTCDay() * 14;
  cells += '<rect x="' + x + '" y="' + y + '" width="10" height="10" rx="2" fill="' +
    esc(day.contributionCount ? day.color : "#102B43") + '"><title>' + day.date + ': ' + day.contributionCount + ' contributions</title></rect>';
});
const graph = svg(1072,198,
  '<rect width="1072" height="198" rx="18" fill="url(#bg)" stroke="#163A58"/>' +
  '<text x="28" y="34" fill="#00CFFF" font-family="monospace" font-size="12" letter-spacing="2">CONTRIBUTION TELEMETRY / ' + now.getUTCFullYear() + '</text>' +
  '<text x="28" y="58" fill="#FFFFFF" font-family="Arial" font-size="20" font-weight="700">' + calendar.totalContributions.toLocaleString("en-US") + ' contributions</text>' +
  monthSvg + cells +
  '<text x="28" y="184" fill="#8AB5D6" font-family="Arial" font-size="10">Less</text>' +
  ["#102B43","#0E5677","#087EA4","#00A8D6","#00CFFF"].map((c,i) => '<rect x="' + (67+i*16) + '" y="174" width="11" height="11" rx="2" fill="' + c + '"/>').join("") +
  '<text x="157" y="184" fill="#8AB5D6" font-family="Arial" font-size="10">More</text>');

const projects = [
  ["ORBITAL GUARD","SPACETECH / IN DEVELOPMENT","LEO debris monitoring, conjunction assessment and collision-avoidance decision support.","AI/ML · ORBITAL MECHANICS","#00CFFF"],
  ["LEGAL COMPASS AI","AI / NLP","AI-powered assistant designed to make legal information easier to understand.","AI · NLP · WEB","#38BDF8"],
  ["RICE DISEASE CLASSIFICATION","COMPUTER VISION","CNN-based image classification for identifying diseases in rice leaves.","PYTHON · TENSORFLOW · OPENCV","#34D399"],
  ["SENTIMENT ANALYSIS","MACHINE LEARNING","Text sentiment classification using natural language processing techniques.","PYTHON · FLASK · SCIKIT-LEARN","#FBBF24"],
  ["CHATBOT PROJECT","CONVERSATIONAL AI","Conversational application exploring automated user interactions.","PYTHON · AI · NLP","#A78BFA"],
  ["FRAUD DETECTION","PREDICTIVE MODELLING","Machine learning workflow exploring fraud classification.","PYTHON · ML · PANDAS","#FB7185"]
];
let cards = "";
projects.forEach((p,i) => {
  const x = 28 + (i % 2) * 510, y = 88 + Math.floor(i / 2) * 112;
  cards += '<rect x="' + x + '" y="' + y + '" width="484" height="96" rx="12" fill="#0C2A45" stroke="#174766"/>' +
    '<rect x="' + x + '" y="' + y + '" width="4" height="96" rx="2" fill="' + p[4] + '"/>' +
    '<text x="' + (x+18) + '" y="' + (y+23) + '" fill="' + p[4] + '" font-family="monospace" font-size="9">' + esc(p[1]) + '</text>' +
    '<text x="' + (x+18) + '" y="' + (y+47) + '" fill="#FFFFFF" font-family="Arial" font-size="14" font-weight="700">' + esc(p[0]) + '</text>' +
    '<text x="' + (x+18) + '" y="' + (y+66) + '" fill="#A9C5D9" font-family="Arial" font-size="10">' + esc(p[2]) + '</text>' +
    '<text x="' + (x+18) + '" y="' + (y+84) + '" fill="#6F9AB8" font-family="monospace" font-size="8">' + esc(p[3]) + '</text>' +
    '<text x="' + (x+465) + '" y="' + (y+24) + '" text-anchor="end" fill="#8AB5D6" font-family="monospace" font-size="9">' + (i === 0 ? "ACTIVE" : "REPO ↗") + '</text>';
});
const showcase = svg(1072,448,
  '<rect width="1072" height="448" rx="20" fill="url(#bg)" stroke="#163A58"/>' +
  '<text x="28" y="38" fill="#00CFFF" font-family="monospace" font-size="12" letter-spacing="2">SELECTED BUILDS / PROJECT ARCHIVE</text>' +
  '<text x="28" y="64" fill="#FFFFFF" font-family="Arial" font-size="21" font-weight="700">From experiments to working systems.</text>' + cards);

await fs.mkdir("assets/generated", { recursive: true });
await fs.writeFile("assets/generated/hero.svg", hero);
await fs.writeFile("assets/generated/dashboard.svg", dashboard);
await fs.writeFile("assets/generated/contribution-graph.svg", graph);
await fs.writeFile("assets/generated/projects.svg", showcase);
console.log("Generated profile assets for @" + username);
console.log("Repositories: " + user.repositories.totalCount + "; stars: " + stars + "; contributions: " + calendar.totalContributions);
