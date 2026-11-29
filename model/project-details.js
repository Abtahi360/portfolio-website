var projectDetails = {
  "spring-boot-practice": {
    title: "Spring Boot 3 Practice – Udemy Learning Projects",
    body: `
      <h3>About This Repository</h3>
      <p>This repository contains all the hands-on practice work I complete while learning from the Udemy course: “Spring Boot 3, Spring 6 & Hibernate for Beginners” – Chad Darby. Each folder represents a separate module, demo, or real-time project built during my learning.</p>
      <h3>What’s Included</h3>
      <ul>
        <li><b>Spring Boot Essentials:</b> Project setup, Starters, Java-based bean configuration, Dependency injection.</li>
        <li><b>REST API Development:</b> REST controllers, CRUD operations, Exception handling, ResponseEntity patterns.</li>
        <li><b>Hibernate & JPA:</b> Entity classes, One-to-One/One-to-Many mappings, JPQL, Database CRUD.</li>
        <li><b>Spring Data JPA:</b> JpaRepository, Pagination and sorting, Derived queries.</li>
        <li><b>Spring Security:</b> Basic login, Role-based access, Password encryption (bcrypt), JDBC authentication.</li>
        <li><b>Spring MVC + Thymeleaf:</b> Form handling, Data binding, Server-side validation.</li>
        <li><b>AOP:</b> Logging aspects, Reusable pointcuts.</li>
      </ul>
      <h3>Skills Gained</h3>
      <ul>
        <li>Spring Boot 3 & Spring Framework 6</li>
        <li>REST API development</li>
        <li>Spring MVC & Spring Security</li>
        <li>MySQL + Hibernate/JPA</li>
        <li>Maven & Thymeleaf</li>
        <li>Backend Architecture & AOP</li>
      </ul>
      <h3>Purpose of This Repository</h3>
      <p>Track my Spring Boot learning progress, practice real industry-level backend development, and build strong fundamentals in Java + Spring.</p>
    `
  },
  "brain-tumor-segmentation": {
    title: "Brain Tumor MRI Segmentation using Keras",
    body: `
      <h3>Project Overview</h3>
      <p>A hands-on comparison of one model from each major Keras application family (35 models total in the original sweep) trained and tested on a Brain Tumor MRI dataset. The goal is to see how each pretrained Keras model behaves for this medical imaging task, compare qualitative and quantitative metrics, and identify which models give the best trade-off between performance and cost.</p>
      <h3>Models Compared</h3>
      <ul>
        <li><b>Xception:</b> Lightweight, good feature extraction.</li>
        <li><b>VGG19:</b> High parameters, slower training.</li>
        <li><b>ResNet Family (50V2, 101V2, 152V2):</b> Balanced depth and strong performance.</li>
        <li><b>InceptionV3 & InceptionResNetV2:</b> Multi-scale feature extraction.</li>
        <li><b>MobileNetV2:</b> Fast and efficient.</li>
        <li><b>DenseNet201:</b> Strong gradient flow.</li>
        <li><b>EfficientNet & ConvNeXt:</b> Modern architectures with excellent accuracy.</li>
      </ul>
      <h3>What I Compared</h3>
      <ul>
        <li>Used a shared helper function for consistent model instantiation.</li>
        <li>Kept training settings consistent for fair comparisons.</li>
        <li>Collected quantitative metrics (accuracy, loss) and qualitative outputs (predicted masks).</li>
      </ul>
      <h3>Dataset Information</h3>
      <p>Dataset: <a href="https://www.kaggle.com/datasets/sartajbhuvaji/brain-tumor-classification-mri" target="_blank">Brain Tumor Classification MRI</a></p>
    `
  },
  "cat-vs-dog-classification": {
    title: "Cat vs Dog Classification using CNN",
    body: `
      <h3>Project Overview</h3>
      <p>Purpose: Build, train and evaluate a Convolutional Neural Network (CNN) that classifies images into two classes: cat and dog. This project demonstrates a typical supervised deep learning workflow (data preparation, model design, training, validation, and inference).</p>
      <h3>Model Architecture</h3>
      <ul>
        <li><b>Layers:</b> Input → Conv2D → ReLU → MaxPooling → Conv2D → ReLU → MaxPooling → Flatten → Dense → Dropout → Dense (output)</li>
        <li><b>Activation:</b> ReLU for hidden layers, Sigmoid for output.</li>
        <li><b>Loss:</b> binary_crossentropy</li>
        <li><b>Optimizer:</b> Adam</li>
      </ul>
      <h3>Training Configuration</h3>
      <ul>
        <li><b>Image size:</b> 128 x 128 (resizable)</li>
        <li><b>Batch size:</b> 32</li>
        <li><b>Epochs:</b> 20–50</li>
        <li><b>Hardware:</b> Google Colab with GPU runtime</li>
      </ul>
      <h3>Evaluation Results &amp; Known Limitation</h3>
      <p>The evaluation figures on the project card are reported exactly as produced. On the evaluation set the model classified 290 of 295 cat images correctly, but predicted every one of the 52 dog images as a cat (dog recall 0%). The ROC AUC is 0.49, which is no better than chance. The evaluation set is also imbalanced (295 cats vs 52 dogs).</p>
      <p>Together these results suggest the model is defaulting to the majority class rather than learning features that separate the two classes. The current version should be read as a learning exercise in the CNN workflow, not as a working classifier.</p>
      <h3>Future Improvements</h3>
      <ul>
        <li>Rebalance training and evaluation data (class weighting or balanced sampling) and report per-class precision and recall.</li>
        <li>Use transfer learning (VGG, ResNet, MobileNet).</li>
        <li>Hyperparameter tuning and larger image sizes.</li>
        <li>Quantization / pruning for deployment on edge devices.</li>
      </ul>
    `
  },
  "tic-tac-toe-game": {
    title: "Tic Tac Toe Game",
    body: `
    <h3>Project Overview</h3>
    <p>Purpose: Develop a simple and interactive Tic Tac Toe game using HTML, CSS, and JavaScript. This project demonstrates core front-end development concepts including DOM manipulation, event handling, and game logic implementation.</p>

    <h3>Game Features</h3>
    <ul>
      <li><b>Mode:</b> Two-player (Player X vs Player O)</li>
      <li><b>Logic:</b> Real-time win detection and draw condition</li>
      <li><b>UI:</b> Clean and responsive interface</li>
      <li><b>Controls:</b> Reset / Restart game functionality</li>
    </ul>

    <h3>Technical Implementation</h3>
    <ul>
      <li><b>Structure:</b> HTML for layout</li>
      <li><b>Styling:</b> CSS for design and responsiveness</li>
      <li><b>Logic:</b> JavaScript for game mechanics</li>
      <li><b>Concepts:</b> DOM manipulation, event listeners, conditional logic</li>
    </ul>

    <h3>Future Improvements</h3>
    <ul>
      <li>Add AI opponent (Single-player mode)</li>
      <li>Score tracking system</li>
      <li>Sound effects and animations</li>
      <li>Mobile UI enhancements</li>
    </ul>
  `
  },
  "space-shooter-game": {
    title: "Space Shooter Game using OpenGL",
    body: `
      <h3>Project Summary</h3>
      <p>A simple, fun space shooter where the player controls a plane, fights waves of enemy planes, and defeats one boss per level. The game has three progressively harder levels. Each level changes background and enemies.</p>
      <h3>Core Features</h3>
      <ul>
        <li><b>Player:</b> Move, fire bullets, limited lives/health.</li>
        <li><b>Enemies:</b> Different types per level with movement patterns.</li>
        <li><b>Bosses:</b> One boss per level with special attacks.</li>
        <li><b>Power-ups:</b> Shield, rapid fire, health restore.</li>
        <li><b>Game Management:</b> Save/Load progress, Leaderboard, Help menu.</li>
      </ul>
      <h3>Finishing Scene</h3>
      <p>After level three, a short cutscene shows the pilot exiting the plane and walking toward a house, marking game completion.</p>
      <h3>Technical Stack</h3>
      <ul>
        <li><b>Language:</b> C++</li>
        <li><b>API:</b> OpenGL</li>
        <li><b>IDE:</b> Code::Blocks</li>
      </ul>
    `
  },
  "presento-ai-assessment": {
    title: "Presento – AI-Powered Multimodal Presentation Skill Assessment",
    body: `
      <h3>Project Overview</h3>
      <p>Presento provides automated, multimodal feedback on students’ presentation skills. It leverages computer vision, speech analysis, and slide evaluation to give learners objective, data-driven insights.</p>
      <h3>Key Features</h3>
      <ul>
        <li><b>Multimodal Feedback:</b> Posture, gestures, voice delivery, and slide quality.</li>
        <li><b>AI Integration:</b> Whisper (speech), BlazePose (posture), CNN and BERT-based models.</li>
        <li><b>Report Generation:</b> Annotated visuals, transcripts, and shareable PDFs.</li>
        <li><b>Dashboards:</b> Progress tracking for students and overview for instructors.</li>
      </ul>
      <h3>SDLC Phases Covered</h3>
      <p>Comprehensive documentation covering Requirement Analysis (PRD), Planning (COCOMO), Design (UML & Figma), and Testing (Acceptance-driven).</p>
      <h3>Future Work</h3>
      <ul>
        <li>Real-time feedback during live presentations.</li>
        <li>Emotion detection & engagement measurement.</li>
        <li>Multilingual support.</li>
      </ul>
    `
  },
  "network-topology-simulation": {
    title: "Network Topology Simulation with Cisco Packet Tracer",
    body: `
      <h3>Project Overview</h3>
      <p>A hands-on demonstration of configuring multi-level network topologies and router-based inter-switch communication using Cisco Packet Tracer.</p>
      <h3>Tasks Included</h3>
      <ul>
        <li><b>Task 1: Multi-Level Network Topology:</b> PC0 to PC5 transmission through Hub, Switches, and Bridge.</li>
        <li><b>Task 2: Router-Based Inter-Switch Communication:</b> Packet routing between two subnets using a router.</li>
      </ul>
      <h3>Key Features</h3>
      <ul>
        <li>Static IP addressing and subnet masks.</li>
        <li>Simulation Mode to see data movement.</li>
        <li>Practical LAN and inter-subnet scenarios.</li>
      </ul>
      <h3>Devices Used</h3>
      <p>PCs, Hub, Switches, Bridge, Router, Copper Straight-Through/Crossover cables.</p>
    `
  },
  "autocad-electrical-diagrams": {
    title: "Electrical Circuit Diagrams Designed in AutoCAD 2007",
    body: `
      <h3>Overview</h3>
      <p>This repository contains four electrical circuit diagrams (1A, 1B, 1C, 1D) created as part of a CAD midterm assignment. Each circuit is meticulously drawn to demonstrate proficiency in AutoCAD for electrical design.</p>
      <h3>Functions and Features</h3>
      <ul>
        <li>Four unique circuits organized in a single .dwg file.</li>
        <li>Accurate electrical schematics using standard symbols.</li>
        <li>Layered design for easy editing and visibility control.</li>
      </ul>
      <h3>Technical Details</h3>
      <ul>
        <li><b>Software:</b> AutoCAD 2007</li>
        <li><b>File Format:</b> .dwg</li>
        <li><b>Compatibility:</b> Accessible for older versions and scalable in newer versions.</li>
      </ul>
    `
  },
  "stopwatch-timer-csharp": {
    title: "Stopwatch Timer using C# WinForms",
    body: `
      <h3>Project Overview</h3>
      <p>A simple and elegant Stopwatch Timer application built using C# and Windows Forms. It provides core stopwatch functionalities with a modern UI and theme customization.</p>
      <h3>Key Features</h3>
      <ul>
        <li>Start, Stop, Pause, and Reset Timer.</li>
        <li>History Log on Reset.</li>
        <li>Dark Mode & Light Mode Toggle.</li>
        <li>Accurate Time Count (Milliseconds to Hours).</li>
      </ul>
      <h3>Technologies Used</h3>
      <ul>
        <li>C# (.NET Framework)</li>
        <li>Windows Forms (WinForms)</li>
        <li>System.Timers</li>
      </ul>
    `
  },
  // "electricity-billing-system-java": {
  //   title: "Electricity Billing System using Java",
  //   body: `
  //     <h3>Project Overview</h3>
  //     <p>A Java-based desktop application designed to automate and streamline electricity billing operations. It helps utility companies manage customer data, calculate bills, process payments, and generate details.</p>
  //     <h3>Key Features</h3>
  //     <ul>
  //       <li>Customer registration and login.</li>
  //       <li>Meter details management.</li>
  //       <li>Automatic bill calculation.</li>
  //       <li>Payment gateway integration (Bkash, Bank).</li>
  //       <li>Admin dashboard and billing overview.</li>
  //     </ul>
  //     <h3>Modules / Classes</h3>
  //     <p>Includes modules for Bank, BillDetails, Bkash, CalculateBill, CustomerDetails, MeterInfo, and more.</p>
  //     <h3>Technologies Used</h3>
  //     <ul>
  //       <li>Java (Swing for GUI)</li>
  //       <li>File I/O (Text file-based storage)</li>
  //       <li>OOP Concepts</li>
  //     </ul>
  //   `
  // },
  "boi-jatra-bookstore-java": {
    title: "Boi Jatra – Bookstore Management System (Java)",
    body: `
      <h3>Project Overview</h3>
      <p>Boi Jatra is a Java-based bookstore application that simulates a virtual book purchasing system. The system uses text files instead of a database to store all information.</p>
      <h3>Key Features</h3>
      <ul>
        <li><b>Admin Panel:</b> Manage users, books, and order data.</li>
        <li><b>User Panel:</b> Browse categories, cart functionality, and checkout.</li>
        <li><b>Payment Integration:</b> Bkash or Bank transfer simulation.</li>
      </ul>
      <h3>Technologies Used</h3>
      <ul>
        <li>Java (Swing for GUI)</li>
        <li>File I/O (Text file-based storage)</li>
        <li>OOP Concepts</li>
      </ul>
    `
  },
  "trigram-language-model-story-generation": {
    title: "Trigram Language Model with Story Generation",
    body: `
      <h3>About This Repository</h3>
      <p>This repository contains my hands-on implementation of a trigram-based language model built from scratch as part of my NLP learning journey. The project focuses on understanding how statistical language models work without using any built-in n-gram libraries.</p>

      <h3>What’s Included</h3>
      <ul>
        <li><b>Text Preprocessing:</b> Lowercasing, punctuation removal, and tokenization.</li>
        <li><b>Trigram Language Model:</b> Word sequence probability using frequency counts.</li>
        <li><b>Laplace Smoothing:</b> Add-1 smoothing to handle unseen word sequences.</li>
        <li><b>Text Generation:</b> Greedy-based 30-word story generation from a seed input.</li>
        <li><b>Perplexity Evaluation:</b> Measuring model performance.</li>
        <li><b>Interpolation (Bonus):</b> Combining unigram, bigram, and trigram probabilities.</li>
      </ul>
      <h3>Skills Gained</h3>
      <ul>
        <li>Natural Language Processing (NLP)</li>
        <li>Statistical Language Modeling</li>
        <li>Probability & Smoothing Techniques</li>
        <li>Model Evaluation (Perplexity)</li>
        <li>Python-based NLP Implementation</li>
      </ul>
      <h3>Purpose of This Repository</h3>
      <p>Track my NLP learning progress, build strong fundamentals in language modeling, and gain practical experience in implementing core NLP concepts from scratch.</p>
    `
  },
  "docx-to-excel-generator": {
    title: "Automatic Excel Sheet Generator from DOCX Book Data",
    body: `
    <h3>About This Repository</h3>
    <p>This repository contains a Python-based automation tool that extracts structured information from a Bangla .docx book file and converts it into organized Excel files. The system detects chapters, bold sub-sections, and numbered hadith entries without manual effort.</p>

    <h3>What’s Included</h3>
    <ul>
      <li><b>Chapter Extraction:</b> Automatically identifies all "অধ্যায়" sections.</li>
      <li><b>Sub-section Detection:</b> Detects bold text blocks with proper formatting.</li>
      <li><b>Hadith Extraction:</b> Extracts numbered entries like [১], [২], etc.</li>
      <li><b>Data Cleaning:</b> Removes blank lines and unnecessary spaces.</li>
      <li><b>Excel Generation:</b> Creates three structured .xlsx files with IDs.</li>
    </ul>

    <h3>Skills Gained</h3>
    <ul>
      <li>Python Programming</li>
      <li>Text Processing & Pattern Recognition</li>
      <li>Data Extraction from Documents</li>
      <li>Data Cleaning & Structuring</li>
      <li>Automation with Pandas & python-docx</li>
    </ul>

    <h3>Real-Life Use Cases & Impact</h3>
    <ul>
      <li>Convert books into structured datasets for research</li>
      <li>Build searchable databases (e.g., hadith collections)</li>
      <li>Reduce manual data entry time and errors</li>
      <li>Prepare clean data for NLP and machine learning tasks</li>
      <li>Useful for digital libraries and content management systems</li>
    </ul>

    <h3>Purpose of This Repository</h3>
    <p>The main purpose of this project is to automate repetitive document-to-Excel tasks, improve efficiency, and make unstructured text data easy to use for analysis, applications, and research.</p>
  `
  },
  "ftp-media-content-portal": {
    title: "FTP Media Content Portal",
    body: `
      <h3>Overview</h3>
      <p>A full-stack PHP web application that works as an FTP-style media portal for an ISP. The ISP stores movies, music, software, eBooks and other files; subscribers (Members) can browse, search, filter and download them without creating an account.</p>
      <h3>Objective</h3>
      <p>Give an ISP one place to publish and manage downloadable media, with separate permissions for the people who run it and an easy, login-free experience for subscribers.</p>
      <h3>Roles</h3>
      <ul>
        <li><b>Admin:</b> dashboard with live counts, add/remove Moderators, upload or delete any content, manage all requests.</li>
        <li><b>Moderator:</b> upload content, delete own uploads, review requests and mark them fulfilled or rejected.</li>
        <li><b>Member (no login):</b> browse by category and sub-category, live search, download, and submit content requests.</li>
      </ul>
      <h3>Main Features</h3>
      <ul>
        <li>AJAX live search with a 350&nbsp;ms debounce and AJAX request updates without page reloads.</li>
        <li>Files are streamed by PHP so the stored path is never exposed; a download counter increments per real download.</li>
        <li>JSON endpoints in <code>api/</code> for categories, search, moderator list and request handling.</li>
      </ul>
      <h3>Security</h3>
      <ul>
        <li>Prepared statements for every query, <code>htmlspecialchars()</code> on output and a CSRF token on every form.</li>
        <li>bcrypt password hashing and a &ldquo;Remember Me&rdquo; token stored only as a SHA-256 hash.</li>
        <li>Upload checks with <code>finfo</code> MIME detection, an extension whitelist and a 100&nbsp;MB limit.</li>
      </ul>
      <h3>Architecture</h3>
      <p>Procedural PHP MVC without a framework: <code>views/</code> &rarr; <code>controllers/</code> &rarr; <code>models/</code> on MySQL/MariaDB, with plain JavaScript (XMLHttpRequest) on the front end.</p>
      <h3>Team</h3>
      <p>Built as a four-student group assignment for the Web Technologies course (CSE 4101, Spring 2025&ndash;2026); each student implemented one module (authentication, admin, moderator, member area).</p>
    `
  },
  "amusement-park-management": {
    title: "Amusement Park Management (C# WinForms)",
    body: `
      <h3>Overview</h3>
      <p>A Windows Forms desktop application for running an amusement park's day-to-day records, connected to a SQL Server database through ADO.NET.</p>
      <h3>Main Features</h3>
      <ul>
        <li><b>Customers:</b> new-customer registration and login before ordering.</li>
        <li><b>Rides:</b> add rides (name, id, price, availability) and list them in a data grid.</li>
        <li><b>Tickets:</b> pick rides from the catalogue and place an order.</li>
        <li><b>Picnic booking:</b> submit reservations and review submitted bookings.</li>
        <li><b>Staff:</b> staff login and an employee list where records can be added and viewed.</li>
      </ul>
      <h3>Implementation</h3>
      <ul>
        <li>One form per workflow (home, rides, tickets, picnic, employees) navigated from a main menu.</li>
        <li><code>SqlConnection</code> / <code>SqlCommand</code> data access with parameterised inserts for ride records.</li>
        <li>Input checks for missing fields with message-box feedback.</li>
      </ul>
      <h3>Technology Stack</h3>
      <ul>
        <li>C# on .NET Framework 4.7.2</li>
        <li>Windows Forms</li>
        <li>Microsoft SQL Server (Express)</li>
      </ul>
    `
  },
  "robot-mascot-studio": {
    title: "Robot Mascot Studio",
    body: `
      <h3>Overview</h3>
      <p>An original, stylised robot character built as a real, editable 3D asset. Geometry, materials, rig and animation are all generated procedurally from a single Python script inside Blender, which saves an editable <code>.blend</code> source and a web-ready <code>.glb</code>.</p>
      <h3>What It Includes</h3>
      <ul>
        <li>Editable Blender source with 140 named parts and 13 PBR materials (no image textures).</li>
        <li>41-bone rig with four animation clips: Idle, Wave, Explain and Point.</li>
        <li>Three morph targets for facial expressions (Happy, Talk, Flat).</li>
        <li>A 2.97&nbsp;MB GLB that passes the glTF Validator with 0 errors.</li>
      </ul>
      <h3>Studio Viewer</h3>
      <ul>
        <li>Three.js viewer with 360&deg; orbit, clamped zoom, and Motion, Face and View controls.</li>
        <li>Asset-details panel with live stats read from the loaded GLB.</li>
        <li>Responsive from 390&nbsp;px phones to 1440&nbsp;px desktops, with keyboard controls and reduced-motion support.</li>
        <li>Works offline: Three.js r170 is vendored, with no CDN dependency.</li>
      </ul>
      <h3>Technology Stack</h3>
      <ul>
        <li>Blender 4.5 LTS (Python <code>bpy</code>), Cycles renders</li>
        <li>Three.js, glTF 2.0 / GLB</li>
        <li>Node.js tooling with Puppeteer browser QA</li>
      </ul>
    `
  },
  "global-population-analysis-r": {
    title: "Global Population Growth & Pressure Analysis in R",
    body: `
      <h3>Overview</h3>
      <p>A complete R data-science workflow on Worldometer's population table for 234 countries and territories: population, yearly change, density, fertility rate, median age, urban share and world share.</p>
      <h3>Objectives</h3>
      <ul>
        <li>Predict annual population growth from demographic and spatial features.</li>
        <li>Classify each country's population pressure as Low, Moderate or High.</li>
      </ul>
      <h3>Workflow</h3>
      <ul>
        <li><b>Scraping:</b> <code>Scraping.R</code> extracts the country table and saves a CSV.</li>
        <li><b>Cleaning:</b> missing values, duplicates, numeric conversion and winsorised outliers.</li>
        <li><b>Feature engineering:</b> Dependency Pressure Index, Urban Stress Index and log-scaled density and population.</li>
        <li><b>Pressure score:</b> a weighted composite (CPPS) used to label Low / Moderate / High.</li>
        <li><b>Models:</b> Linear Regression, Decision Tree, Random Forest and optional XGBoost for growth; Logistic Regression, Decision Tree, Random Forest, SVM (RBF) and optional XGBoost for pressure class.</li>
        <li><b>Evaluation:</b> MAE, MSE, RMSE, R&sup2; and CV-R&sup2;; accuracy, precision, recall, F1 and CV accuracy.</li>
      </ul>
      <h3>Outputs</h3>
      <p>Twelve figures and a cleaned, labelled dataset saved in <code>project_outputs_R/</code>.</p>
      <h3>Technology Stack</h3>
      <p>R with tidyverse, caret, randomForest, rpart, e1071 and xgboost (optional); rvest for scraping.</p>
    `
  },
  "news-presenter-portfolio": {
    title: "News Presenter Portfolio Website",
    body: `
      <h3>Overview</h3>
      <p>A single-page portfolio website for a news presenter and broadcast journalist, styled like a broadcast lower-third with an &ldquo;On Air&rdquo; hero and a scrolling news ticker.</p>
      <h3>Main Features</h3>
      <ul>
        <li>Sections for About, Programs, Experience, Skills, Achievements, Training, Gallery and Contact.</li>
        <li>All content lives in one data file (<code>js/data.js</code>) and is rendered by <code>js/render.js</code>, so updates need no HTML edits.</li>
        <li>Light and dark themes, a custom cursor and resume view / download.</li>
      </ul>
      <h3>Implementation</h3>
      <p>Vanilla HTML, CSS and JavaScript with no framework. Styles are split into base, layout, components, sections, theme and responsive layers. Deployed on Vercel.</p>
    `
  },
  "python-mini-projects": {
    title: "Python Mini Projects & Games",
    body: `
      <h3>Overview</h3>
      <p>A collection of beginner-to-intermediate Python programs that practise loops, conditionals, functions, string handling and file storage, plus a few small games and apps kept in their own repositories.</p>
      <h3>The Ten Mini Projects</h3>
      <ul>
        <li><b>Number Guessing Game:</b> three difficulty levels, hints, scoring and statistics.</li>
        <li><b>To-Do List:</b> JSON file storage and priority levels.</li>
        <li><b>Calculator:</b> multiple operations, history and continuous mode.</li>
        <li><b>Palindrome Checker</b> and <b>Fibonacci Generator</b> (with memoisation).</li>
        <li><b>Countdown Timer:</b> presets and progress bars.</li>
        <li><b>Password Generator:</b> strength checker and batch mode.</li>
        <li><b>Email Slicer:</b> regex validation and provider detection.</li>
        <li><b>Rock Paper Scissors</b> and a multi-category <b>Quiz Game</b>.</li>
      </ul>
      <h3>Related Games &amp; Apps</h3>
      <ul>
        <li><b>Treasure Island:</b> a branching text adventure with multiple endings and input validation.</li>
        <li><b>Pizza Deliveries:</b> an order system that prices size and toppings.</li>
        <li><b>Love Calculator:</b> a light-hearted name-based score using string operations.</li>
        <li><b>Ghost Prank:</b> a full-screen Pygame jump scare with sound.</li>
      </ul>
    `
  },
  "cpp-dsa-labs": {
    title: "C++ Data Structures & Algorithms Labs",
    body: `
      <h3>Overview</h3>
      <p>A set of C++ lab programs for core data-structure and algorithm topics. Most read their input from text files so the same program can be run on different data.</p>
      <h3>What&rsquo;s Included</h3>
      <ul>
        <li><b>Graph Algorithms:</b> directed and undirected graphs with adjacency lists, plus in-degree, out-degree and degree calculation.</li>
        <li><b>Adjacency Matrix:</b> directed and undirected graphs built from a file and printed as a matrix.</li>
        <li><b>Weighted Graphs:</b> weighted adjacency matrices that use INF (99999) for missing edges.</li>
        <li><b>Sorting Benchmark:</b> random data generation, insertion sort and a merge routine timed with <code>std::chrono</code>.</li>
        <li><b>Linear Search Data Processor:</b> generates 100,000 random integers, writes and reads them from a file, then reports every match.</li>
        <li><b>Matrix Operations:</b> 3&times;3 addition, transpose and multiplication.</li>
        <li><b>Expression Validator:</b> checks arithmetic assignments and unary expressions such as <code>++X</code> against custom rules.</li>
      </ul>
      <h3>Concepts</h3>
      <p>Graph representation, STL containers, file I/O, time complexity and string parsing in C++.</p>
    `
  },
  "meal-expense-tracker": {
    title: "Meal & Expense Tracker",
    body: `
      <h3>Overview</h3>
      <p>A monthly Excel workbook used by a shared house to record grocery spending (&ldquo;bazar&rdquo;) and meal counts and to settle balances at the end of the month.</p>
      <h3>How It Works</h3>
      <ul>
        <li>Each member enters daily grocery spending in taka and daily meal counts.</li>
        <li>The sheet totals each member's contribution and meals, then the month's totals.</li>
        <li><b>Meal Rate</b> = Total Bazar &divide; Total Meal.</li>
        <li><b>Amount Eaten</b> = member's meals &times; Meal Rate, rounded up to whole taka.</li>
        <li><b>Due / Rest</b> = contribution &minus; amount eaten: positive means the member receives money, negative means they pay.</li>
      </ul>
      <h3>Design</h3>
      <p>One sheet per month, with layouts for both four- and five-member months and bilingual (Bengali / English) labels.</p>
    `
  }
};

/* ── Project detail modal controller ──────────────────────────
   One renderer (renderDetails) feeds two presentations:
     • open(key)    – the normal, user-triggered dialog: moves focus
                      to Close, Escape / backdrop / buttons close it
                      and focus returns to the card.
     • preview(key) – a passive, visual-only state used by the Other
                      Projects discovery demo: same content, but the
                      backdrop stays aria-hidden + inert, focus never
                      moves, and nothing is restored on close.
   A real open() always wins over a running preview.
   Public surface: window.ProjectDetailsModal                     */
function initProjectModal() {
  if (typeof document === "undefined") {
    return;
  }
  if (typeof projectDetails === "undefined") {
    return;
  }
  var backdrop = document.getElementById("project-modal-backdrop");
  var titleEl = document.getElementById("project-modal-title");
  var bodyEl = document.getElementById("project-modal-body");
  var closeBtn = document.getElementById("project-modal-close-btn");
  var closeIconBtn = backdrop ? backdrop.querySelector(".project-modal-close") : null;
  if (!backdrop || !titleEl || !bodyEl || !closeBtn || !closeIconBtn) {
    return;
  }
  var panel = backdrop.querySelector(".project-modal");

  var lastFocused = null;
  var previewing = false;

  function emit(name, detail) {
    try {
      document.dispatchEvent(new CustomEvent(name, { detail: detail }));
    } catch (e) { /* very old browsers: events are optional */ }
  }

  function hasDetails(key) {
    return !!(key && Object.prototype.hasOwnProperty.call(projectDetails, key) && projectDetails[key]);
  }

  /* Repository / live / related links come from portfolioData.projects
     (the card's own record), so each URL has exactly one source. */
  function projectRecord(key) {
    if (typeof portfolioData === "undefined" || !portfolioData || !Array.isArray(portfolioData.projects)) {
      return null;
    }
    for (var i = 0; i < portfolioData.projects.length; i++) {
      if (portfolioData.projects[i] && portfolioData.projects[i].key === key) return portfolioData.projects[i];
    }
    return null;
  }

  function linkItem(href, label, primary) {
    var a = document.createElement("a");
    a.className = "pd-link" + (primary ? " pd-link--primary" : "");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    var text = document.createElement("span");
    text.textContent = label;
    var icon = document.createElement("span");
    icon.className = "pd-link-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "↗";
    var sr = document.createElement("span");
    sr.className = "visually-hidden";
    sr.textContent = " (opens in a new tab)";
    a.appendChild(text);
    a.appendChild(icon);
    a.appendChild(sr);
    return a;
  }

  function appendLinks(key) {
    var rec = projectRecord(key);
    if (!rec) return;
    var related = Array.isArray(rec.relatedRepos) ? rec.relatedRepos.filter(function (r) { return r && r.url; }) : [];
    if (!rec.repoUrl && !rec.liveLink && !related.length) return;
    var section = document.createElement("section");
    section.className = "pd-links";
    var h = document.createElement("h3");
    h.textContent = "Links";
    section.appendChild(h);
    var row = document.createElement("div");
    row.className = "pd-link-row";
    if (rec.repoUrl) row.appendChild(linkItem(rec.repoUrl, "GitHub repository", true));
    if (rec.liveLink) row.appendChild(linkItem(rec.liveLink, "Live demo", false));
    section.appendChild(row);
    if (related.length) {
      var h4 = document.createElement("h4");
      h4.className = "pd-related-title";
      h4.textContent = "Related repositories";
      section.appendChild(h4);
      var ul = document.createElement("ul");
      ul.className = "pd-related";
      related.forEach(function (r) {
        var li = document.createElement("li");
        li.appendChild(linkItem(r.url, r.title || r.url, false));
        ul.appendChild(li);
      });
      section.appendChild(ul);
    }
    bodyEl.appendChild(section);
  }

  function renderDetails(key) {
    if (!hasDetails(key)) {
      return false;
    }
    var data = projectDetails[key];
    titleEl.textContent = data.title || "";
    bodyEl.innerHTML = data.body || "";
    appendLinks(key);
    bodyEl.scrollTop = 0;
    if (panel) panel.scrollTop = 0;
    return true;
  }

  function setInert(on) {
    if (on) {
      backdrop.setAttribute("inert", "");
    } else {
      backdrop.removeAttribute("inert");
    }
    if ("inert" in backdrop) {
      backdrop.inert = !!on;
    }
  }

  /* Leave preview presentation without touching focus. */
  function clearPreviewState() {
    previewing = false;
    backdrop.classList.remove("is-preview");
    setInert(false);
  }

  function openModal(key) {
    var fromPreview = previewing;
    if (!hasDetails(key)) {
      return false;
    }
    if (fromPreview) {
      clearPreviewState();
      /* Tell the demo first so it can stop its animations before
         the real dialog takes over the same element. */
      emit("projectmodal:previewinterrupted", { key: key });
    }
    renderDetails(key);
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
    lastFocused = document.activeElement;
    closeIconBtn.focus();
    emit("projectmodal:open", { key: key });
    return true;
  }

  function closeModal() {
    if (previewing) {
      endPreview();
      return;
    }
    if (!backdrop.classList.contains("open")) {
      return;
    }
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
    bodyEl.innerHTML = "";
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
    lastFocused = null;
    emit("projectmodal:close", {});
  }

  /* Returns the panel element on success so the caller can animate
     it, or null when a real dialog is already open / no data.     */
  function preview(key) {
    if (backdrop.classList.contains("open") && !previewing) {
      return null;
    }
    if (!renderDetails(key)) {
      return null;
    }
    previewing = true;
    backdrop.classList.add("open", "is-preview");
    backdrop.setAttribute("aria-hidden", "true");
    setInert(true);
    return panel || backdrop;
  }

  function endPreview() {
    if (!previewing) {
      return false;
    }
    clearPreviewState();
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
    bodyEl.innerHTML = "";
    titleEl.textContent = "";
    return true;
  }

  closeBtn.addEventListener("click", function () {
    closeModal();
  });

  closeIconBtn.addEventListener("click", function () {
    closeModal();
  });

  backdrop.addEventListener("click", function (event) {
    if (event.target === backdrop && !previewing) {
      closeModal();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && backdrop.classList.contains("open") && !previewing) {
      closeModal();
    }
  });

  var projectCards = document.querySelectorAll("#projects .cards-grid .card");
  projectCards.forEach(function (card) {
    var key = card.getAttribute("data-project-key");
    if (!key) {
      return;
    }
    card.addEventListener("click", function (event) {
      /* Repository / live links and in-card buttons keep their own job. */
      var control = event.target.closest("a, button");
      if (control && card.contains(control)) {
        return;
      }
      event.preventDefault();
      openModal(key);
    });
    card.addEventListener("keydown", function (event) {
      /* Only the card itself: Enter on a focused repo link must follow the link. */
      if (event.target !== card) {
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openModal(key);
      }
    });
    if (!card.hasAttribute("tabindex")) {
      card.setAttribute("tabindex", "0");
    }
    if (!card.hasAttribute("role")) {
      card.setAttribute("role", "button");
    }
    var titleNode = card.querySelector(".card-title");
    if (titleNode && !card.hasAttribute("aria-label")) {
      card.setAttribute("aria-label", "View details for " + titleNode.textContent.trim());
    }
  });

  window.ProjectDetailsModal = {
    has: hasDetails,
    open: openModal,
    close: closeModal,
    preview: preview,
    endPreview: endPreview,
    isOpen: function () { return backdrop.classList.contains("open"); },
    isPreviewing: function () { return previewing; },
    panel: panel || backdrop
  };
  emit("projectmodal:ready", {});
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initProjectModal);
  } else {
    initProjectModal();
  }
}
