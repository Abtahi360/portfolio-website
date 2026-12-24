/* ─────────────────────────────────────────────────────────────
   Drive-hosted images
   ─────────────────────────────────────────────────────────────
   Project and achievement images are served from the public Google
   Drive folder "Portfolio Website Assets":
     https://drive.google.com/drive/folders/1EIWiAj12a0mJ7Y078-SHM1J71V9EAAOc
       Achievements/
       Projects/Real-World Solutions/{AgriBot, Electricity Billing System, Portfolio Website}/
       Projects/Other Projects/

   The data files (portfolio-data.js, real-world-projects.js) keep their
   local paths. This map turns a local path into a Drive file id, and
   Google resizes and recompresses each image to the width its slot
   needs. If Drive cannot be reached, the image falls back to the local
   copy (data-local-src).

   To add or replace an image: upload it to the matching Drive folder
   (the folder is shared as "anyone with the link"), copy the file id
   from its share link (…/file/d/<ID>/view) and add a line below.
   A path that is not listed is simply loaded from the site itself.
   ───────────────────────────────────────────────────────────── */
var driveAssets = (function () {
  "use strict";

  var FILES = {
    /* Achievements (certificates) */
    "view/assets/Images/Acceptance-Certificate-informatics-4632825.pdf": "1bB8YiTOVUsVN_W9erixYSRM9dKupxowM",
    "view/assets/Images/Code to Cloud.jpg": "12j7ncLDbyBrmXR376BTyq9VCqksGwexV",
    "view/assets/Images/Certificate Program in Applied AI (Statistics to NLP).png": "13BBdDTpDj_L8eQ1ZgSvoaWXYoR9z8qxz",
    "view/assets/Images/Network Smarter with AI.png": "11pFopsUidJbrIhdKDeD5AjcS14F94wB4",
    "view/assets/Images/AI-Powered Communication.png": "1YNQiBx3ET-R_KOhqyfE0Kp9XP_Br2H0r",
    "view/assets/Images/Spring Boot 4, Spring 7 & Hibernate for Beginners.jpg": "1fbsejz6CM12J43WzG5x9DGvnd-5gdrqX",
    "view/assets/Images/Scrum Master Certification.jpg": "1rucjoDf-4btA--7mC0tM0A6ipV9gk3k8",
    "view/assets/Images/Java Complete Course Using Visual Studio Code.jpg": "1QIqMjjYtbfiUNnXeguf2NKbGhoNx32fn",
    "view/assets/Images/IT Essentials PC Hardware and Software.jpg": "1736DeZQhVvBnDRLAC6lakOwj9_Q2zlrt",
    "view/assets/Images/Computer Hardware Basics.jpg": "1ZKEGsII6XHVpyFRBVV6jPfw5D4AOo1ht",
    "view/assets/Images/Introduction to 2D Animation.jpg": "16fnAuGARjG23a4Z4IixvZ48UgSYuzehq",
    "view/assets/Images/Gemini Certified University Student.jpg": "14Pf_ojmnV9yyAkUp5CWAAWfwn9APhxJi",
    "view/assets/Images/Critical Thinking in the AI Era.png": "1Fmk8f5UIOqP1_NlM0zqdPff80RfyR5co",
    "view/assets/Images/Agile Project Management.png": "16ZbA9GaMbiPa4oWO1VCjT7zoEBs5r1AI",

    /* Real-World Solutions / AgriBot */
    "view/assets/Images/agriBot/agriBot Cover Photo.png": "1ccBrIeZDxc0txeq14N4DsNL2GqceG0fZ",
    "view/assets/Images/agriBot/1.png": "1lYfrdfovU7EmVtO3mjKyP4GBeRiLkxil",
    "view/assets/Images/agriBot/2.png": "1waVdS-SsahaDRP1s38tvkqm6FrFxejVN",
    "view/assets/Images/agriBot/3.png": "1VOMMfynMJ5XmD1IxGh_eTnT3jUHm_h8-",

    /* Real-World Solutions / Electricity Billing System */
    "view/assets/Images/ElectricityBillingSystem.png": "15-VjTCvhwUwHXiKD8ZmtdHY7gR86KgYM",
    "view/assets/Images/Electricity Billing System/1.png": "1yp261gxpcxSAOQbH7RuVULm3WtO7ODVL",
    "view/assets/Images/Electricity Billing System/2.png": "1xLQheZke26a80tkRR3-qityZf9FkT095",
    "view/assets/Images/Electricity Billing System/3.png": "12PFNxBQ1lbZHebYjz9VE1lCe5T1YprTh",
    "view/assets/Images/Electricity Billing System/4.png": "12WZkPk79edFak1WdS7_eqF943uxeTNMl",
    "view/assets/Images/Electricity Billing System/5.png": "115dqujk1tMXh2ZMSop3sMh9MyEgltZ69",
    "view/assets/Images/Electricity Billing System/6.png": "1MjsjZRDtYEK0BLDBoKHuAG-x7osEGbGK",
    "view/assets/Images/Electricity Billing System/7.png": "14jKA2LsUVZkysK7Ui8wIK0MoK1l-H3Ws",

    /* Real-World Solutions / Portfolio Website */
    "view/assets/Images/Portfolio Website/cover.webp": "1S92X5eAGjPl0Tp3bogMv-eph-zkX9CK2",
    "view/assets/Images/Portfolio Website/1.webp": "1WFfaYbcljd8R9ty4-JpuPaScTIWfIe3B",
    "view/assets/Images/Portfolio Website/2.webp": "1ro6hI8NMRnM30gwjifihl2t9Ni9YujHk",
    "view/assets/Images/Portfolio Website/3.webp": "1tNVfiPjcf-QklHZPlfzFFNvQnOvlAywX",
    "view/assets/Images/Portfolio Website/4.webp": "1GA-AKsZnj09qerdEaC3cKfE06E2snryC",
    "view/assets/Images/Portfolio Website/5.webp": "1JVYhQEhpAGOI84n7t-Gbvx9kloFkM9Ao",
    "view/assets/Images/Portfolio Website/6.webp": "1-1avfediEG94pS7RSYrScLBoy5eHdrul",
    "view/assets/Images/Portfolio Website/7.webp": "1nZZ6xFaWHwqIUMGpdp2JD3TG4_2EtM2n",
    "view/assets/Images/Portfolio Website/8.webp": "1J7OCP3HFveYzUaPLDp7UqYgOWFJSNS8z",

    /* Other Projects */
    "view/assets/Images/projects/docx-to-excel-generator-1.webp": "18ktLdi1y30WLsXW1R5oJVmLRNhf4v9C7",
    "view/assets/Images/projects/trigram-language-model-1.webp": "1MsjtSWii6DJDy9AH7Y6j-_CjGb80KZmj",
    "view/assets/Images/projects/trigram-language-model-2.webp": "1KgGUGMyUWGCsZucTfpzaz18wDh4KAv-2",
    "view/assets/Images/projects/spring-boot-practice-1.webp": "1ItkWTrtQEaJP8LduyZOkZpK-aSngoyTu",
    "view/assets/Images/projects/brain-tumor-segmentation-1.webp": "11pfHPQblkIPizlz8IamYFHUZnKxKTeB2",
    "view/assets/Images/projects/brain-tumor-segmentation-2.webp": "16BUPoDKwopwjghw-2et7R-f7e07oE41R",
    "view/assets/Images/projects/cat-vs-dog-classification-1.webp": "1TkJrTLzbtfajGRegnZYcJfHhI_xu6Gan",
    "view/assets/Images/projects/cat-vs-dog-classification-2.webp": "1Wwux1cK13VKHkdnFOXcKigq8EZnBtls_",
    "view/assets/Images/projects/tic-tac-toe-game-1.webp": "1b4JXsQ-bPAAzl9FQaIBBMtSP5o9hUUPq",
    "view/assets/Images/projects/tic-tac-toe-game-2.webp": "1qvDQXFhrldhhy0qTyRnRjOcsuH0pM33b",
    "view/assets/Images/projects/space-shooter-game-1.webp": "1wBBGDiwnibxcUkIOkkJnLscmNEzrjrxw",
    "view/assets/Images/projects/space-shooter-game-2.webp": "1jSdag1AQoiaZ9datKWFI8b6dpF7HPXpA",
    "view/assets/Images/projects/presento-ai-assessment-1.webp": "1zkLEKW-Nmy8XessSvrRcOBehWs_SToDD",
    "view/assets/Images/projects/presento-ai-assessment-2.webp": "1hZXKYYOZzuA00-rhNatLUL6ric91S6jL",
    "view/assets/Images/projects/network-topology-simulation-1.webp": "1tEd5D8yMnfDZjs-PFK3SRcz197KPfrQd",
    "view/assets/Images/projects/network-topology-simulation-2.webp": "1eD33n5X9nbRf3G9sqyD5NZBuqLddmCWj",
    "view/assets/Images/projects/autocad-electrical-diagrams-1.webp": "1pZYQ74X0wt4wcn-5y7SgjZt_BIPkcMf7",
    "view/assets/Images/projects/autocad-electrical-diagrams-2.webp": "1I9Fvdm10YorUhE09vjKyVK9S5x5QPSbl",
    "view/assets/Images/projects/stopwatch-timer-csharp-1.webp": "1OmDd9KU9hp9HvTL2E9W0cfRqVjLq8ae4",
    "view/assets/Images/projects/stopwatch-timer-csharp-2.webp": "1vT5J82y2dmuPrj1iiQOZ--GnEjDGfIyh",
    "view/assets/Images/projects/boi-jatra-bookstore-java-1.webp": "1JRUXgQfSUzr8ufZvamTC0Qmb5WMThjfg",
    "view/assets/Images/projects/boi-jatra-bookstore-java-2.webp": "1rxMuXsecwi4PK9_1vp4_1-oMFyqTC0bI",
    "view/assets/Images/projects/ftp-media-content-portal-1.webp": "1iAPffzQRGNNnUNcc-hvlgsqXgZz9upCp",
    "view/assets/Images/projects/amusement-park-management-1.webp": "1HcIvSptCn4yAVFryvJQ7eIpbODbXMDGC",
    "view/assets/Images/projects/robot-mascot-studio-1.webp": "1pu9VOmkZJKe8joDfeC7pNgY8MQ4SDWbK",
    "view/assets/Images/projects/robot-mascot-studio-2.webp": "1LNWTa0mQeo3B7OtBX1BTeM1vE93iLufd",
    "view/assets/Images/projects/global-population-analysis-r-1.webp": "1X-Kv2yh_euB-CDc37Ujzg7_GGjKWuKQ_",
    "view/assets/Images/projects/global-population-analysis-r-2.webp": "1dzRhaZnW-EJ8URvJxfQULMe-rGXf-wnF",
    "view/assets/Images/projects/news-presenter-portfolio-1.webp": "1_cdQKu5qCksG-sSDvS2U95q8RjaepgG3",
    "view/assets/Images/projects/python-mini-projects-1.webp": "1yJ99nI1nRJlUp-hfHa6S4TFJA8XHlj9t",
    "view/assets/Images/projects/cpp-dsa-labs-1.webp": "1SI5l7EpKHLoFRBxZt9W3kcRhas6-1WDK",
    "view/assets/Images/projects/meal-expense-tracker-1.webp": "1i85i6m6skpfbzwk5D6FUPqQ-OAAsA4l1"
  };

  var HOST = "https://lh3.googleusercontent.com/d/";
  var PDF = /\.pdf($|[?#])/i;
  var RASTER = /\.(png|jpe?g)($|[?#])/i;

  /* "../../view/assets/x.png" and "/view/assets/x.png" -> "view/assets/x.png" */
  function key(path) {
    return String(path || "").replace(/^(\.\.\/)+/, "").replace(/^\.?\//, "");
  }

  function id(path) {
    return Object.prototype.hasOwnProperty.call(FILES, key(path)) ? FILES[key(path)] : "";
  }

  /* URL of an image resized to "width" px. PNG/JPG sources come back as
     JPEG (quality 82, or "quality" if given); WebP sources stay WebP. */
  function image(path, width, quality) {
    var fileId = id(path);
    if (!fileId || PDF.test(path)) return path;
    return HOST + fileId + "=w" + (width || 1200) +
      (RASTER.test(path) ? "-rj-l" + (quality || 82) : "-rw");
  }

  /* URL to open a file in a new tab: a PDF opens in the Drive viewer,
     an image opens at full size. */
  function link(path) {
    var fileId = id(path);
    if (!fileId) return path;
    return PDF.test(path)
      ? "https://drive.google.com/file/d/" + fileId + "/view"
      : HOST + fileId + "=w2400";
  }

  /* If a Drive image fails to load, show the local copy instead. Error
     events do not bubble, so listen in the capture phase.            */
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("error", function (e) {
      var img = e.target;
      if (!img || img.tagName !== "IMG") return;
      var local = img.getAttribute("data-local-src");
      if (!local || String(img.src).indexOf(HOST) !== 0) return;
      img.removeAttribute("data-local-src");
      img.src = local;
    }, true);
  }

  return { files: FILES, id: id, image: image, link: link };
})();
