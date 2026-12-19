import type { SeoRouteConfig } from '../types/formready';

export const SEO_ROUTES: Record<string, SeoRouteConfig> = {
  '/': {
    path: '/',
    pageTitle: 'SarkariResize – Indian Exam Photo, Signature & PDF Resizer',
    metaDescription:
      'Resize photos, signatures, and compress PDFs strictly to exact KB limits for SSC, UPSC, Railway RRB, Bihar Police, NEET, CUET, and PAN Card. 100% private, browser-only.',
    h1: 'Exam Form Photo, Signature & PDF Resizer',
    lead: 'Resize passport photos, clean up signatures, add Name & Date strips, and compress PDF marksheets to exact Indian exam KB limits — directly in your browser.',
    mode: 'photo',
    presetId: 'ssc',
    variantId: 'ssc-photo',
    faqs: [
      {
        question: 'Are my photos or marksheets uploaded to any server?',
        answer:
          'No. SarkariResize processes every image and PDF 100% inside your browser using HTML5 Canvas and client-side PDF libraries. Nothing ever leaves your phone or computer.',
      },
      {
        question: 'How does Smart KB compression hit both minimum and maximum KB limits?',
        answer:
          'SarkariResize runs an automatic binary search over JPEG quality so your image stays strictly inside the exam portal range (for example 20–50 KB for SSC). If a clean white signature is naturally below the minimum KB, it adds harmless standard JPEG comment bytes so portals accept it without degrading clarity.',
      },
      {
        question: 'Can I add Name and Date of Photo (DOP) for SSC, UPSC, or NEET?',
        answer:
          'Yes. Toggle on "Add Name & Date on Photo" to print crisp centered black text on a clean white strip along the bottom edge of your passport photograph.',
      },
      {
        question: 'Can I merge multiple marksheet photos into one compressed PDF?',
        answer:
          'Yes. Switch to the PDF Compressor tab, choose "Images to PDF", add your JPG or PNG marksheets, reorder them if needed, pick a limit like 100 KB, 200 KB, or 300 KB, and download one merged PDF.',
      },
    ],
  },
  '/ssc-photo-signature-resizer': {
    path: '/ssc-photo-signature-resizer',
    pageTitle: 'SSC Photo & Signature Resizer (20–50 KB, 10–20 KB) – SarkariResize',
    metaDescription:
      'Free SSC CGL, CHSL, GD & MTS photo and signature resizer. Set exact 3.5×4.5 cm (20–50 KB) photo with optional Name & Date and 4.0×2.0 cm (10–20 KB) signature privately.',
    h1: 'SSC Photo & Signature Resizer',
    lead: 'Pre-configured for SSC CGL, CHSL, GD Constable, MTS, CPO, and Stenographer portals. Exact 3.5×4.5 cm photo (20–50 KB) and 4.0×2.0 cm signature (10–20 KB).',
    mode: 'photo',
    presetId: 'ssc',
    variantId: 'ssc-photo',
    specsTable: [
      { item: 'Passport Photograph', dimension: '3.5 × 4.5 cm (413 × 531 px)', sizeLimit: '20 KB – 50 KB', format: 'JPG / JPEG' },
      { item: 'Candidate Signature', dimension: '4.0 × 2.0 cm (472 × 236 px)', sizeLimit: '10 KB – 20 KB', format: 'JPG / JPEG' },
    ],
    guideTitle: 'How to resize photo & signature for SSC forms',
    guideSteps: [
      'Choose Passport Photo or Signature above — SSC dimensions and KB limits are already locked.',
      'Upload your image from your phone gallery or laptop. Use drag & zoom to center your face.',
      'Optional: Enable Name & Date of Photo (DOP) if requested by your specific SSC exam notice.',
      'Click Download JPG. SarkariResize guarantees the file sits cleanly between 20–50 KB or 10–20 KB.',
    ],
    faqs: [
      {
        question: 'What is the exact photo size required for SSC CGL, CHSL, and MTS?',
        answer:
          'SSC specifies a passport photograph measuring 3.5 cm wide by 4.5 cm tall in JPEG/JPG format with file size strictly between 20 KB and 50 KB.',
      },
      {
        question: 'What is the SSC signature size and dimension limit?',
        answer:
          'The signature should be 4.0 cm wide by 2.0 cm high in JPEG/JPG format, strictly between 10 KB and 20 KB, written clearly on white paper.',
      },
      {
        question: 'Should I put Date of Photo (DOP) on my SSC photograph?',
        answer:
          'Some SSC notifications require a recent photo with or without printed date; check your official exam notice. You can toggle the white Name & Date strip on or off in one click here.',
      },
      {
        question: 'Will my SSC photo lose sharpness during compression?',
        answer:
          'No. Binary-search quality tuning selects the highest possible JPEG quality that still fits under the 50 KB (or 20 KB) ceiling.',
      },
    ],
  },
  '/upsc-photo-signature-resizer': {
    path: '/upsc-photo-signature-resizer',
    pageTitle: 'UPSC Photo & Signature Resizer (350–1000 px, 20–300 KB) – SarkariResize',
    metaDescription:
      'Resize photo and signature for UPSC CSE, NDA, CDS & CAPF online forms. Square 500×500 px (350–1000 px), 20–300 KB JPG with Name & Date of Photo strip.',
    h1: 'UPSC Photo & Signature Resizer',
    lead: 'Tailored for UPSC Civil Services, NDA, CDS, IES, and CAPF applications. Pre-set to 500×500 px square (within 350–1000 px) and 20–300 KB JPG with Name & Date strip enabled.',
    mode: 'photo',
    presetId: 'upsc',
    variantId: 'upsc-photo',
    specsTable: [
      { item: 'Passport Photograph', dimension: '500 × 500 px (350–1000 px)', sizeLimit: '20 KB – 300 KB', format: 'JPG' },
      { item: 'Candidate Signature', dimension: '500 × 500 px (350–1000 px)', sizeLimit: '20 KB – 300 KB', format: 'JPG' },
    ],
    guideTitle: 'UPSC photo guidelines checklist',
    guideSteps: [
      'Ensure your photograph was taken within the last 10 days before the application opens.',
      'Fill in your Full Name and Date of Photo (DOP) — enabled by default in this preset.',
      'Frame your head and shoulders so your face occupies roughly 75% of the square box.',
      'Verify the live KB badge sits between 20 KB and 300 KB before clicking Download JPG.',
    ],
    faqs: [
      {
        question: 'What pixel dimensions does UPSC accept for photos and signatures?',
        answer:
          'UPSC accepts images with width and height between 350 px minimum and 1000 px maximum. SarkariResize defaults to 500 × 500 px for crisp clarity inside the valid range.',
      },
      {
        question: 'Is Name and Date of Photo mandatory on the UPSC photograph?',
        answer:
          'Yes, recent UPSC notifications ask candidates to display their name and the date the photograph was taken clearly at the bottom of the image.',
      },
      {
        question: 'What is the file size range for UPSC uploads?',
        answer:
          'Both the photograph and signature must be in JPG format between 20 KB and 300 KB.',
      },
      {
        question: 'Why does SarkariResize say my photo is 100% private?',
        answer:
          'All cropping, DOP text rendering, and JPEG compression happen inside your own browser memory. Your photo is never transmitted over the internet.',
      },
    ],
  },
  '/railway-photo-resizer': {
    path: '/railway-photo-resizer',
    pageTitle: 'Railway RRB Photo & Signature Resizer (30–70 KB) – SarkariResize',
    metaDescription:
      'Resize photos (35×45 mm) and signatures (50×20 mm) strictly between 30–70 KB JPG for RRB NTPC, Group D, ALP, Technician & RPF online forms.',
    h1: 'Railway (RRB) Photo & Signature Resizer',
    lead: 'Exact settings for RRB NTPC, Group D, ALP, JE, and RPF forms. Resize photos to 35×45 mm and signatures to 50×20 mm strictly between 30 KB and 70 KB.',
    mode: 'photo',
    presetId: 'railway',
    variantId: 'rrb-photo',
    specsTable: [
      { item: 'RRB Photograph', dimension: '35 × 45 mm (413 × 531 px)', sizeLimit: '30 KB – 70 KB', format: 'JPG / JPEG' },
      { item: 'RRB Signature', dimension: '50 × 20 mm (591 × 236 px)', sizeLimit: '30 KB – 70 KB', format: 'JPG / JPEG' },
    ],
    guideTitle: 'Avoid RRB form rejection with exact specs',
    guideSteps: [
      'Use a plain white or light background photograph taken without sunglasses or caps.',
      'Select Signature mode and toggle "Clean Paper Background" if your phone scan looks grey.',
      'Check the output badge reads strictly between 30.0 KB and 70.0 KB before downloading.',
    ],
    faqs: [
      {
        question: 'What are the exact Railway RRB photo and signature sizes?',
        answer:
          'RRB requires a 35×45 mm color photograph and a 50×20 mm running-hand signature, each in JPG format strictly between 30 KB and 70 KB.',
      },
      {
        question: 'My scanned signature is only 14 KB. How can I make it 30–70 KB?',
        answer:
          'SarkariResize automatically ensures clean signatures stay above the 30 KB minimum using standard lossless JPEG comment padding without blurring your ink strokes.',
      },
      {
        question: 'Can I sign in capital letters for RRB NTPC or Group D?',
        answer:
          'No. Railway Recruitment Boards reject signatures written entirely in block/capital letters. Always upload your normal running handwriting.',
      },
    ],
  },
  '/bihar-police-photo-resizer': {
    path: '/bihar-police-photo-resizer',
    pageTitle: 'Bihar Police & BPSC Photo Signature Resizer – SarkariResize',
    metaDescription:
      'Resize passport photo (20–50 KB) and Hindi/English signatures (10–20 KB) for CSBC Bihar Police Constable, SI & BPSC online forms. Instant JPG download.',
    h1: 'Bihar Police & BPSC Photo Resizer',
    lead: 'Prepared for CSBC Bihar Police Constable, BPSSC SI, and BPSC portals. Switch easily between Passport Photo (20–50 KB), Hindi Signature (10–20 KB), and English Signature (10–20 KB).',
    mode: 'photo',
    presetId: 'bihar-police',
    variantId: 'bp-photo',
    specsTable: [
      { item: 'Passport Photo', dimension: '3.5 × 4.5 cm (413 × 531 px)', sizeLimit: '20 KB – 50 KB', format: 'JPG' },
      { item: 'Hindi Signature', dimension: '4.0 × 2.0 cm (472 × 236 px)', sizeLimit: '10 KB – 20 KB', format: 'JPG' },
      { item: 'English Signature', dimension: '4.0 × 2.0 cm (472 × 236 px)', sizeLimit: '10 KB – 20 KB', format: 'JPG' },
    ],
    guideTitle: 'Preparing Hindi & English signatures cleanly',
    guideSteps: [
      'Write both signatures separately in black ink on unlined white paper.',
      'Select Hindi Signature or English Signature above and upload your photo.',
      'Turn on "Clean Paper Background" to turn dim lighting into pure bright white.',
      'Download the exact 10–20 KB JPG files ready for CSBC or BPSC upload.',
    ],
    faqs: [
      {
        question: 'Does Bihar Police require both Hindi and English signatures?',
        answer:
          'Yes, CSBC Bihar Police applications ask for both a Hindi signature and an English signature uploaded as separate JPG files between 10 KB and 20 KB.',
      },
      {
        question: 'What is the maximum photo size for Bihar Police forms?',
        answer:
          'Most Bihar Police notifications require a color passport photo between 20 KB and 50 KB in JPG format with a clear front-facing view.',
      },
      {
        question: 'Can I brighten a dark phone photo of my signature?',
        answer:
          'Yes. Enable "Clean Paper Background" inside the controls to remove shadows and make black ink sharp on pure white paper.',
      },
    ],
  },
  '/pan-card-photo-resizer': {
    path: '/pan-card-photo-resizer',
    pageTitle: 'PAN Card Photo & Signature Resizer (NSDL / UTIITSL) – SarkariResize',
    metaDescription:
      'Resize PAN card photo to 213×213 px (<50 KB, 300 DPI) and signature to 400×200 px (<60 KB) for NSDL Protean and UTIITSL portals. 100% browser-private.',
    h1: 'PAN Card Photo & Signature Resizer',
    lead: 'Exact pixel dimensions for NSDL (Protean) and UTIITSL PAN Card applications. Photo locked to 213×213 px (<50 KB) and signature to 400×200 px (<60 KB).',
    mode: 'photo',
    presetId: 'pan-card',
    variantId: 'pan-photo',
    specsTable: [
      { item: 'PAN Photograph', dimension: '213 × 213 px (300 DPI)', sizeLimit: 'Under 50 KB', format: 'JPG' },
      { item: 'PAN Signature', dimension: '400 × 200 px (600 DPI)', sizeLimit: 'Under 60 KB', format: 'JPG' },
    ],
    guideTitle: 'PAN card upload specifications',
    guideSteps: [
      'Pick PAN Photo (213×213 px) or PAN Signature (400×200 px) above.',
      'Drag and zoom to center your face or ink signature inside the crop guide.',
      'Download the ready-to-upload JPG strictly under 50 KB or 60 KB.',
    ],
    faqs: [
      {
        question: 'What is the exact PAN card photo size for NSDL and UTIITSL?',
        answer:
          'NSDL (Protean) and UTIITSL require a square 213×213 pixel JPG photograph with a maximum file size under 50 KB.',
      },
      {
        question: 'What dimensions are required for the PAN signature?',
        answer:
          'Upload a clear signature resized to 400×200 px in JPG format strictly under 60 KB.',
      },
      {
        question: 'Can I compress my PAN supporting PDF documents too?',
        answer:
          'Yes. Switch to the PDF Compressor tab to shrink Aadhaar, marksheet, or address proof PDFs under 200 KB or 300 KB.',
      },
    ],
  },
  '/compress-pdf-under-100kb': {
    path: '/compress-pdf-under-100kb',
    pageTitle: 'Compress PDF Under 100 KB Free & Private – SarkariResize',
    metaDescription:
      'Reduce PDF size strictly under 100 KB right in your browser for Indian exam forms, marksheets, and certificates. No server uploads, zero watermarks, instant download.',
    h1: 'Compress PDF Under 100 KB',
    lead: 'Shrink scanned marksheets, caste certificates, and ID proofs strictly under 100 KB without uploading private documents to any server.',
    mode: 'pdf',
    pdfSubMode: 'compress',
    pdfLimitKB: 100,
    specsTable: [
      { item: 'Target File Size', dimension: 'Original page ratio', sizeLimit: 'Strictly ≤ 100 KB', format: 'PDF' },
      { item: 'Processing Location', dimension: 'Browser memory only', sizeLimit: 'Zero server upload', format: 'Private' },
    ],
    guideTitle: 'How to reduce a PDF strictly under 100 KB',
    guideSteps: [
      'Upload your PDF document (or click "Try Sample Marksheet PDF").',
      '100 KB is already selected — adjust to 50 KB, 200 KB, or 300 KB anytime.',
      'Click Compress PDF. SarkariResize iteratively tunes resolution and quality until it fits under 100 KB.',
      'Preview the Before vs After size and download instantly.',
    ],
    faqs: [
      {
        question: 'Is compressing a PDF under 100 KB safe for Aadhaar and marksheets?',
        answer:
          'Yes. Everything executes locally inside your browser using pdfjs-dist and pdf-lib, so sensitive identity documents never touch an external server.',
      },
      {
        question: 'Can I also convert multiple JPG photos into one PDF under 100 KB?',
        answer:
          'Yes. Click "Images to PDF" inside the PDF workspace, select your JPG or PNG files, choose 100 KB as the limit, and download one merged PDF.',
      },
      {
        question: 'Why does a 10-page PDF look blurry under 100 KB?',
        answer:
          '100 KB spread across many pages leaves only ~10 KB per page. For crisp multi-page documents, try splitting into fewer pages or selecting 200 KB / 300 KB.',
      },
    ],
  },
  '/compress-pdf-under-200kb': {
    path: '/compress-pdf-under-200kb',
    pageTitle: 'Compress PDF Under 200 KB Free & Private – SarkariResize',
    metaDescription:
      'Compress marksheets, degree certificates & exam PDFs strictly under 200 KB directly in your browser. Fast, private, no login and zero watermarks.',
    h1: 'Compress PDF Under 200 KB',
    lead: 'The ideal balance of sharp readable text and compact file size for university portals, scholarships, and government job document uploads.',
    mode: 'pdf',
    pdfSubMode: 'compress',
    pdfLimitKB: 200,
    specsTable: [
      { item: 'Target File Size', dimension: 'Original page ratio', sizeLimit: 'Strictly ≤ 200 KB', format: 'PDF' },
      { item: 'Multi-Image Merge', dimension: 'A4 Portrait / Landscape', sizeLimit: 'Strictly ≤ 200 KB', format: 'PDF' },
    ],
    guideTitle: 'Best results under 200 KB',
    guideSteps: [
      'Drop your PDF file or switch to "Images to PDF" to combine scanned JPG marksheets.',
      'Keep the 200 KB limit selected and run compression.',
      'Download your crisp, watermark-free PDF strictly under 200 KB.',
    ],
    faqs: [
      {
        question: 'Which portals commonly ask for PDFs under 200 KB?',
        answer:
          'Scholarship forms, state PSC portals, university counseling portals, and central recruitment forms frequently cap uploaded certificates at 200 KB.',
      },
      {
        question: 'Does SarkariResize add any watermark to my compressed PDF?',
        answer:
          'No. Every output PDF is clean, unwatermarked, and ready for direct government or university upload.',
      },
      {
        question: 'How fast is the client-side PDF compression?',
        answer:
          'A typical 1–3 page scanned marksheet compresses strictly under 200 KB in 1–3 seconds on modern phones and laptops.',
      },
    ],
  },
  '/pdf-compressor': {
    path: '/pdf-compressor',
    pageTitle: 'PDF Compressor & Marksheet Image-to-PDF – SarkariResize',
    metaDescription:
      'Compress PDFs under 50 KB, 100 KB, 200 KB, 300 KB or 500 KB and merge multiple JPG/PNG marksheets into one compact PDF directly in your browser.',
    h1: 'PDF Compressor & Image-to-PDF',
    lead: 'Shrink PDF documents strictly under your exam portal limit or combine multiple JPG/PNG marksheets into one clean PDF without uploading a single byte.',
    mode: 'pdf',
    pdfSubMode: 'compress',
    pdfLimitKB: 200,
    faqs: [
      {
        question: 'What PDF size limits are supported?',
        answer:
          'Choose one-click presets for 50 KB, 100 KB, 200 KB, 300 KB, or 500 KB — or enter any custom KB target.',
      },
      {
        question: 'Can I reorder pages when converting marksheets to PDF?',
        answer:
          'Yes. Use the move up and move down buttons on each uploaded image to set the exact page order before generating your compressed PDF.',
      },
    ],
  },
  '/privacy-policy': {
    path: '/privacy-policy',
    pageTitle: 'Privacy Policy – SarkariResize',
    metaDescription:
      'Read SarkariResize privacy policy. All image resizing, cropping, Name & Date overlays, and PDF compression run 100% locally in your browser with zero file uploads.',
    h1: 'Privacy Policy',
    lead: 'SarkariResize is built privacy-first: your photos, signatures, ID cards, and marksheets never leave your device.',
    mode: 'photo',
    presetId: 'ssc',
    faqs: [],
  },
  '/disclaimer': {
    path: '/disclaimer',
    pageTitle: 'Disclaimer – SarkariResize',
    metaDescription:
      'SarkariResize is an independent utility tool not affiliated with SSC, UPSC, RRB, CSBC, BPSC, NTA, NSDL, or UTIITSL. Always verify final guidelines in official notifications.',
    h1: 'Disclaimer',
    lead: 'Always cross-check the latest official notification for the specific exam or portal before submitting your application.',
    mode: 'photo',
    presetId: 'ssc',
    faqs: [],
  },
};

export const FOOTER_PRESET_LINKS = [
  { label: 'SSC Photo & Signature Resizer', path: '/ssc-photo-signature-resizer' },
  { label: 'UPSC Photo & Signature Resizer', path: '/upsc-photo-signature-resizer' },
  { label: 'Railway (RRB) Photo Resizer', path: '/railway-photo-resizer' },
  { label: 'Bihar Police / BPSC Resizer', path: '/bihar-police-photo-resizer' },
  { label: 'PAN Card Photo Resizer', path: '/pan-card-photo-resizer' },
  { label: 'Compress PDF Under 100 KB', path: '/compress-pdf-under-100kb' },
  { label: 'Compress PDF Under 200 KB', path: '/compress-pdf-under-200kb' },
];
