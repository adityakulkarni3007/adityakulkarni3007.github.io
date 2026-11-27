/* =====================================================================
   CONTENT FILE — edit everything here; no need to touch HTML or CSS.

   HOW TO ADD A PUBLICATION (30 seconds):
   1. Copy any block inside `publications` and paste it at the top.
   2. Set `type` to exactly one of:
        "journal" | "conference" | "abstract"
   3. Fill `year`, `authors`, `title`, `venue`.
      Author names "Aditya V. Kulkarni" / "Aditya V. Kulkarni*" are bolded automatically.
   4. Optional links: paste a URL into `paper`, `code`, `poster`.
      Empty "" = the link chip stays hidden.
   Filter tab counts update automatically.

   HOW TO ADD AN AWARD:  add { year, text } to `awards`.
   HOW TO ADD A ROLE:    add { dates, location, title, company, bullets: [...] } to `experience`.

   All text below is verbatim from Aditya_Resume_PhD_Apps.pdf (typos intentional).
   ===================================================================== */

window.SITE_DATA = {
  profile: {
    name: "Aditya Kulkarni",
    title: "Staff Software Engineer — St. Jude Children’s Research Hospital",
    photo: "assets/profile.jpg",
    links: [
      { label: "Email", url: "mailto:adityakullkarni@gmail.com" },
      { label: "GitHub", url: "https://github.com/adityakulkarni3007" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/aditya-kulkarni" },
      { label: "Google Scholar", url: "https://scholar.google.com/citations?hl=en&user=tJQ2uNwAAAAJ" },
      { label: "Download CV", url: "assets/Aditya_Resume_PhD_Apps.pdf" }
    ]
  },

  publicationTypes: [
    { key: "journal", label: "Journal Publications" },
    { key: "conference", label: "Conference Publications" },
    { key: "abstract", label: "Scientific Abstracts and Presentations" }
  ],

  publications: [
    // ---------- Journal Publications ----------
    {
      type: "journal", year: "2026",
      authors: "Aditya V. Kulkarni, John R. Zech and Paul Yi.",
      title: "Sharpness matters: Rethinking the impact of image resolution on X-Ray classification.",
      venue: "Scientific Reports, 2026.",
      paper: "https://doi.org/10.1038/s41598-026-49129-3", code: "https://github.com/YiLab-SJ/sharpness-matters", poster: ""
    },
    {
      type: "journal", year: "2026",
      authors: "Preetham Bachina, Aditya V. Kulkarni, Ammar Latheef, & Pual H. Yi.",
      title: "Detection of Artificial Intelligence-Generated “Deepfake” Chest Radiographs.",
      venue: "Radiology, Research Letter, 2026. [Accepted for publication]",
      paper: "", code: "https://github.com/YiLab-SJ/Real_vs_Synthetic_CXR_Detection", poster: ""
    },
    {
      type: "journal", year: "2026",
      authors: "Ammar Latheef*, Vidith Phillips*, Aditya V. Kulkarni, Changhyun Park, Pritam Mukherjee, & Pual H. Yi.",
      title: "Physician involvement and research quality in chest X-ray foundation models.",
      venue: "npj Digital Medicine, Brief Communication, 2026.",
      paper: "https://doi.org/10.1038/s41746-026-03205-0", code: "", poster: ""
    },
    {
      type: "journal", year: "2026",
      authors: "Vidith Phillips, Ammar Latheef, Suryadipto Sarkar, Aditya V. Kulkarni, Pritam Mukherjee, and Paul H. Yi.",
      title: "Increasing use of large language models for scholarly writing in radiology.",
      venue: "American Journal of Roentgenology, 2026.",
      paper: "https://doi.org/10.2214/AJR.25.34273", code: "", poster: ""
    },
    {
      type: "journal", year: "2025",
      authors: "Benjamin D. Killeen*, Bohua Wan*, Aditya V. Kulkarni, Nathan Drenkow, Michael Oberst, Paul H. Yi, and Mathias Unberath.",
      title: "Towards virtual clinical trials of radiology AI with conditional generative modeling.",
      venue: "arXiv preprint, 2025.",
      paper: "https://arxiv.org/abs/2502.09688", code: "", poster: ""
    },

    // ---------- Conference Publications ----------
    {
      type: "conference", year: "2026",
      authors: "Aditya V. Kulkarni, Dharmam Savani, Ammar Ahmed Pallikonda Latheef, Pritam Mukherjee, Jacob M. Luber, and Paul Yi.",
      title: "Downstream effects of translation scale with language difficulty.",
      venue: "DATA-FM Workshop at ICLR, Poster Presentation, 2026.",
      paper: "https://openreview.net/forum?id=O8ARM1lflQ", code: "", poster: ""
    },
    {
      type: "conference", year: "2025",
      authors: "Aditya V. Kulkarni*, Roger D. Soberanis-Mukul*, Alex Pinsk, Brittany-Lee Smith, Ashlynn Cobb, Alex Pacl, Pranay Marlecha, Jaiprakash Gurav, Rashmi Sachan, Therese Canares, and Mathias Unberath.",
      title: "Evaluating strategic sampling of conditional diffusion model-based data augmentation.",
      venue: "In Medical Imaging with Deep Learning (MIDL) – Short Papers, Poster Presentation, 2025.",
      paper: "https://openreview.net/forum?id=bCoOmEAduj", code: "", poster: ""
    },
    {
      type: "conference", year: "2022",
      authors: "Aditya V. Kulkarni and C. S. Asha.",
      title: "Comparative study of deep learning approaches for classification of flares in images.",
      venue: "In Advances in Distributed Computing and Machine Learning, pages 283–293, Singapore, Oral Presentation, 2022. Springer Nature Singapore.",
      paper: "https://doi.org/10.1007/978-981-19-1018-0_24", code: "", poster: ""
    },

    // ---------- Scientific Abstracts and Presentations ----------
    {
      type: "abstract", year: "2026",
      authors: "Aditya V. Kulkarni, Khushang Zaveri, Dharmam Savani, Ammar Latheef, Pritam Mukherjee, Jeremias Sulam, and Paul Yi.",
      title: "Data hygiene at scale: A contrastive learning framework for auditing data provenance and overlap.",
      venue: "In Annual Meeting of the Society of Imaging Informatics in Medicine, Pittsburgh, PA, 2026. Oral Presentation",
      paper: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13638869/", code: "", poster: ""
    },
    {
      type: "abstract", year: "2025",
      authors: "Aditya V. Kulkarni and Paul Yi.",
      title: "Sharpness matters: Rethinking the impact of image resolution on medical image classification.",
      venue: "In Annual Meeting of the Society of Imaging Informatics in Medicine, Portland, OR, 2025. Oral Presentation.",
      paper: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12443643/", code: "", poster: ""
    },
    {
      type: "abstract", year: "2025",
      authors: "Aditya V. Kulkarni, Dharmam Savani, and Paul Yi.",
      title: "Unclogging the CPU pipes: A persistent caching pipeline to speed up deep learning workflows in radiology.",
      venue: "In Conference on Artificial Intelligence in Medical Imaging, Irvine, CA, 2025. Poster Presentation.",
      paper: "https://siim.org/wp-content/uploads/2025/08/Unclogging-the-CPU-Pipes_Kulkarni.pdf", code: "", poster: ""
    }
  ],

  awards: [
    {
      year: "2025",
      text: "Recipient of the Helen and Paul Chang Foundation New Investigator Travel Award awarded by the Society of Imaging Informatics in Medicine, 2025."
    },
    {
      year: "2026",
      text: "Data hygiene at scale: A contrastive learning framework for auditing data provenance and overlap. In Annual Meeting of the Society of Imaging Informatics in Medicine, Pittsburgh, PA, 2026. Oral Presentation, Best Scientific Paper, Honorable Mention."
    },
    {
      year: "2025",
      text: "Unclogging the CPU pipes: A persistent caching pipeline to speed up deep learning workflows in radiology. Recipient of the Bronze Poster Award at Knowledge in Data Science Symposium (KIDS25), St. Jude Children’s Research Hospital, 2025."
    }
  ],

  experience: [
    {
      dates: "Nov 2024 – Present", location: "Memphis, TN",
      title: "Software Developer 2", company: "St. Jude Children’s Research Hospital",
      bullets: [
        "Led the design and execution of multiple machine learning initiatives in medical imaging, spanning generative modeling, diagnostic analysis, and LLM-based applications, with an emphasis on reusable and scalable research software systems.",
        "Translated scientific research needs into production-quality software components, including reusable data ingestion pipelines, distributed training workflows, and infrastructure for clinical AI research.",
        "Mentored and supervised two graduate-level interns, providing technical guidance on project scoping, implementation, and delivery of research outcomes.",
        "Contributed to scientific communication through writing research manuscripts, 5 poster and 2 oral presentations, and assisted in writing grants for machine learning projects in medical imaging.",
        "Architected and implemented a modular data caching system that improved data loading throughput by up to 25× and accelerated experiment iteration for large-scale imaging workflows.",
        "Coordinated lab-wide computational infrastructure efforts for new cluster procurement, working across vendors and institutional information systems teams to support deployment of the first GH200 compute systems at St. Jude.",
        "Established standardized onboarding documentation and technical guides for interns and staff, improving how new lab members adopted shared infrastructure, software tools, and machine learning workflows."
      ]
    },
    {
      dates: "June 2024 – Nov 2024", location: "Baltimore, MD",
      title: "Computer Vision/Machine Learning Engineer", company: "CureveAssure Inc.",
      bullets: [
        "Led development of an end-to-end gait event detection system using pose estimation and rule-based post-processing, translating biomechanical requirements into an actionable software pipeline.",
        "Designed a monocular 3D pose estimation workflow combining camera geometry with 2D deep learning pose outputs to support downstream movement analysis.",
        "Deployed a containerized inference system on AWS EC2 as an MVP for early adopters, enabling product validation and supporting early-stage investor and customer engagement."
      ]
    },
    {
      dates: "Sep 2022 – May 2024", location: "Baltimore, MD",
      title: "Graduate Research Assistant", company: "ARCADE Lab, Johns Hopkins University",
      bullets: [
        "Co-authored peer-reviewed work on evaluating generative AI for clinical imaging applications, with a focus on data augmentation, synthetic data quality, and clinically meaningful model evaluation.",
        "Developed latent diffusion model training pipelines for several modalities: hand-held smartphone captured throat images, chest X-rays and full body CT volumes.",
        "Studied how synthetic data diversity, minority sampling, and generative modeling choices affect downstream classification performance in data-constrained clinical settings.",
        "Designed novel modeling components for anatomically realistic 3D medical image generation, including patch-based training strategies and custom loss functions for full-body CT synthesis."
      ]
    },
    {
      dates: "Jan 2022 – May 2022", location: "Bengaluru, India",
      title: "Research Intern", company: "Invento Robotics",
      bullets: [
        "Developed and deployed navigation systems for indoor mobile robots to real-world client sites. Features of the software stack included auto-docking, recovery behaviors, and path planning improvements.",
        "Investigated and resolved issues in live client deployments, helping improve robustness and field performance."
      ]
    },
    {
      dates: "Sept 2021 – Dec 2021", location: "Remote",
      title: "AI/Computer Vision Intern", company: "OSVIPL",
      bullets: [
        "Designed a proof-of-concept demo for a virtual try-on clothing application. Implemented a ControlGAN for classifier-guided latent space manipulation of StyleGAN2.",
        "Built an object detection, tracking, and sorting pipeline using DeepStream and TensorRT on Jetson Nano for edge deployment."
      ]
    },
    {
      dates: "Jun 2021 – Aug 2021", location: "Bengaluru, India",
      title: "Computer Vision Intern", company: "Senso Vision Systems",
      bullets: [
        "Designed and implemented computer vision solutions for industrial inspection use cases, including surface defect detection, thread defect detection, radial crack detection, OCR, and dimension measurement."
      ]
    }
  ],

  /* ---------------------------------------------------------------------
     HERO GRAPH EQUATIONS — NOT from the resume PDF (decorative, safe to edit).
     Each entry is one equation "written" over the animated graph surface.
       id   : which surface shape to morph into (must exist in SURFACES in js/hero.js)
       text : the equation as shown
       ref  : short tag for the paper/topic it relates to
     These are the standard equations behind each paper's method/topic; replace `text`
     with the exact equation from the paper if you prefer.
     --------------------------------------------------------------------- */
  heroEquations: [
    { id: "gauss", text: "H(f) = exp( −2π²σ²‖f‖² )", ref: "Sharpness matters" },
    { id: "logistic", text: "p(y=1 | x) = 1 / ( 1 + e^−(wᵀx + b) )", ref: "Deepfake Chest Radiographs" },
    { id: "nce", text: "ℒ = −log [ e^(s⁺/τ) / ( e^(s⁺/τ) + Σ e^(s⁻/τ) ) ]", ref: "Data hygiene at scale" },
    { id: "diffusion", text: "q(xₜ | x₀) = 𝒩( √ᾱₜ x₀, (1 − ᾱₜ) I )", ref: "Conditional diffusion augmentation" },
    { id: "amdahl", text: "S = 1 / ( (1 − p) + p / s )", ref: "Unclogging the CPU pipes" }
  ]
};