const portfolioData = {
  /* ── Experience ───────────────────────────────────────────────────────────
     Rendered by controller/experience.js, newest first (array order is display order).
     EVERY entry below is DEMO placeholder content. Replace the whole array with real
     roles; nothing else needs to change.

     Fields
       id            unique string
       role          job title
       company       organisation name
       period        "2025 - Present" (a hyphen becomes a typographic dash)
       location      city / "Remote"
       type          Internship | Full-time | Part-time | Research | Freelance | Volunteer | Project-based | ...
       current       true marks the role you hold now (adds a subtle persistent emphasis)
       summary       one or two sentences
       technologies  array of short strings
       contributions array of bullet strings (revealed under "Key contributions")
       companyUrl    optional https:// link (opens in a new tab)
       logo          optional image path/URL; replaces the monogram tile
       monogram      optional 1-3 letters; otherwise derived from the company name
       letter        optional appointment letter; adds a button that opens it in a viewer
                     (controller/letter-viewer.js). Fields: label, title, date, pdf (the
                     button is only shown for an http(s) or local path ending .pdf),
                     preview (image of the page), width, height (of that image), alt
     ─────────────────────────────────────────────────────────────────────── */
  experience: [
    {
      id: "exp-02",
      role: "Research Associate",
      company: "Smile Care Limited",
      period: "2026 - Present",
      location: "Dhaka, Bangladesh",
      type: "Internship",
      current: true,
      summary: "Working as a Research Associate intern at Smile Care Limited since October 2026, contributing to journal-oriented research in applied machine learning and healthcare. Supporting research from literature review and data analysis to the preparation and submission of manuscripts.",
      contributions: [
        "Completed a review article on machine learning for electrical load forecasting; it has been submitted to a journal and is currently under peer review.",
        "Planning and developing a journal article on medical waste, from study scoping and data analysis to manuscript drafting.",
        "Carry out literature screening, evidence synthesis, and data analysis, and prepare manuscripts and supplementary material to journal standards."
      ],
      technologies: [
        "Machine Learning",
        "Load Forecasting",
        "Systematic Review",
        "Healthcare Waste",
        "LaTeX",
        "Scientific Research"
      ],
      companyUrl: "https://smilecarebd.com/",
      logo: "view/assets/Images/SmileCare_Logo-218.webp"
    },
    {
      id: "exp-01",
      role: "Research Assistant",
      company: "IdeaXLab",
      period: "2026 - Present",
      location: "Dhaka, Bangladesh",
      type: "Research",
      current: true,
      summary: "Contributing to multiple research projects at IdeaXLab, with a focus on AI/ML research, scientific analysis, and academic manuscript development. Supporting research activities from literature review and methodology refinement to experimental analysis and preparation of research outputs.",
      contributions: [
        "Conduct literature reviews to identify research gaps and support research development.",
        "Contribute to multiple research papers through methodology development, data analysis, and experimental evaluation.",
        "Assist with interpreting research findings, refining technical content, and preparing manuscripts for publication."
      ],
      technologies: [
        "Python",
        "Machine Learning",
        "Natural Language Processing",
        "Data Analysis",
        "Scientific Research"
      ],
      companyUrl: "https://ideaxlab.org/",
      logo: "view/assets/Images/IdeaXLab_Logo-160.webp",
      letter: {
        label: "View appointment letter",
        title: "Appointment letter",
        date: "3 October 2026",
        pdf: "view/assets/documents/IdeaXLab-Appointment-Letter.pdf",
        preview: "view/assets/Images/IdeaXLab-Appointment-Letter.webp",
        width: 1600,
        height: 2070,
        alt: "Appointment letter on IdeaXLab letterhead, dated 3 October 2026, confirming Abtahi Islam as Research Assistant, signed by Md. Owafeeuzzaman Patwary, Chief Executive Officer."
      }
    },
    // {
    //   id: "exp-01",
    //   role: "[DEMO] Software Engineer Intern",
    //   company: "[DEMO COMPANY A]",
    //   period: "2025 - Present",
    //   location: "Dhaka, Bangladesh",
    //   type: "Internship",
    //   current: true,
    //   summary: "[DEMO] Placeholder summary. Replace this with a short description of your responsibilities and the team you worked with.",
    //   contributions: [
    //     "[DEMO] Built and documented backend APIs for an internal product",
    //     "[DEMO] Improved database workflows and query performance",
    //     "[DEMO] Collaborated on production features through code review"
    //   ],
    //   technologies: ["Java", "Spring Boot", "SQL"],
    //   companyUrl: ""
    // },
    // {
    //   id: "exp-02",
    //   role: "[DEMO] Machine Learning Research Intern",
    //   company: "[DEMO COMPANY B]",
    //   period: "2024 - 2025",
    //   location: "Remote",
    //   type: "Research",
    //   current: false,
    //   summary: "[DEMO] Placeholder summary for a research-oriented role. Describe the problem, the method and the outcome.",
    //   contributions: [
    //     "[DEMO] Prepared and cleaned datasets for model experiments",
    //     "[DEMO] Trained and evaluated baseline classification models",
    //     "[DEMO] Presented findings to the research group"
    //   ],
    //   technologies: ["Python", "PyTorch", "Scikit-learn"],
    //   companyUrl: ""
    // },
    // {
    //   id: "exp-03",
    //   role: "[DEMO] Full-Stack Developer",
    //   company: "[DEMO COMPANY C]",
    //   period: "2023 - 2024",
    //   location: "Dhaka, Bangladesh",
    //   type: "Freelance",
    //   current: false,
    //   summary: "[DEMO] Placeholder summary for project-based client work. Describe what was delivered and for whom.",
    //   contributions: [
    //     "[DEMO] Designed and shipped a responsive web application",
    //     "[DEMO] Set up deployment and basic monitoring",
    //     "[DEMO] Communicated scope and progress with the client"
    //   ],
    //   technologies: ["JavaScript", "Node.js", "MongoDB"],
    //   companyUrl: ""
    // },
    // {
    //   id: "exp-04",
    //   role: "[DEMO] Technical Volunteer",
    //   company: "[DEMO ORGANIZATION D]",
    //   period: "2022 - 2023",
    //   location: "Dhaka, Bangladesh",
    //   type: "Volunteer",
    //   current: false,
    //   summary: "[DEMO] Placeholder summary for volunteer or community work.",
    //   contributions: [
    //     "[DEMO] Supported community events with technical setup",
    //     "[DEMO] Mentored newcomers on programming fundamentals"
    //   ],
    //   technologies: ["Community", "Mentoring"],
    //   companyUrl: ""
    // }
  ],

  education: [
    {
      kicker: "Undergraduate",
      title: "B.Sc. in Computer Science",
      period: "2023 - Ongoing",
      location: "Dhaka, Bangladesh",
      institution: "American International University - Bangladesh",
      skills: "· Object-Oriented Programming (OOP) · Problem Solving · AutoCAD · C# · Data Structures · Python (Programming Language) · Data Science · Genetic Algorithms · Algorithms · Machine Learning · Academic Publishing · Oracle Database · Java Database Connectivity (JDBC) · SQL · Theory of Computation · Project Management · Project Planning · User Interface Design",
      activities: "· Chess, Football, Badminton, Volleyball, Basketball, Cricket, Ludo, Table Tennis",
      coursework: "· Data Structures and Algorithms · Database Systems · Computer Networks · Operating Systems · Artificial Intelligence · Machine Learning · Data Science",
      summary: "Built strong CS fundamentals and delivered several team projects.",
      focus: ["Algorithms", "Machine Learning", "Data Science"]
    },
    {
      kicker: "Higher Secondary Certificate",
      title: "Science",
      period: "2019 - 2021",
      location: "Ishwardi, Pabna, Bangladesh",
      institution: "Ishwardi Government College",
      skills: "C++ · C (Programming Language) · HTML",
      activities: "Chess, Ludo, Cricket, Football, Badminton, Volleyball, Basketball",
      coursework: "· High Mathematics · Physics · Chemistry · Biology"
    },
    {
      kicker: "Secondary School Certificate",
      title: "Science",
      period: "2016 - 2018",
      location: "Ishwardi, Pabna, Bangladesh",
      institution: "Govt. Sara Marwari Model School and College",
      activities: "Chess, Carrom, Sudoku, Ludo",
      coursework: "· High Mathematics · Physics · Chemistry · Biology"
    }
  ],
  /* ── Other Projects ─────────────────────────────────────────────────────
     Rendered by controller/main.js as "Gallery Exhibit" cards and filtered by
     controller/project-filter.js.
       group   ml | software | systems   (labels: projectGroups below)
       media   1–2 images, 1200×750 WebP (16:10) in view/assets/Images/projects/
               the first is the front of the stack, the second sits behind it */
  projectGroups: [
    { id: "ml", label: "AI & ML" },
    { id: "software", label: "Software & Web" },
    { id: "systems", label: "Systems & Engineering" }
  ],
  projects: [
    {
      key: "docx-to-excel-generator",
      kicker: "Automation & Data Processing",
      title: "Automatic Excel Sheet Generator from DOCX Book Data",
      tags: ["Python", "Automation", "Data Extraction"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/docx-to-excel-generator-1.webp", alt: "Notebook output listing the chapters, sub-sections and 33 hadith entries extracted from the Bangla DOCX book into Excel files" }
      ],
      description: "This project automates the extraction of structured data from a Bangla DOCX book file and converts it into clean Excel sheets, including chapters, sub-sections, and hadith entries.",
      repoUrl: "https://github.com/Abtahi360/Automatic-Excel-Sheet-Generator-from-DOCX-Book-Data"
    },
    {
      key: "trigram-language-model-story-generation",
      kicker: "Natural Language Processing",
      title: "Trigram Language Model with Story Generation",
      tags: ["NLP", "Text Generation", "Python"],
      group: "ml",
      media: [
        { src: "view/assets/Images/projects/trigram-language-model-1.webp", alt: "Sample console output: vocabulary size, text generated from the seed \"the king\", and a test-sentence perplexity of 120.45" },
        { src: "view/assets/Images/projects/trigram-language-model-2.webp", alt: "Diagram of how corpus words are broken into trigram counts" }
      ],
      description: "This project implements a Trigram Language Model from scratch in Python as part of a Natural Language Processing assignment. The model learns word patterns from a corpus and generates meaningful text using probabilistic methods.",
      repoUrl: "https://github.com/Abtahi360/Trigram-Language-Model-with-Story-Generation"
    },
    {
      key: "spring-boot-practice",
      kicker: "Spring Boot",
      title: "Spring Boot 3 Practice",
      tags: ["Java 17", "Spring 6", "Hibernate"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/spring-boot-practice-1.webp", alt: "Spring Boot 3 logo" }
      ],
      description: "Collection of hands-on practice modules following a Spring Boot + Hibernate course. The goal of this repository is to organize my work, show my progress, and build practical backend development skills.",
      repoUrl: "https://github.com/Abtahi360/Bootcamp-with-Spring-by-Abtahi"
    },
    {
      key: "brain-tumor-segmentation",
      kicker: "Machine Learning",
      title: "Brain Tumor MRI Segmentation",
      tags: ["Keras", "TensorFlow"],
      group: "ml",
      media: [
        { src: "view/assets/Images/projects/brain-tumor-segmentation-1.webp", alt: "Project banner comparing segmentation IoU: Xception 0.82, ResNet50V2 0.85, EfficientNetV2-B3 0.88" },
        { src: "view/assets/Images/projects/brain-tumor-segmentation-2.webp", alt: "NASNetLarge confusion matrix across glioma, meningioma, pituitary and no-tumor classes" }
      ],
      description: "Comparative sweep of Keras models for MRI segmentation - training, evaluation, and single-image demos.",
      repoUrl: "https://github.com/Abtahi360/A-Comparative-Study-of-Keras-Models-for-Brain-Tumor-MRI-Segmentation"
    },
    {
      key: "cat-vs-dog-classification",
      kicker: "Machine Learning",
      title: "Cat vs Dog Classification",
      tags: ["CNN", "TensorFlow"],
      group: "ml",
      media: [
        { src: "view/assets/Images/projects/cat-vs-dog-classification-1.webp", alt: "Confusion matrix: 290 of 295 cats classified correctly, all 52 dogs predicted as cats" },
        { src: "view/assets/Images/projects/cat-vs-dog-classification-2.webp", alt: "ROC curve with an AUC of 0.4904" }
      ],
      description: "Binary image classifier using TensorFlow/Keras - demonstrates a full training & evaluation workflow.",
      repoUrl: "https://github.com/Abtahi360/Cat-vs-Dog-Image-Classification-using-Convolutional-Neural-Network-CNN"
    },
    {
      key: "tic-tac-toe-game",
      kicker: "Web Development",
      title: "Tic Tac Toe Game",
      tags: ["HTML", "CSS", "JavaScript"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/tic-tac-toe-game-1.webp", alt: "Tic Tac Toe board mid-game with a column of three X marks" },
        { src: "view/assets/Images/projects/tic-tac-toe-game-2.webp", alt: "Tic Tac Toe start screen with Player vs Player and Player vs Computer options" }
      ],
      description: "Interactive browser-based Tic Tac Toe game demonstrating DOM manipulation and game logic using vanilla JavaScript.",
      repoUrl: "https://github.com/Abtahi360/Tic-Tac-Toe-Game",
      liveLink: "https://tic-tac-toe-abtahiislam.vercel.app/"
    },
    {
      key: "space-shooter-game",
      kicker: "Game Development",
      title: "Space Shooter (OpenGL)",
      tags: ["C++", "C", "OpenGL"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/space-shooter-game-1.webp", alt: "Space Shooter main menu with New Game, Save Game, Leader Board and Music options" },
        { src: "view/assets/Images/projects/space-shooter-game-2.webp", alt: "Space Shooter gameplay with the player ship facing enemy fighters and health bars" }
      ],
      description: "Three-level C++ OpenGL game with power-ups, boss fights, save/load, and final walk-home cutscene.",
      repoUrl: "https://github.com/Abtahi360/Space-Shooter-A-three-level-OpenGL-game-with-final-walk-home-cutscene"
    },
    {
      key: "presento-ai-assessment",
      kicker: "AI/ML",
      title: "Presento - AI Presentation Assessment",
      tags: ["System Design", "Figma"],
      group: "ml",
      media: [
        { src: "view/assets/Images/projects/presento-ai-assessment-1.webp", alt: "Presento progress dashboard showing overall score, improvement, filler words per minute and gesture score" },
        { src: "view/assets/Images/projects/presento-ai-assessment-2.webp", alt: "Presento student report page with PDF and CSV export and a share link" }
      ],
      description: "Multimodal system design (CV, speech, slide analysis) to evaluate presentation skills and generate reports.",
      repoUrl: "https://github.com/Abtahi360/Presento-AI-Powered-Multimodal-Presentation-Skill-Assessment"
    },
    {
      key: "network-topology-simulation",
      kicker: "Networking",
      title: "Network Topology Simulation",
      tags: ["Cisco Packet Tracer"],
      group: "systems",
      media: [
        { src: "view/assets/Images/projects/network-topology-simulation-1.webp", alt: "Packet Tracer topology linking a hub, two switches and a bridge across eight PCs" },
        { src: "view/assets/Images/projects/network-topology-simulation-2.webp", alt: "Packet Tracer router-based inter-switch topology with the simulation event list" }
      ],
      description: "Educational Packet Tracer labs: multi-level topology and router-based inter-switch communication.",
      repoUrl: "https://github.com/Abtahi360/Network-Topology-Simulation-with-Cisco-Packet-Tracer",
      relatedRepos: [
        { title: "Beginner-Friendly Network Simulation (hubs, switches, cable types)", url: "https://github.com/Abtahi360/Beginner-Friendly-Network-Simulation-with-Cisco-Packet-Tracer" }
      ]
    },
    {
      key: "autocad-electrical-diagrams",
      kicker: "CAD",
      title: "AutoCAD Electrical Diagrams",
      tags: ["AutoCAD 2007"],
      group: "systems",
      media: [
        { src: "view/assets/Images/projects/autocad-electrical-diagrams-1.webp", alt: "AutoCAD electrical circuit schematic with labelled resistors and capacitors" },
        { src: "view/assets/Images/projects/autocad-electrical-diagrams-2.webp", alt: "AutoCAD electrical wiring layout of a floor plan" }
      ],
      description: "Four electrical circuit schematics (.dwg) created for a CAD assignment - AutoCAD 2007 format.",
      repoUrl: "https://github.com/Abtahi360/Showcasing-electrical-circuit-diagrams-designed-in-AutoCAD-2007"
    },
    {
      key: "stopwatch-timer-csharp",
      kicker: "Desktop App",
      title: "Stopwatch Timer – C# WinForms",
      tags: ["C#", ".NET"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/stopwatch-timer-csharp-1.webp", alt: "Stopwatch Timer app in the dark theme with start, stop, pause and reset controls and a lap timer" },
        { src: "view/assets/Images/projects/stopwatch-timer-csharp-2.webp", alt: "Stopwatch Timer app in the pink theme with recorded laps" }
      ],
      description: "Simple stopwatch app with start/stop/pause/reset, history log, and dark/light theme toggle.",
      repoUrl: "https://github.com/Abtahi360/Stopwatch_Timer"
    },
    // {
    //   key: "electricity-billing-system-java",
    //   kicker: "Desktop App",
    //   title: "Electricity Billing System – Java",
    //   tags: ["Java"],
    //   images: ["view/assets/Images/bill1.png", "view/assets/Images/bill2.png"],
    //   description: "Desktop Java application for billing, customer mgmt, and payment processing (file-based storage).",
    //   repoUrl: "https://github.com/Abtahi360/Electricity_Billing_System"
    // },
    {
      key: "boi-jatra-bookstore-java",
      kicker: "Desktop App",
      title: "Boi Jatra – Bookstore Management",
      tags: ["Java"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/boi-jatra-bookstore-java-1.webp", alt: "Boi Jatra home screen showing a grid of book covers" },
        { src: "view/assets/Images/projects/boi-jatra-bookstore-java-2.webp", alt: "Boi Jatra book detail screen with price, quantity and Add to Cart" }
      ],
      description: "Text-file based bookstore app with admin/user panels, cart & payment simulation.",
      repoUrl: "https://github.com/Abtahi360/Boi_Jatra"
    },
    /* ── Added 2026-11-30 from the public GitHub repositories ──────────
       Every description below is taken from the repository's README or
       source. "Concept illustration" thumbnails are labelled as such in
       their alt text; the rest are genuine screenshots / outputs.
       relatedRepos: extra repositories folded into a collection card
       (listed with links in the details dialog, not counted separately). */
    {
      key: "ftp-media-content-portal",
      kicker: "Web Application",
      title: "FTP Media Content Portal",
      tags: ["PHP", "MySQL", "JavaScript (AJAX)"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/ftp-media-content-portal-1.webp", alt: "Concept illustration of the portal: category tabs, live search and downloadable content cards beside the Views, Controllers and Models request flow" }
      ],
      description: "Group-built PHP MVC media portal for an ISP: members browse, live-search and download files while admins and moderators manage content and requests.",
      repoUrl: "https://github.com/Abtahi360/ftp-server-project"
    },
    {
      key: "amusement-park-management",
      kicker: "Desktop App",
      title: "Amusement Park Management",
      tags: ["C#", "WinForms", "SQL Server"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/amusement-park-management-1.webp", alt: "Concept illustration of the Windows Forms ride list: Ride Name, Ride id, Price and Available fields above a data grid, with Rides, Tickets, Picnic booking and Employees navigation" }
      ],
      description: "Windows Forms application for an amusement park: customer sign-up, ride catalogue, ticket orders, picnic reservations and staff records stored in SQL Server.",
      repoUrl: "https://github.com/Abtahi360/Amusement-Park-Project"
    },
    {
      key: "robot-mascot-studio",
      kicker: "3D Graphics",
      title: "Robot Mascot Studio",
      tags: ["Blender Python", "Three.js", "glTF"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/robot-mascot-studio-1.webp", alt: "Three.js studio viewer showing the white-and-copper robot mascot with Motion, Face and View controls" },
        { src: "view/assets/Images/projects/robot-mascot-studio-2.webp", alt: "Front Cycles render of the robot mascot" }
      ],
      description: "Original rigged, animated 3D robot built procedurally from one Blender Python script, exported to GLB and presented in an interactive Three.js viewer.",
      repoUrl: "https://github.com/Abtahi360/Premium-cute-robot-mascot-3D-character"
    },
    {
      key: "global-population-analysis-r",
      kicker: "Data Science",
      title: "Global Population Growth & Pressure Analysis",
      tags: ["R", "Machine Learning", "Web Scraping"],
      group: "ml",
      media: [
        { src: "view/assets/Images/projects/global-population-analysis-r-1.webp", alt: "Bar chart from the R analysis ranking the 20 fastest-growing countries by annual growth rate" },
        { src: "view/assets/Images/projects/global-population-analysis-r-2.webp", alt: "Grouped bar chart comparing precision and recall of four population-pressure classifiers" }
      ],
      description: "End-to-end R workflow on Worldometer data for 234 countries: scraping, cleaning, EDA, a custom population-pressure score and model comparison.",
      repoUrl: "https://github.com/Abtahi360/Global-Population-Growth-and-Pressure-Analysis-in-R",
      relatedRepos: [
        { title: "Worldometer Population Data Scraper in R", url: "https://github.com/Abtahi360/Worldometer-Population-Data-Scraper-in-R" }
      ]
    },
    {
      key: "news-presenter-portfolio",
      kicker: "Web Development",
      title: "News Presenter Portfolio Website",
      tags: ["HTML", "CSS", "JavaScript"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/news-presenter-portfolio-1.webp", alt: "Home screen of the live news presenter portfolio with a broadcast-style hero, profile photo and news ticker" }
      ],
      description: "Data-driven single-page portfolio for a broadcast journalist, built with vanilla HTML, CSS and JavaScript and rendered from one data file.",
      repoUrl: "https://github.com/Abtahi360/portfolio-for-kamran",
      liveLink: "https://portfolio-for-kamran.vercel.app"
    },
    {
      key: "python-mini-projects",
      kicker: "Python Collection",
      title: "Python Mini Projects & Games",
      tags: ["Python", "CLI", "Pygame"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/python-mini-projects-1.webp", alt: "Concept illustration of a terminal running the Python mini projects beside a list of the included games and apps" }
      ],
      description: "Ten beginner-friendly console projects plus small games and apps: a guessing game, to-do list, password generator, quiz, text adventure and a Pygame prank.",
      repoUrl: "https://github.com/Abtahi360/python-mini-projects",
      relatedRepos: [
        { title: "Treasure Island Adventure Game", url: "https://github.com/Abtahi360/Treasure-Island-Adventure-Game" },
        { title: "Python Pizza Deliveries", url: "https://github.com/Abtahi360/Python_Pizza_Deliveries" },
        { title: "Love Calculator", url: "https://github.com/Abtahi360/Love_Calculator" },
        { title: "Ghost Prank", url: "https://github.com/Abtahi360/Ghost-Prank" }
      ]
    },
    {
      key: "cpp-dsa-labs",
      kicker: "Algorithms",
      title: "C++ Data Structures & Algorithms Labs",
      tags: ["C++", "Graphs", "Sorting"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/cpp-dsa-labs-1.webp", alt: "Concept illustration of a four-node directed graph beside its adjacency-matrix console output" }
      ],
      description: "C++ lab programs for graph representation, degree calculation, sorting benchmarks, linear search, matrix operations and expression validation.",
      repoUrl: "https://github.com/Abtahi360/Graph-Algorithms",
      relatedRepos: [
        { title: "Graph Adjacency Matrix Implementation", url: "https://github.com/Abtahi360/Graph-Adjacency-Matrix-Implementation" },
        { title: "Weighted Graph Using Matrix", url: "https://github.com/Abtahi360/Weighted-Graph-Using-Matrix" },
        { title: "Sorting Benchmark with Random Data", url: "https://github.com/Abtahi360/Sorting-Benchmark-with-Random-Data" },
        { title: "Linear Search Data Processor", url: "https://github.com/Abtahi360/LinearSearchDataProcessor" },
        { title: "Matrix Operations", url: "https://github.com/Abtahi360/MatrixOperations" },
        { title: "C++ Expression Validator", url: "https://github.com/Abtahi360/C-Expression-Validator-Arithmetic-Unary-Expression-Checker" }
      ]
    },
    {
      key: "meal-expense-tracker",
      kicker: "Spreadsheet Automation",
      title: "Meal & Expense Tracker",
      tags: ["Excel", "Formulas"],
      group: "software",
      media: [
        { src: "view/assets/Images/projects/meal-expense-tracker-1.webp", alt: "Concept illustration of the workbook: daily grocery and meal entries with Total Bazar, Total Meal, Meal Rate and Due/Rest summaries" }
      ],
      description: "Shared-house Excel workbook that logs daily grocery spending and meals, then calculates the monthly meal rate and what each member pays or receives.",
      repoUrl: "https://github.com/Abtahi360/Meal-Expense-Tracker"
    }
  ],
  /* ── Research & Publications ──────────────────────────────────────────────
     Rendered by controller/research.js, newest first by `date` (entries with
     no date keep their array order after the dated ones).
     Only verified metadata belongs here: leave a field out rather than guess.
     A missing year, author list or DOI is simply not shown, and the APA
     "Cite" button only appears when authors, year and venue are all known.
       type          Journal | Conference | Book | Book Chapter | Preprint
                     (drives the All / Journals / Conferences / Books filter
                     and the hero "Research Works" count)
       status        omit for published work; "ongoing" moves an entry into the
                     "Ongoing Research" list and keeps it out of the count
       articleNumber article number for journals that use one instead of pages
       links.article publisher's article page
       certificateId id of a record in `certificates` that belongs to this paper
       authors       full names in publication order (selfName is emphasised)
       citationAuthors  APA author string, used by the Cite button
       citationTitle    APA sentence-case title (optional; falls back to title)
       facts         short, verifiable highlights shown as chips
       methods       methods named in the abstract
       contribution  your own part of the work
       cover         optional book cover (controller/research-books.js):
                     art { type: "rings", core, total } | { type: "dots", count }
                     | { type: "waves" }, plus a short caption. Use real numbers
                     from the paper only
       doi           bare DOI (10.xxxx/...); links.researchgate is optional */
  selfName: "Abtahi Islam",
  /* Research filter tabs (after "All") and the publication types each one
     holds. A type listed here counts as a published output in the hero
     "Research Works" number; anything else (e.g. Preprint) does not. */
  researchCategories: [
    { id: "journal", label: "Journals", types: ["Journal"] },
    { id: "conference", label: "Conferences", types: ["Conference"] },
    { id: "book", label: "Books", types: ["Book", "Book Chapter"] }
  ],
  research: [
    {
      /* Metadata and abstract: Crossref record for the DOI (publisher-deposited). */
      key: "federated-learning-cancer-informatics-2026",
      type: "Journal",
      year: 2026,
      date: "2026-11-26",
      title: "Federated Learning for Cancer Diagnosis in Low-Resource Settings: Evidence, Barriers and Clinical Translation",
      citationTitle: "Federated learning for cancer diagnosis in low-resource settings: Evidence, barriers and clinical translation",
      authors: [
        "Abtahi Islam",
        "Sowhanur Rahman Nirob",
        "Md. Owafeeuzzaman Patwary",
        "Priya Rani Das",
        "Dipta Gomes",
        "Md. Reazul Islam",
        "Nibras Ahmed",
        "Firoz Ahmed",
        "Mohd Nizam Husen"
      ],
      citationAuthors: "Islam, A., Nirob, S. R., Patwary, M. O., Das, P. R., Gomes, D., Islam, M. R., Ahmed, N., Ahmed, F., & Husen, M. N.",
      venue: "Informatics",
      publisher: "MDPI",
      issn: "2227-9709",
      volume: 13,
      issue: 12,
      articleNumber: "204",
      facts: ["Review article", "Open Access · CC BY 4.0", "38 records synthesised"],
      tldr: "Federated cancer-diagnosis models often performed close to centralized baselines, but only on simulated partitions of public data; none of the core studies reported external, prospective or workflow-level validation.",
      methods: ["Narrative review", "PRISMA 2020-informed reporting", "PubMed, Scopus, IEEE Xplore, Web of Science"],
      abstract: "Federated learning (FL) allows institutions to train shared models without pooling raw patient data, but keeping data local does not by itself guarantee privacy, clinical validity, or deployability. This narrative review, informed by PRISMA 2020 reporting items, examines the evidence, barriers, and clinical readiness of FL-based cancer diagnosis, with particular attention to low-resource settings. Searches of PubMed, Scopus, IEEE Xplore, and Web of Science (January 2021 to June 2026) yielded 38 records for synthesis. Eleven were primary or directly relevant studies of federated oncology readiness: nine simulated FL evaluations, one real institutional infrastructure prototype without verified cross-site training, and one privacy-aware cancer-diagnostic study without a reported federated-client configuration. The other 27 were contextual records, comprising 15 FL-focused reviews and 12 records on oncology AI and low-resource care. The core studies addressed skin, nail, breast, lung, brain, hematological, and endometrial cancers, and none reported external, prospective, or workflow-level validation. Within-study comparisons often showed FL performance close to a centralized baseline, but only on simulated partitions of public data. Calibration, patient-level data separation, privacy accounting, and computational cost were inconsistently reported. We compare aggregation and privacy mechanisms, propose a minimum clinical-evaluation set, map the evidence onto a preliminary six-stage clinical-readiness framework, and outline research priorities for resource-constrained oncology.",
      cover: { art: { type: "rings", core: 11, total: 38 }, caption: "38 records, 11 core studies" },
      keywords: ["Federated learning", "Cancer diagnosis", "Oncology AI", "Privacy-preserving learning", "Low-resource healthcare"],
      doi: "10.3390/informatics13120204",
      links: {
        article: "https://www.mdpi.com/2227-9709/13/12/204"
      },
      certificateId: "cert-informatics-4632825-acceptance"
    },
    {
      key: "ai-ethics-academic-work",
      type: "Journal",
      year: 2026,
      date: "2026-04-01",
      title: "The Ethics of AI Technology in Academic Work: Assessing the Line Between Assistance and Plagiarism",
      citationTitle: "The ethics of AI technology in academic work: Assessing the line between assistance and plagiarism",
      authors: [
        "Md. Owafeeuzzaman Patwary",
        "Md. Reazul Islam",
        "Abtahi Islam",
        "Nur-e Sarjina Khan",
        "Md. Abdullah Al-Jubair",
        "Md. Jakir Hossen",
        "M. F. Mridha"
      ],
      citationAuthors: "Patwary, M. O., Islam, M. R., Islam, A., Khan, N.-e. S., Al-Jubair, M. A., Hossen, M. J., & Mridha, M. F.",
      venue: "International Journal of Electrical and Computer Engineering (IJECE)",
      publisher: "Institute of Advanced Engineering and Science",
      issn: "2088-8708",
      volume: 16,
      issue: 2,
      pages: "924–944",
      facts: ["Q3 journal", "n = 498 respondents", "Survey study"],
      tldr: "A survey of 498 respondents found correlations between AI usage frequency, dependency and critical engagement, and surfaced concerns about inaccuracies, misuse and absent institutional policies.",
      methods: ["Survey", "Statistical analysis"],
      contribution: ["Survey design", "Statistical analysis", "Chi-square testing", "Regression modeling", "Ethical framework development"],
      abstract: "This study explores the ethical boundaries of AI in academic work, examining assistance versus plagiarism. A survey of 498 respondents revealed correlations between AI usage frequency, dependency, and critical engagement. Statistical analysis highlighted concerns about inaccuracies, misuse, and absent institutional policies. Findings emphasize responsible integration, ethical frameworks, and educational interventions to ensure AI enhances learning while preserving academic integrity.",
      cover: { art: { type: "dots", count: 498 }, caption: "498 survey respondents" },
      keywords: ["AI Ethics", "AI Dependency", "Academic Integrity", "Responsible AI Integration", "AI Tools in Education"],
      doi: "10.11591/ijece.v16i2.pp924-944"
    },
    {
      key: "ai-textile-waste-management",
      type: "Conference",
      title: "Artificial Intelligence in Textile Waste Management: Exploring Predictive Modelling, Recycling Innovations, and Sustainable Solutions",
      venue: "3rd International Conference on Textile Science and Engineering",
      venueDetail: "BUTEX",
      facts: ["Conference paper", "Survey study"],
      tldr: "Occupation strongly influences AI awareness, while high costs and limited awareness remain the key barriers to adopting AI in textile waste management.",
      methods: ["Survey", "SPSS", "Chi-square testing", "Multinomial logistic regression"],
      contribution: ["Survey design", "SPSS analysis", "Chi-square testing", "Regression modeling", "Research interpretation"],
      abstract: "This study explores the role of artificial intelligence in sustainable textile waste management, focusing on predictive modelling, recycling innovation, and AI-driven waste reduction strategies. This study examines AI adoption in textile waste management using survey data, SPSS analysis, chi-square testing, and multinomial logistic regression. Findings show that occupation strongly influences AI awareness, while high costs and limited awareness remain key barriers to implementation.",
      cover: { art: { type: "waves" }, caption: "Survey study" },
      keywords: ["Artificial Intelligence", "Textile Waste Management", "Predictive Modelling", "Recycling Innovation", "Sustainability"],
      links: {
        researchgate: "https://www.researchgate.net/publication/400526019_Artificial_Intelligence_in_Textile_Waste_Management_Exploring_Predictive_Modelling_Recycling_Innovations_and_Sustainable_Solutions"
      }
    }
  ],

  certificates: [
    {
      /* Verified from the PDF itself: MDPI "Certificate of Acceptance" for
         manuscript informatics-4632825, accepted in Informatics on
         23 November 2026. Linked from research[].certificateId. */
      id: "cert-informatics-4632825-acceptance",
      title: "Certificate of Acceptance – Informatics (MDPI)",
      meta: "MDPI · Informatics - November 2026",
      category: "Publication",
      note: "Manuscript informatics-4632825, “Federated Learning for Cancer Diagnosis in Low-Resource Settings: Evidence, Barriers and Clinical Translation”, accepted 23 November 2026.",
      image: "view/assets/Images/Acceptance-Certificate-informatics-4632825.pdf",
      premium: true
    },
    {
      id: "cert-aspire-leaders-program-2026",

      title: "Aspire Leaders Program 2026",
      meta: "Aspire Institute - December 2026",
      skills: "Leadership Development, Critical Thinking, Communication, Self-Confidence, Social Impact.",
      note: "Completed all modules of the program: 40 hours of coursework.",
      image: "view/assets/Images/Aspire-Leaders-Program-2026-Certificate.pdf",
      premium: true
    },
    {
      id: "cert-code-to-cloud-practical-devops-with-aws",

      title: "Code to Cloud: Practical DevOps with AWS",
      meta: "Cloudly Infotech Limited - May 2026",
      skills: "DevOps Fundamentals, AWS Cloud Services, CI/CD Pipelines, Deployment Workflows, Cloud Infrastructure, Cloud-based Application Deployment.",
      image: "view/assets/Images/Code to Cloud.jpg",
      premium: true
    },
    {
      id: "cert-certificate-program-in-applied-ai-statistics-to-nlp",

      title: "Certificate Program in Applied AI (Statistics to NLP)",
      meta: "HCL GUVI - April 2026",
      skills: "Artificial Intelligence, Statistics, Natural Language Processing (NLP), Data Analysis, Text Processing.",
      image: "view/assets/Images/Certificate Program in Applied AI (Statistics to NLP).png",
      premium: true
    },
    {
      id: "cert-network-smarter-with-ai",

      title: "Network Smarter with AI",
      meta: "Grameenphone Academy - April 2026",
      skills: "Artificial Intelligence, AI Networking Concepts, Network Optimization, Problem Solving",
      image: "view/assets/Images/Network Smarter with AI.png"
    },
    {
      id: "cert-ai-powered-communication",

      title: "AI-Powered Communication",
      meta: "Grameenphone Academy - April 2026",
      skills: "Artificial Intelligence, AI Communication, Digital Communication, Smart Communication Systems, Communication Technology",
      image: "view/assets/Images/AI-Powered Communication.png"
    },
    {
      id: "cert-android-course-build-3-applications-from-scratch-with-java",

      title: "Android Course Build 3 Applications from Scratch with Java",
      meta: "Udemy - May 2025",
      skills: "Java, Android Development, Mobile Application Development, Object-Oriented Programming (OOP), UI/UX Implementation.",
      image: "https://www.udemy.com/certificate/UC-9f75f1ea-f89c-456c-83ff-4073415177c4/"
    },
    {
      id: "cert-spring-boot-4-spring-7-hibernate-for-beginners",

      title: "Spring Boot 4, Spring 7 & Hibernate for Beginners",
      meta: "Udemy - January 2026",
      skills: "Spring Boot 3, Spring Framework 6, REST API development, Spring MVC, Spring Security, MySQL + Hibernate/JPA, Maven, Thymeleaf, IntelliJ IDEA, Backend Architecture, AOP Logging.",
      image: "view/assets/Images/Spring Boot 4, Spring 7 & Hibernate for Beginners.jpg",
      premium: true
    },
    {
      id: "cert-scrum-master-certification",

      title: "Scrum Master Certification",
      meta: "Udemy - September 2025",
      skills: "Scrum, Agile Methodologies, Project Management, Project Planning, Team Leadership, Communication, Problem Solving.",
      image: "view/assets/Images/Scrum Master Certification.jpg"
    },
    {
      id: "cert-java-complete-course-using-visual-studio-code",

      title: "Java Complete Course Using Visual Studio Code",
      meta: "Udemy - July 2025",
      skills: "Java, Object-Oriented Programming (OOP), Microsoft Visual Studio Code, Microsoft Visual Studio Code, Debugging & Code Optimization, Software Development Fundamentals.",
      image: "view/assets/Images/Java Complete Course Using Visual Studio Code.jpg"
    },
    {
      id: "cert-it-essentials-pc-hardware-and-software",

      title: "IT Essentials: PC Hardware and Software",
      meta: "Cisco Networking Academy - June 2023",
      skills: "Computer Hardware Troubleshooting · Operating Systems · Networking Concepts · IT Support Basics.",
      image: "view/assets/Images/IT Essentials PC Hardware and Software.jpg"
    },
    {
      id: "cert-computer-hardware-basics",

      title: "Computer Hardware Basics",
      meta: "Cisco Networking Academy - November 2025",
      skills: "Computer Hardware Basics.",
      image: "view/assets/Images/Computer Hardware Basics.jpg"
    },
    {
      id: "cert-introduction-to-2d-animation",

      title: "Introduction to 2D Animation",
      meta: "Grameenphone Academy - November 2025",
      skills: "2D Animation · Animation Principles · Adobe Animate · Digital Illustration.",
      image: "view/assets/Images/Introduction to 2D Animation.jpg"
    },
    {
      id: "cert-gemini-certified-university-student",

      title: "Gemini Certified University Student",
      meta: "Google - November 2025",
      skills: "Google AI · Prompting and AI Usage · Responsible AI",
      image: "view/assets/Images/Gemini Certified University Student.jpg"
    },
    {
      id: "cert-critical-thinking-in-the-ai-era",

      title: "Critical Thinking in the AI Era",
      meta: "HP LIFE - February 2026",
      skills: "Critical Thinking · Fact-checking · AI Literacy · Analytical Thinking.",
      image: "view/assets/Images/Critical Thinking in the AI Era.png"
    },
    {
      id: "cert-agile-project-management",

      title: "Agile Project Management",
      meta: "HP LIFE - February 2026",
      skills: "Agile Project Management · Agile Methodologies · Scrum · Project Planning · Digital Business",
      image: "view/assets/Images/Agile Project Management.png"
    }
  ],

  /* ── Contact ──────────────────────────────────────────────────────────────
     address  shown in the Contact card (controller/main.js; index.html carries
              the same text as the no-JS fallback)
     profiles extra academic profiles rendered beside GitHub / LinkedIn /
              Facebook / Email in the Contact card and footer. A profile with
              an empty url is NOT rendered: fill researchgate only with the
              verified profile address (https://www.researchgate.net/profile/...). */
  contact: {
    address: "Bashundhara R/A, Dhaka, Bangladesh",
    profiles: {
      orcid: "https://orcid.org/0009-0000-0788-9090",
      researchgate: ""
    }
  },

  /* ── Photo Gallery ────────────────────────────────────────────────────────
     Media is NOT listed here. It is discovered at runtime from the public Google
     Drive folder by the Netlify Function (netlify/functions/gallery.js).
     This block only configures the front end. Folder ID is a public share
     identifier, not a secret; the API key lives in Netlify environment variables only. */
  gallery: {
    provider: "google-drive",
    folderId: "1dsPV2x0nEvN-8j6FlfVRo1ehscXLZ_ov",
    recursive: true,
    pageSize: 24
  }
};
