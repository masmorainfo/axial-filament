const PDFDocument = require("pdfkit-table");
const fs = require("fs");

const doc = new PDFDocument({ margin: 30, size: 'A4' });
doc.pipe(fs.createWriteStream("sistema_visual_personagem_preto_ouro.pdf"));

// Add title
doc.fontSize(18).text("Sistema Visual Cinematográfico — Personagem Preto & Ouro", { align: "center", lineGap: 10 });
doc.moveDown();

// Add intro
doc.fontSize(12).text(`Manual de identidade visual para geração consistente de imagens do personagem filosófico do canal.\nO sistema utiliza quatro pilares: personagem base, paleta psicológica, câmera cinematográfica\ne biblioteca de poses psicológicas.`, { lineGap: 5 });
doc.moveDown();

const addSection = (num, title, text) => {
    doc.fontSize(14).font('Helvetica-Bold').text(`${num}. ${title}`, { lineGap: 5 });
    doc.fontSize(12).font('Helvetica').text(text, { lineGap: 5 });
    doc.moveDown();
};

addSection("1", "Personagem Base", `faceless humanoid male figure, matte carbon black textured skin, sculptural minimalist anatomy,\nsubtle micro texture surface, golden kintsugi cracks across shoulders and arms,\nglowing metallic gold fracture lines`);

addSection("2", "Paleta Psicológica", `Paleta dominante preto e ouro. Regra visual: 90% preto (#000000 / #0A0A0A) e 10% ouro metálico (#D4AF37).`);

addSection("3", "Câmera Cinematográfica", `cinematic studio photography, 85mm portrait lens, shallow depth of field,\nhigh contrast lighting, dramatic studio composition`);

addSection("4", "Composição", `centered composition, subject isolated in black void background, minimalistic scene`);

addSection("5", "Negative Prompt", `face, facial features, eyes, nose, mouth, clothing, bright colors, colorful palette,\nenvironment background, cartoon, anime, illustration, extra limbs,\ndistorted anatomy, mutated hands, blurry, low quality`);

doc.fontSize(14).font('Helvetica-Bold').text("6. Biblioteca de 60 Poses Psicológicas", { lineGap: 10 });

const base_prompt = "faceless humanoid male figure, matte carbon black textured skin, sculptural minimalist anatomy, golden kintsugi cracks across shoulders and arms, glowing metallic gold fracture lines, psychological dark palette black and gold, cinematic studio photography, 85mm portrait lens, shallow depth of field, high contrast lighting, dramatic studio composition, centered composition, subject isolated in black void background, ";

const poses = [
"observing someone from distance","leaning against wall analyzing surroundings","seated observing conversation",
"standing hidden in shadows observing","dominant downward gaze","suspicious sideways glance",
"head tilted analyzing someone","standing still while others move","listening without reacting",
"watching a group from distance","hand on someone's shoulder manipulatively","whispering into someone's ear",
"subtly pulling someone forward","guiding someone in direction","leaning close manipulating in conversation",
"standing behind someone controlling presence","persuading someone with gestures",
"leaning forward applying pressure","raising hand dominating conversation","approaching someone creating pressure",
"speaking with one hand hidden behind back","looking away while speaking","talking with hands hidden",
"turning body away while speaking","looking down nervously","covering mouth slightly while speaking",
"tense nervous posture","hiding object behind body","leaning backward defensively",
"looking over shoulder suspiciously","standing with arms crossed dominant","standing calm while others argue",
"sitting calmly while others stand","looking forward confidently","standing upright confident posture",
"hands behind back calm authority","remaining calm while someone yells","ignoring aggressive person",
"looking down with authority","relaxed but powerful posture","pointing finger aggressively",
"standing while group ignores him","group laughing at someone","turning back on someone",
"group whispering about someone","staring with contempt","group surrounding and judging",
"sitting alone isolated","pushing someone away","raising hand signaling stop","stepping back cautiously",
"ignoring someone speaking","turning and walking away","walking into deep shadows disappearing",
"seated thinking with finger touching temple","observing two manipulators","studying a crowd carefully",
"holding chin thoughtfully","analyzing information carefully","walking slowly observing surroundings"
];

const tableRows = poses.map((pose, i) => [String(i + 1), pose, base_prompt + pose]);

const cmToPt = (cm) => cm * 28.3465;

const table = {
  headers: ["#", "Pose", "Prompt"],
  rows: tableRows,
};

doc.table(table, {
  prepareHeader: () => doc.font("Helvetica-Bold").fontSize(10),
  prepareRow: (row, indexColumn, indexRow, rectRow) => {
    doc.font("Helvetica").fontSize(10);
  },
  columnsSize: [cmToPt(1.5), cmToPt(6), cmToPt(10)],
});

doc.end();
