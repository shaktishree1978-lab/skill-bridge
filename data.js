const CATEGORIES = [
  { name: 'Web Development', icon: '💻' },
  { name: 'App Development', icon: '📱' },
  { name: 'Graphic Design', icon: '🎨' },
  { name: 'Content Writing', icon: '✍️' },
  { name: 'Digital Marketing', icon: '📈' },
  { name: 'Video Editing', icon: '🎬' }
];

const FREELANCERS = [
  { id: 'f1', name: 'Aarav Sharma', photo: 'https://randomuser.me/api/portraits/men/32.jpg', title: 'Full-Stack Web Developer', category: 'Web Development', skills: ['HTML', 'CSS', 'JavaScript', 'React'], rate: 600, rating: 4.9, jobs: 48, location: 'Delhi, India', bio: 'I build fast, responsive websites and web apps for startups and small businesses.', portfolio: [{ title: 'E-commerce Store', desc: 'Complete online shop with cart and payments.' }, { title: 'Restaurant Website', desc: 'Menu, booking and gallery with a clean UI.' }] },
  { id: 'f2', name: 'Priya Verma', photo: 'https://randomuser.me/api/portraits/women/44.jpg', title: 'UI/UX & Graphic Designer', category: 'Graphic Design', skills: ['Figma', 'Logo Design', 'Branding'], rate: 450, rating: 4.8, jobs: 62, location: 'Mumbai, India', bio: 'I turn ideas into beautiful brand identities and user-friendly interfaces.', portfolio: [{ title: 'Brand Identity Kit', desc: 'Logo, colors and social media templates.' }, { title: 'Mobile App UI', desc: 'Complete 20-screen Figma prototype.' }] },
  { id: 'f3', name: 'Rohan Das', photo: 'https://randomuser.me/api/portraits/men/45.jpg', title: 'Android App Developer', category: 'App Development', skills: ['Flutter', 'Kotlin', 'Firebase'], rate: 700, rating: 4.7, jobs: 31, location: 'Kolkata, India', bio: 'Cross-platform mobile apps with smooth performance and clean code.', portfolio: [{ title: 'Food Delivery App', desc: 'Live order tracking with Firebase.' }, { title: 'Fitness Tracker', desc: 'Workout plans and progress charts.' }] },
  { id: 'f4', name: 'Sneha Kapoor', photo: 'https://randomuser.me/api/portraits/women/65.jpg', title: 'Content & SEO Writer', category: 'Content Writing', skills: ['Blogs', 'SEO', 'Copywriting'], rate: 300, rating: 4.6, jobs: 85, location: 'Jaipur, India', bio: 'Engaging articles and website copy that rank on Google and convert readers.', portfolio: [{ title: 'Tech Blog Series', desc: '40 SEO articles that doubled traffic.' }, { title: 'Landing Page Copy', desc: 'Copy that improved sign-ups by 35%.' }] },
  { id: 'f5', name: 'Imran Khan', photo: 'https://randomuser.me/api/portraits/men/75.jpg', title: 'Digital Marketing Expert', category: 'Digital Marketing', skills: ['Google Ads', 'Instagram', 'Analytics'], rate: 500, rating: 4.5, jobs: 40, location: 'Hyderabad, India', bio: 'Data-driven campaigns that bring real customers and real sales.', portfolio: [{ title: 'Ad Campaign', desc: '3x return on ad spend in 2 months.' }, { title: 'Social Growth', desc: 'Grew a brand page from 2k to 40k followers.' }] },
  { id: 'f6', name: 'Neha Singh', photo: 'https://randomuser.me/api/portraits/women/68.jpg', title: 'Video Editor & Motion Artist', category: 'Video Editing', skills: ['Premiere Pro', 'After Effects', 'Reels'], rate: 550, rating: 4.9, jobs: 57, location: 'Pune, India', bio: 'Cinematic edits, YouTube videos and reels that hold attention.', portfolio: [{ title: 'YouTube Channel Edits', desc: 'Weekly videos with 1M+ total views.' }, { title: 'Wedding Highlight', desc: 'Emotional 3-minute cinematic film.' }] },
  { id: 'f7', userId: 'u2', name: 'Demo Freelancer', photo: 'https://randomuser.me/api/portraits/men/22.jpg', title: 'Frontend Developer', category: 'Web Development', skills: ['HTML', 'CSS', 'JavaScript'], rate: 400, rating: 4.4, jobs: 12, location: 'Amritsar, India', bio: 'Demo account freelancer. Login as freelancer@demo.com to edit this profile.', portfolio: [{ title: 'Landing Page', desc: 'Responsive landing page for a local business.' }] }
];

const SEED_USERS = [
  { id: 'u1', name: 'Demo Client', email: 'client@demo.com', password: '123456', role: 'client' },
  { id: 'u2', name: 'Demo Freelancer', email: 'freelancer@demo.com', password: '123456', role: 'freelancer' }
];

const SEED_PROJECTS = [
  { id: 'p1', title: 'Portfolio website for photographer', category: 'Web Development', description: 'Need a modern 5-page responsive portfolio website with a gallery and contact form.', budget: 8000, deadline: '2026-12-20', clientId: 'seed', clientName: 'Rahul M.', status: 'Open' },
  { id: 'p2', title: 'Logo and brand kit for a cafe', category: 'Graphic Design', description: 'Looking for a creative logo, color palette and menu card design for a new cafe.', budget: 5000, deadline: '2026-12-15', clientId: 'seed', clientName: 'Anita K.', status: 'Open' },
  { id: 'p3', title: 'Product video for Instagram', category: 'Video Editing', description: 'Edit 5 short product reels with music, captions and smooth transitions.', budget: 6000, deadline: '2026-12-25', clientId: 'seed', clientName: 'Vikas T.', status: 'Open' }
];
