from pathlib import Path

from fpdf import FPDF

lines = [
    "ADA LOVELACE - FINAL YEAR COMPUTER SCIENCE STUDENT",
    "Email: ada@example.com | Phone: +91 90000 00000 | Bengaluru, India",
    "",
    "SUMMARY",
    "Motivated final-year student seeking a Junior Full Stack Developer role.",
    "Hands-on experience with React, Node.js, Express, MongoDB, and Git.",
    "",
    "EDUCATION",
    "B.E. Computer Science - Example University - Expected 2026 - CGPA 8.4/10",
    "",
    "TECHNICAL SKILLS",
    "Languages: JavaScript, TypeScript, Python, SQL",
    "Frontend: React, HTML, CSS, Tailwind CSS",
    "Backend: Node.js, Express.js, REST APIs",
    "Database: MongoDB, MySQL",
    "Tools: Git, GitHub, Postman, Figma",
    "",
    "PROJECTS",
    "AI Career Copilot: MERN stack app with JWT auth, PDF upload, and REST APIs.",
    "Task Manager SaaS: React frontend, Node.js backend, JWT authentication, and MongoDB.",
    "",
    "EXPERIENCE",
    "Web Development Intern - Example Studio - 2025",
    "Built responsive React components and integrated REST APIs.",
    "Improved page load performance by reducing bundle size and optimizing images.",
]

pdf = FPDF()
pdf.add_page()
pdf.set_font("helvetica", size=11)
for line in lines:
    pdf.cell(0, 7, line, new_x="LMARGIN", new_y="NEXT")

output = Path(__file__).with_name("sample-resume.pdf")
pdf.output(str(output))
print(output)
