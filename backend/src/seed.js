import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import connectDB from './config/db.js';
import User from './models/User.js';
import JobDescription from './models/JobDescription.js';

dotenv.config();

const seed = async () => {
  await connectDB();

  const email = 'demo@career.com';
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name: 'Demo Student',
      email,
      passwordHash: await bcrypt.hash('Demo@12345', 12),
      targetRole: 'Full Stack Developer',
      experienceLevel: 'fresher',
      preferredLocations: ['Bengaluru', 'Remote'],
      skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Git', 'HTML', 'CSS'],
      bio: 'Final-year computer science student looking for software engineering roles.'
    });
    console.log(`Created demo user: ${email} / Demo@12345`);
  } else {
    console.log(`Demo user already exists: ${email}`);
  }

  const title = 'Junior Full Stack Developer';
  const exists = await JobDescription.findOne({ user: user._id, title });
  if (!exists) {
    await JobDescription.create({
      user: user._id,
      title,
      company: 'Example Tech Pvt Ltd',
      location: 'Bengaluru / Remote',
      description: `We are hiring a Junior Full Stack Developer to build modern web applications.

Requirements:
- Strong JavaScript/TypeScript fundamentals
- React.js and component-based architecture
- Node.js, Express.js, and REST API design
- MongoDB or SQL database experience
- Git and collaborative development workflow
- Good communication and problem-solving skills

Preferred:
- Tailwind CSS, Docker, AWS, testing, CI/CD
- Exposure to system design and performance optimization`,
      normalizedText: 'junior full stack developer javascript typescript react node express mongodb git tailwind docker aws',
      extractedSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'Git', 'Tailwind CSS', 'Docker', 'AWS']
    });
    console.log('Created sample job description');
  }

  console.log('Seed complete. Upload a PDF resume from the app to run AI analyses.');
  process.exit(0);
};

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
