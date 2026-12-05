import type { CampusPost, PostCategory, PostRegistration, UserProfile } from '../types/campus';

export interface PresetBanner {
  id: string;
  label: string;
  category: PostCategory;
  url: string;
}

export const PRESET_BANNERS: PresetBanner[] = [
  {
    id: 'preset-hackathon',
    label: 'Hackathon',
    category: 'hackathon',
    url: '/src/assets/images/preset_hackathon_1796437486859.jpg',
  },
  {
    id: 'preset-in-college',
    label: 'In-College Workshop',
    category: 'in-college',
    url: '/src/assets/images/preset_in_college_1796437486640.jpg',
  },
  {
    id: 'preset-external',
    label: 'External Summit',
    category: 'external',
    url: '/src/assets/images/preset_external_1796437487473.jpg',
  },
  {
    id: 'preset-opening',
    label: 'Placement Opening',
    category: 'opening',
    url: '/src/assets/images/preset_opening_1796437488294.jpg',
  },
];

export const DEFAULT_BANNER_BY_CATEGORY: Record<PostCategory, string> = {
  hackathon: PRESET_BANNERS[0].url,
  'in-college': PRESET_BANNERS[1].url,
  external: PRESET_BANNERS[2].url,
  opening: PRESET_BANNERS[3].url,
};

export const DEMO_FACULTY_WHITELIST: string[] = [
  'kavitha.cse@hindustanuniv.ac.in',
  'arvind.ece@hindustanuniv.ac.in',
  'placement@hindustanuniv.ac.in',
  'meenakshi.events@hindustanuniv.ac.in',
  'dean.academics@hindustanuniv.ac.in',
];

export const DEMO_PROFILES: Record<'student' | 'staff', UserProfile> = {
  student: {
    id: 'demo-student-max',
    full_name: 'Max',
    email: 'max@hindustanuniv.ac.in',
    department: 'CSE / AI & ML',
    role: 'student',
    initials: 'MX',
  },
  staff: {
    id: 'demo-staff-kavitha',
    full_name: 'Dr. Kavitha R.',
    email: 'kavitha.cse@hindustanuniv.ac.in',
    department: 'CSE / AI & ML',
    role: 'staff',
    initials: 'KR',
  },
};

function offsetDaysIso(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

export function createSeededPosts(): CampusPost[] {
  return [
    {
      id: 'post-protothon-2026',
      title: 'PROTOTHON 2026 — National 24-Hour Hardware & Software Hackathon at HITS Padur',
      excerpt:
        'Flagship overnight prototyping sprint hosted at Dr. M.G.R. Auditorium across AI Systems, Autonomous Mobility, and Smart Energy tracks.',
      description:
        'Join 60+ shortlisted engineering teams at Hindustan Institute of Technology & Science, Padur for PROTOTHON 2026. Teams build working hardware or full-stack prototypes over 24 hours with live reviews from Chennai industry mentors and HITS faculty. Full overnight lab access, power & component kits, meals, and official On-Duty (OD) approval are provided for all participating students.',
      category: 'hackathon',
      mode: 'On-Campus',
      deadline: offsetDaysIso(3),
      venue: 'Dr. M.G.R. Auditorium & Innovation Hub, HITS Padur',
      department: 'ECE & Robotics',
      highlight: '₹1,50,000 Prize Pool + Incubation',
      registration_url: 'https://unstop.com/hackathons',
      cover_image: '/src/assets/images/preset_hackathon_1796437486859.jpg',
      campus_chips: ['OD Approved', 'Free Entry', 'Teams of 2–4', 'Faculty Mentored'],
      tags: ['PROTOTHON', 'Hardware & AI', '24-Hour Sprint'],
      pinned: true,
      author_id: 'demo-staff-kavitha',
      author_name: 'Dr. Kavitha R.',
      author_email: 'kavitha.cse@hindustanuniv.ac.in',
      created_at: hoursAgoIso(2),
    },
    {
      id: 'post-zoho-bosch-internships',
      title: 'Zoho & Bosch Summer R&D Engineering Internships — 2027 & 2028 Batches',
      excerpt:
        'Placement & Career Cell opens pre-final year applications for embedded firmware, full-stack web, and applied ML roles with PPO pathways.',
      description:
        'The HITS Placement & Career Cell is coordinating summer R&D engineering internship drives with Zoho (Estancia Campus, Guduvanchery) and Bosch Global Software Technologies (Chennai). Eligible B.Tech students with CGPA 7.5+ and strong systems or software project portfolios should RSVP here first to receive the verified college assessment link before the deadline.',
      category: 'opening',
      mode: 'Hybrid',
      deadline: offsetDaysIso(4),
      venue: 'Placement Cell Seminar Hall, Padur & Chennai HQ',
      department: 'Placement & Career Cell',
      highlight: '₹35,000/month Stipend + PPO',
      registration_url: 'https://hindustanuniv.ac.in',
      cover_image: '/src/assets/images/preset_opening_1796437488294.jpg',
      campus_chips: ['Free Entry', 'Faculty Mentored'],
      tags: ['Internship', 'Software & Embedded', 'PPO Track'],
      pinned: true,
      author_id: 'demo-staff-placement',
      author_name: 'Prof. Rajesh Kumar',
      author_email: 'placement@hindustanuniv.ac.in',
      created_at: hoursAgoIso(5),
    },
    {
      id: 'post-drone-robotics-lab',
      title: 'Autonomous Quadcopter & ROS2 Flight Control Intensive Workshop',
      excerpt:
        'Hands-on weekend build session covering Pixhawk telemetry, LiDAR obstacle avoidance, and real flight-cage testing at HITS Aerospace Hangar.',
      description:
        'Organized by the Department of ECE & Robotics alongside the Aero-Robotics Lab at HITS Padur. Participants will configure ROS2 Humble nodes, calibrate brushless ESC loops, and run autonomous waypoint missions in the indoor safety cage. Bring your laptop with Ubuntu 22.04 or WSL2 pre-installed; flight controllers and frames are issued per pair.',
      category: 'in-college',
      mode: 'On-Campus',
      deadline: offsetDaysIso(2),
      venue: 'Aerospace & Robotics Hangar, HITS Padur',
      department: 'ECE & Robotics',
      highlight: 'OD Approved + Lab Certificate',
      registration_url: '',
      cover_image: '/src/assets/images/post_aerospace_robotics_1796437491398.jpg',
      campus_chips: ['OD Approved', 'E-Certificate', 'Free Entry', 'Faculty Mentored'],
      tags: ['ROS2', 'Drones', 'Hands-On Lab'],
      pinned: false,
      author_id: 'demo-staff-arvind',
      author_name: 'Dr. Arvind Sundaram',
      author_email: 'arvind.ece@hindustanuniv.ac.in',
      created_at: hoursAgoIso(9),
    },
    {
      id: 'post-intellithon-sih',
      title: 'INTELLITHON & Smart India Hackathon (SIH) Internal Shortlisting Trials',
      excerpt:
        'Pitch edge-AI, FinTech, and campus automation prototypes to qualify as official HITS Padur institute nominations for Smart India Hackathon.',
      description:
        'The School of Computing Sciences invites multidisciplinary teams (minimum one female member per SIH guidelines) to present problem statements and working MVPs during the HITS Internal Hackathon. Top 15 teams receive direct institute nomination on the national SIH portal, cloud GPU credits, and dedicated weekly mentorship from CSE / AI & ML faculty.',
      category: 'hackathon',
      mode: 'Hybrid',
      deadline: offsetDaysIso(6),
      venue: 'Bay Range Block AI Lab, HITS Padur',
      department: 'CSE / AI & ML',
      highlight: 'SIH Nomination + ₹40,000 Seed Grant',
      registration_url: 'https://devfolio.co/hackathons',
      cover_image: '/src/assets/images/post_intellithon_1796437489858.jpg',
      campus_chips: ['OD Approved', 'E-Certificate', 'Teams of 2–4', 'Faculty Mentored'],
      tags: ['INTELLITHON', 'SIH', 'Edge AI'],
      pinned: false,
      author_id: 'demo-staff-kavitha',
      author_name: 'Dr. Kavitha R.',
      author_email: 'kavitha.cse@hindustanuniv.ac.in',
      created_at: hoursAgoIso(18),
    },
    {
      id: 'post-genai-colloquium',
      title: 'Applied GenAI Systems & Research Paper Clinic with Industry Architects',
      excerpt:
        'Interactive seminar on retrieval-augmented systems, model evaluation, and publishing IEEE undergraduate research papers at Dr. M.G.R. Auditorium.',
      description:
        'Designed for second- and third-year students planning capstone projects or IEEE conference submissions. Guest principal engineers from Chennai product labs will walk through practical evaluation pipelines, latency budgeting, and reproducible experiment design, followed by a 45-minute live abstract critique session.',
      category: 'in-college',
      mode: 'On-Campus',
      deadline: offsetDaysIso(9),
      venue: 'Dr. M.G.R. Auditorium, HITS Padur',
      department: 'CSE / AI & ML',
      highlight: 'Free Entry + E-Certificate',
      registration_url: '',
      cover_image: '/src/assets/images/preset_in_college_1796437486640.jpg',
      campus_chips: ['OD Approved', 'E-Certificate', 'Free Entry'],
      tags: ['Research', 'GenAI', 'Seminar'],
      pinned: false,
      author_id: 'demo-staff-kavitha',
      author_name: 'Dr. Kavitha R.',
      author_email: 'kavitha.cse@hindustanuniv.ac.in',
      created_at: hoursAgoIso(32),
    },
    {
      id: 'post-chennai-deeptech-summit',
      title: 'Chennai DeepTech & Cloud Engineering Summit — Sponsored HITS Student Passes',
      excerpt:
        'Annual OMR corridor engineering conference featuring live robotics demos, founder roundtables, and open-source maintainer lightning talks.',
      description:
        'HITS has secured 40 complimentary student delegate passes for the Chennai DeepTech & Cloud Engineering Summit along the OMR Tech Corridor. Buses depart from the Padur main gate at 8:00 AM. Register on Campus Hub to reserve a sponsored pass and coordinate institute transport.',
      category: 'external',
      mode: 'On-Campus',
      deadline: offsetDaysIso(12),
      venue: 'Chennai Trade & OMR Convention Pavilion',
      department: 'All Departments',
      highlight: '40 Sponsored Passes (₹0 Fee)',
      registration_url: 'https://lu.ma',
      cover_image: '/src/assets/images/preset_external_1796437487473.jpg',
      campus_chips: ['OD Approved', 'Free Entry', 'E-Certificate'],
      tags: ['Chennai Summit', 'DeepTech', 'Networking'],
      pinned: false,
      author_id: 'demo-staff-meenakshi',
      author_name: 'Dr. Meenakshi S.',
      author_email: 'meenakshi.events@hindustanuniv.ac.in',
      created_at: hoursAgoIso(52),
    },
  ];
}

export function createSeededRegistrations(): PostRegistration[] {
  return [
    {
      id: 'reg-seed-1',
      post_id: 'post-protothon-2026',
      user_id: 'demo-student-ananya',
      student_name: 'Ananya Krishnan',
      student_email: 'ananya.k@hindustanuniv.ac.in',
      department: 'CSE / AI & ML',
      registered_at: hoursAgoIso(1.5),
    },
    {
      id: 'reg-seed-2',
      post_id: 'post-protothon-2026',
      user_id: 'demo-student-rohan',
      student_name: 'Rohan Subramanian',
      student_email: 'rohan.s@hindustanuniv.ac.in',
      department: 'ECE & Robotics',
      registered_at: hoursAgoIso(1.1),
    },
    {
      id: 'reg-seed-3',
      post_id: 'post-protothon-2026',
      user_id: 'demo-student-divya',
      student_name: 'Divya Narayanan',
      student_email: 'divya.n@hindustanuniv.ac.in',
      department: 'CSE / AI & ML',
      registered_at: hoursAgoIso(0.6),
    },
    {
      id: 'reg-seed-4',
      post_id: 'post-intellithon-sih',
      user_id: 'demo-student-karthik',
      student_name: 'Karthik Venkat',
      student_email: 'karthik.v@hindustanuniv.ac.in',
      department: 'CSE / AI & ML',
      registered_at: hoursAgoIso(6),
    },
    {
      id: 'reg-seed-5',
      post_id: 'post-zoho-bosch-internships',
      user_id: 'demo-student-ananya',
      student_name: 'Ananya Krishnan',
      student_email: 'ananya.k@hindustanuniv.ac.in',
      department: 'CSE / AI & ML',
      registered_at: hoursAgoIso(3),
    },
    {
      id: 'reg-seed-6',
      post_id: 'post-zoho-bosch-internships',
      user_id: 'demo-student-max',
      student_name: 'Max',
      student_email: 'max@hindustanuniv.ac.in',
      department: 'CSE / AI & ML',
      registered_at: hoursAgoIso(2),
    },
  ];
}
