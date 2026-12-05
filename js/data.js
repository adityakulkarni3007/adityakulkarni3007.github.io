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
   HOW TO ADD A ROLE:    add { dates, location, title, company, summary: "" } to `experience`.
   HOW TO EDIT ABOUT ME: edit the paragraphs in `about`.
   HOW TO EDIT EDUCATION: modify items in `education`.
   HOW TO EDIT FUN / GALLERY: edit `paragraphs`, `fun.instagram`, and `src: "assets/gallery/..."` in `fun.gallery`.
   Optional gallery fields: `ratio: "3 / 2"` sets the photo window shape, and `position: "65% center"` shifts the crop.

   All text below is verbatim from Aditya_Resume_PhD_Apps.pdf (typos intentional).
   ===================================================================== */

window.SITE_DATA = {
  profile: {
    name: "Aditya Kulkarni",
    title: "Staff Software Engineer (ML Research), St. Jude Children’s Research Hospital",
    photo: "assets/profile.jpg",
    focus: "Trustworthy and Reliable AI",
    links: [
      { label: "Email", url: "mailto:adityakullkarni@gmail.com" },
      { label: "Google Scholar", url: "https://scholar.google.com/citations?hl=en&user=tJQ2uNwAAAAJ" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/aditya-kulkarni-/" },
      { label: "Download CV", url: "assets/Aditya_CV.pdf", newTab: true }
    ]
  },

  about: [
    "I'm a Staff Research Engineer at St. Jude Children's Research Hospital. I'm interested in understanding how machine learning models behave, particularly under distribution shift and when labeled data is limited. I'm also interested in reliable evaluation, especially when expert annotations are expensive or tasks are difficult to verify.",
    "My current research focuses on the privacy and practical utility of generative models, as well as adapting foundation models to new domains with limited labeled data. Previously, I worked on computer vision for gait analysis at CurveAssure and explored synthetic data augmentation and virtual clinical trials for medical imaging as a master's student at Johns Hopkins.",
  ],

  publicationTypes: [
    { key: "conference", label: "Conference and Workshops" },
    { key: "journal", label: "Journal Publications" },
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
      text: "Recipient of the Helen and Paul Chang Foundation New Investigator Travel Award awarded by the Society of Imaging Informatics in Medicine, 2025.",
      linkText: "Helen and Paul Chang Foundation New Investigator Travel Award",
      url: "https://siim.org/award/the-helen-and-paul-chang-foundation-new-investigator-travel-awards/"
    },
    {
      year: "2026",
      text: "Data hygiene at scale: A contrastive learning framework for auditing data provenance and overlap. In Annual Meeting of the Society of Imaging Informatics in Medicine, Pittsburgh, PA, 2026. Oral Presentation, Best Scientific Paper, Honorable Mention.",
      linkText: "Best Scientific Paper",
      url: "https://siim.org/award/best-scientific-paper-award/"
    },
    {
      year: "2025",
      text: "Unclogging the CPU pipes: A persistent caching pipeline to speed up deep learning workflows in radiology. Recipient of the Bronze Poster Award at Knowledge in Data Science Symposium (KIDS25), St. Jude Children’s Research Hospital, 2025."
    }
  ],

  experience: [
    {
      dates: "Dec 2026 – Present", location: "Memphis, TN",
      title: "Staff Software Engineer (ML Research)", company: "St. Jude Children’s Research Hospital",
      summary: ""
    },
    {
      dates: "Nov 2024 – Dec 2026", location: "Memphis, TN",
      title: "Software Developer 2 (ML Research)", company: "St. Jude Children’s Research Hospital",
      summary: ""
    },
    {
      dates: "June 2024 – Nov 2024", location: "Baltimore, MD",
      title: "Computer Vision/Machine Learning Engineer", company: "CureveAssure Inc.",
      summary: ""
    },
    {
      dates: "Sep 2022 – May 2024", location: "Baltimore, MD",
      title: "Graduate Research Assistant", company: "ARCADE Lab, Johns Hopkins University",
      summary: ""
    },
    {
      dates: "Jan 2022 – May 2022", location: "Bengaluru, India",
      title: "Research Intern", company: "Invento Robotics",
      summary: ""
    },
    {
      dates: "Sept 2021 – Dec 2021", location: "Remote",
      title: "AI/Computer Vision Intern", company: "OSVIPL",
      summary: ""
    },
    {
      dates: "Jun 2021 – Aug 2021", location: "Bengaluru, India",
      title: "Computer Vision Intern", company: "Senso Vision Systems",
      summary: ""
    }
  ],

  education: [
    {
      dates: "Aug 2022 – May 2024", location: "Baltimore, MD",
      school: "Johns Hopkins University",
      degree: "Master of Science in Engineering: Robotics (Perception and Cognitive Systems)"
    },
    {
      dates: "Aug 2018 - June 2022", location: "India",
      school: "Manipal Institute of Technology",
      degree: "Bachelor of Technology, Mechatronics with a Minor in Robotics and Automation"
    }
  ],

  fun: {
    paragraphs: [
      "When I’m not working, I’m usually somewhere outdoors, preferably surrounded by wildlife and often with a camera in hand."
    ],
    instagram: {
      prompt: "To see more",
      handle: "@adityakulkarniphotography",
      url: "https://www.instagram.com/adityakulkarniphotography/"
    },
    gallery: [
      { src: "assets/gallery/fish-eagle.jpg", alt: "Milky Way above a silhouetted treeline", ratio: "1 / 1" },
      // { src: "assets/gallery/itchy-monkey.jpg", alt: "Funny monkey", ratio: "5 / 4" },
      { src: "assets/gallery/leopard-head-on.jpg", alt: "head-on leopard", ratio: "1/1"},
      { src: "assets/gallery/photo-1.jpg", alt: "Indian leopard resting in grass", ratio: "1 / 1" },
      { src: "assets/gallery/backlit-chittal.jpeg", alt: "Black-headed ibis and wading bird by the water", ratio: "5/4" },
      { src: "assets/gallery/beach-bird.jpg", alt: "Shorebird foraging in shallow water", ratio: "5 / 4" },
      { src: "assets/gallery/ISBD_Flight_1.jpg", alt: "Indian Spot Billed Duck in flight", ratio: "5 / 4" },
      // { src: "assets/gallery/satpura-fantasy.jpg", alt: "Deer crossing a path in a misty forest", ratio: "16 / 9" },
      { src: "assets/gallery/pelican-swoop.jpg", alt: "Pelican spreading its wings above dark water", ratio: "3 / 2" },
      { src: "assets/gallery/starry-pano.jpg", alt: "Fish eagle with wings spread over its catch", ratio: "16 / 9" },
      { src: "assets/gallery/slc-bison.jpg", alt: "Bison silhouetted on a ridge at dusk", ratio: "3 / 2" },
      // { src: "assets/gallery/photo-3.jpg", alt: "Gray langur mother and infant in golden light" },
      // { src: "assets/gallery/ISBD_Flight_1.jpg", alt: "Indian Spot Billed Duck in flight" }
    ]
  }
};
