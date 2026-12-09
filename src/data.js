// All categories, services, prices, images, and descriptions

export const CATEGORIES = [
  // =========================
  // AI Humanizers
  // =========================
  {
    id: 'ai-humanizers',
    title: 'AI Humanizers',
    items: [
      {
        id: 'stealthwriter-pro',
        name: 'Stealthwriter Plus Plan',
        price: 1500,
        image: 'https://fahimai.com/wp-content/uploads/2024/08/Fahim-AI-21.png',
        description:
          'Humanizes up to 5,000 words per input. Includes 150 Ghost 5.2 Pro and legacy humanizations every 24 hours, resetting at 3 a.m. Rehumanizing does not consume humanizations. Verification is through Google. Monthly subscription.',
      },
      {
        id: 'stealthwriter-starter',
        name: 'Stealthwriter Starter Plan',
        price: 1000,
        image: 'https://fahimai.com/wp-content/uploads/2024/08/Fahim-AI-21.png',
        description:
          'Humanizes up to 5,000 words per input. Includes 50 Ghost 5.2 Pro and legacy humanizations every 24 hours REHUMANIZING DOES NOT CONSUME humanizations. Verification is through Google. Monthly subscription.',
      },
      {
        id: 'ryne-ai',
        name: 'Ryne AI',
        price: 1000,
        image:
          'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSGXAsI92fc31yrjiJIpDwpV9AeNx5LsUCIFQ&s',
        description:
          'Transforms AI-generated content for human-like readability, up to 1,500 words per request. Includes unlimited paraphrasing tokens and advanced sentence-level rephrasing, delivering superior grammar, clarity, and style refinement. Monthly subscription.',
      },
      {
        id: 'writehuman',
        name: 'WriteHuman',
        price: 1000,
        image: 'https://framerusercontent.com/images/vOICB11iIC1vyH3wvOvhAHshH4.webp?width=1080&height=1080',
        description:
          'Rewrites AI-generated text into natural, human-sounding writing that keeps your meaning. Gives several output versions to choose from, with tone control and a built-in AI detection check before you submit. Verification is through Google. Monthly subscription.',
      },
      {
        id: 'humanize-ai-pro',
        name: 'Humanize AI Pro',
        price: 1000,
        image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTDiY1713iQMRWuRO6tZI04OdzheKAVmb_WI8o52DqJ7g&s=10',
        description:
          'Turns AI-generated drafts into smooth, readable text with several rewrite modes, unlimited re-humanizing, and keyword freeze to keep important terms unchanged. Includes a plagiarism check. Verification is through Google. Monthly subscription.',
      },
    ],
  },

  // =========================
  // Content Generation Tools
  // =========================
  {
    id: 'content-generation',
    title: 'Content Generation Tools',
    items: [
      {
        id: 'chatgpt5-teams',
        name: 'ChatGPT 5 Teams Plan',
        price: 800,
        image:
          'https://cdn.mos.cms.futurecdn.net/kjGiMEev2GDz96oFPN5LSM.jpg',
        description:
          'Unlimited chat requests and unlimited uploads of PDFs and images for various types of interaction. Choose between the latest GPT-5 models and earlier models from the Legacy models menu. Most Stable Logins provided via ix browser. Monthly subscription.',
      },
      {
        id: 'gpt6-pro-astra',
        name: 'GPT-6 Pro (Astra)',
        price: 2000,
        image: 'https://encrypted-tbn3.gstatic.com/images?q=tbn:ANd9GcSpfsQ41HHFxOzy_-P3eeyN8jNCbH6FsHNOQJBg3hMOTevhiHJb',
        description:
          "OpenAI's most capable model, GPT-6 Pro powered by GPT-6 Astra, for deep research, long writing and hard analysis. Unlimited chat requests and unlimited uploads of PDFs and images for various types of interaction. Choose between GPT-6 models, GPT-5.6 models and legacy models from the Legacy models menu. Most Stable Logins provided via Google verification. Monthly subscription.",
      },
      {
        id: 'claudie-ai-pro',
        name: 'Claudie AI Pro',
        price: 1000,
        image:
          'https://keys-shop.in/wp-content/uploads/2024/10/claude-3-pro-ai.jpg',
        description:
          'Advanced Claude AI Pro access for detailed research and creative writing. Monthly subscription.',
      },
      {
        id: 'deepseek',
        name: 'DeepSeek',
        price: 1000,
        image:
          'https://source.washu.edu/app/uploads/2025/02/deepresize1-1024x684.jpg',
        description:
          'AI tool for massive content generation and real-time data analysis. Monthly subscription.',
      },
      {
        id: 'supergrok',
        name: 'SuperGrok Premium',
        price: 1000,
        image:
          'https://supergrok.online/wp-content/uploads/2025/10/20251002_2211_Futuristic-AI-Interaction_simple_compose_01k6jwp1sqf8e90baqf5c9j30n-1-1024x683.webp',
        description:
          'Powerful model access for content generation and research with high throughput. Monthly subscription.',
      },
    ],
  },

  // =========================
  // Turnitin & Other Detection Tools
  // =========================
  {
    id: 'turnitin-detection',
    title: 'Turnitin & Other Detection Tools',
    items: [
      {
        id: 'turnitin-reports',
        name: 'Turnitin Reports',
        price: 130,
        image:
          'https://guides.turnitin.com/hc/article_attachments/47879733204749',
        description:
          'Upload your file and receive both AI and plagiarism reports in minimal time, right here on the website. Sign in to get the cheaper Recheck price when you check the same file again within 24 hours.',
      },
      {
        // JK_GPTZERO_V1: shown as the GPTZero card (price live from the hub; "temporarily unavailable" when switched off).
        id: 'gptzero-reports',
        name: 'GPTZero AI Reports',
        image: 'https://gptzero.me/opengraph-image.png',
        description:
          'GPTZero AI detection: AI, mixed and human percentages and the sentences highlighted as AI, shown right on the website.',
      },
      {
        id: 'quillbot-premium',
        name: 'Quillbot Premium',
        price: 200,
        image:
          'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSuHFVtBIyWgp87QxBBbq3CNJ2mwD7dQgrH-fXvZJt3OtgS57gG9ntb1oI&s=10',
        description:
          'Paraphrasing for an unlimited number of words per request; suitable for similarity reduction and AI removal. Also checks AI-generated content. Monthly subscription.',
      },
      {
        id: 'grammarly-premium',
        name: 'Grammarly Premium',
        price: 150,
        image:
          'https://www.suno.edu/assets/suno/images/Library_and_Resources/Grammarly-Logo.jpeg',
        description:
          'Advanced grammar correction and AI and similarity detection. Monthly subscription.',
      },
    ],
  },

  // =========================
  // Unlocks
  // =========================
  {
    id: 'unlocks',
    title: 'Unlocks',
    items: [
      {
        id: 'article-unlocks',
        name: 'Article Unlocks',
        price: 50,
        image:
          'https://addons.mozilla.org/user-media/previews/thumbs/266/266108.jpg?modified=1643815014',
        description:
          'Share the article details you wish to unlock and receive it as a PDF copy. Per link unlocked.',
      },
      {
        id: 'ebooks',
        name: 'Ebooks',
        price: 100,
        image:
          'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSSTk4npZOY3KfRgT50V98PyCAJP9CxJKPaYA&s',
        description:
          'Share the book details you wish to unlock and receive it in PDF format. Per book unlocked.',
      },
      {
        id: 'coursehero',
        name: 'Coursehero',
        price: 40,
        image:
          'https://gradebees.com/wp-content/uploads/2021/08/Differences-between-Chegg-and-Course-Hero-.webp',
        description:
          'Check if a question has been answered. If answered, a clickable link is shared to unlock it. Charges apply per link unlocked, whether answered or not.',
      },
      {
        id: 'chegg',
        name: 'Chegg',
        price: 40,
        image:
          'https://gradebees.com/wp-content/uploads/2021/08/Differences-between-Chegg-and-Course-Hero-.webp',
        description:
          'Check if a question has been answered. If answered, a clickable link is shared to unlock it. Charges apply per link unlocked, whether answered or not.',
      },
      {
        id: 'studypool',
        name: 'Studypool',
        price: 50,
        image:
          'https://img.favpng.com/16/24/0/studypool-logo-png-favpng-2ekt6dL6Ez8uzwXtdbJjeqj6E.jpg',
        description:
          'Check if a question has been answered. If answered, a clickable link is shared to unlock it. Charges apply per link unlocked, whether answered or not.',
      },
      {
        id: 'cliffnotes',
        name: 'Cliffnotes',
        price: 50,
        image:
          'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ4c0CIiJxuNC709kPWvZPFO38glvglFqjPEg&s',
        description:
          'Check if a question has been answered. If answered, a clickable link is shared to unlock it. Charges apply per link unlocked, whether answered or not.',
      },
      {
        id: 'studocu',
        name: 'Studocu',
        price: 50,
        image:
          'https://cms-resources.prd.timeshighereducation.com/sites/default/files/styles/featured_image/public/2025-08/studocu.png?h=73c3533e&itok=PNNuznH5',
        description:
          'Check if a question has been answered. If answered, a clickable link is shared to unlock it. Charges apply per link unlocked, whether answered or not.',
      },
    ],
  },

  // =========================
  // VPN/Proxy/ Foreign Numbers
  // =========================
  {
    id: 'vpn',
    title: 'VPN/Proxy/ Foreign Numbers',
    items: [
      {
        id: 'expressvpn',
        name: 'Express VPN',
        price: 400,
        image:
          'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSu-x1Mx7UFbjahw-BZFQ5PMq0VVy37Or56sw&s',
        description:
          'Access to servers in 105 countries, providing secure and private internet browsing. Monthly subscription.',
      },
      {
        id: 'nordvpn',
        name: 'Nord VPN',
        price: 400,
        image:
          'https://upload.wikimedia.org/wikipedia/commons/4/49/NordVPN_Logo.png',
        description:
          'Access to servers in 69+ countries, with customizable plans and strong privacy features. Monthly subscription.',
      },
      {
        id: 'windscribe',
        name: 'Windscribe VPN',
        price: 400,
        image:
          'https://upload.wikimedia.org/wikipedia/commons/c/c1/Windscribe_client.png',
        description:
          'Reliable VPN with generous bandwidth options and solid privacy. Monthly subscription.',
      },
      {
        id: 'static-residential-proxy',
        name: 'Static Residential Proxy',
        price: 1000,
        image:
          'https://www.ipburger.com/wp-content/uploads/2023/01/Bach-1024x512.png',
        description:
          'Access specific states/streets in the given countries. Dowload Gologin App and Create an account then request for access details.',
      },
      {
        id: 'us-numbers',
        name: 'US Numbers',
        price: 2000,
        image:
          'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRRr4DEvIWVJE5LzWL5FiE7VrBqnrL8OOEQiQ&s',
        description:
          'Stable virtual numbers that support both texting and calls.',
      },
    ],
  },

  // =========================
  // Entertainment Tools
  // =========================
  {
    id: 'entertainment',
    title: 'Entertainment Tools',
    items: [
      {
        id: 'netflix',
        name: 'Netflix Premium',
        price: 400,
        image:
          'https://pageflows.com/media/logos/netflix.jpg',
        description:
          'Access to Ultra HD streaming on Netflix; cost applies per device connected. Monthly subscription.',
      },
      {
        id: 'dstv',
        name: 'DSTV Premium',
        price: 2000,
        image:
          'https://www.sahomeowner.co.za/wp-content/uploads/2017/12/DStv-Premium-Logo-on-Blue-Tag-RGB-HR-1.jpg',
        description:
          'Watch all DSTV Premium channels live, including sports, movies, documentaries, and entertainment. Monthly subscription.',
      },
    ],
  },

]
