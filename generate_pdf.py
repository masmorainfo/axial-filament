from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors

file_path = "C:/Users/masmo/.gemini/antigravity/playground/axial-filament/sistema_visual_personagem_preto_ouro.pdf"

styles = getSampleStyleSheet()
title = ParagraphStyle('Title', parent=styles['Title'], alignment=1)
heading = ParagraphStyle('Heading', parent=styles['Heading2'])
text = ParagraphStyle('Text', parent=styles['BodyText'], leading=16)

story = []
story.append(Paragraph("Sistema Visual Cinematográfico — Personagem Preto & Ouro", title))
story.append(Spacer(1,16))

intro = """
Manual de identidade visual para geração consistente de imagens do personagem filosófico do canal.
O sistema utiliza quatro pilares: personagem base, paleta psicológica, câmera cinematográfica
e biblioteca de poses psicológicas.
"""
story.append(Paragraph(intro, text))
story.append(Spacer(1,16))

story.append(Paragraph("1. Personagem Base", heading))
character_prompt = """
faceless humanoid male figure, matte carbon black textured skin, sculptural minimalist anatomy,
subtle micro texture surface, golden kintsugi cracks across shoulders and arms,
glowing metallic gold fracture lines
"""
story.append(Paragraph(character_prompt.replace("\n","<br/>"), text))
story.append(Spacer(1,16))

story.append(Paragraph("2. Paleta Psicológica", heading))
palette = """
Paleta dominante preto e ouro. Regra visual: 90% preto (#000000 / #0A0A0A) e 10% ouro metálico (#D4AF37).
"""
story.append(Paragraph(palette, text))
story.append(Spacer(1,16))

story.append(Paragraph("3. Câmera Cinematográfica", heading))
camera = """
cinematic studio photography, 85mm portrait lens, shallow depth of field,
high contrast lighting, dramatic studio composition
"""
story.append(Paragraph(camera.replace("\n","<br/>"), text))
story.append(Spacer(1,16))

story.append(Paragraph("4. Composição", heading))
composition = """
centered composition, subject isolated in black void background, minimalistic scene
"""
story.append(Paragraph(composition.replace("\n","<br/>"), text))
story.append(Spacer(1,16))

story.append(Paragraph("5. Negative Prompt", heading))
negative = """
face, facial features, eyes, nose, mouth, clothing, bright colors, colorful palette,
environment background, cartoon, anime, illustration, extra limbs,
distorted anatomy, mutated hands, blurry, low quality
"""
story.append(Paragraph(negative.replace("\n","<br/>"), text))
story.append(Spacer(1,20))

story.append(Paragraph("6. Biblioteca de 60 Poses Psicológicas", heading))
story.append(Spacer(1,10))

base_prompt = ("faceless humanoid male figure, matte carbon black textured skin, sculptural minimalist anatomy, "
               "golden kintsugi cracks across shoulders and arms, glowing metallic gold fracture lines, "
               "psychological dark palette black and gold, cinematic studio photography, 85mm portrait lens, "
               "shallow depth of field, high contrast lighting, dramatic studio composition, centered composition, "
               "subject isolated in black void background, ")

poses = [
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
]

data = [["#", "Pose", "Prompt"]]
for i,pose in enumerate(poses,1):
    data.append([str(i), pose, base_prompt + pose])

table = Table(data, colWidths=[1.5*cm,6*cm,10*cm])
table.setStyle(TableStyle([
    ('BACKGROUND',(0,0),(-1,0),colors.black),
    ('TEXTCOLOR',(0,0),(-1,0),colors.white),
    ('GRID',(0,0),(-1,-1),0.25,colors.grey),
    ('VALIGN',(0,0),(-1,-1),'TOP')
]))

story.append(table)

doc = SimpleDocTemplate(file_path, pagesize=(21*cm,29.7*cm))
doc.build(story)

print(file_path)
