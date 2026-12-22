type CategorySlug =
  | "syringes"
  | "cssd-products"
  | "consumer-disposables"
  | "hospital-linen"
  | "surgical-equipment"

export interface SeedProduct {
  slug: string
  sku: string
  name: string
  categorySlug: CategorySlug
  categoryName: string
  subcategory: string
  complianceBadge: string
  sterilizationMethod: string
  shortDescription: string
  fullDescription: string
  moq: string
  packSize: string
  status: "Active" | "Draft"
  featured: boolean
  images: string[]
  variants: { id: string; label: string; sku: string }[]
  specifications: { label: string; value: string }[]
  clinicalApplications: string[]
}

export const PRODUCT_IMAGES: Record<string, string[]> = {
  "luer-lock-syringe-5ml": [
    "https://upload.wikimedia.org/wikipedia/commons/4/4a/Disposable_syringe_5ml_1.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/a/a9/Disposable_syringe_5ml_2.jpg",
  ],
  "luer-lock-syringe-2ml": [
    "https://upload.wikimedia.org/wikipedia/commons/e/ec/BD_3ml_syringe.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/e0/Disposable_syringe_1ml.jpg",
  ],
  "luer-lock-syringe-10ml": [
    "https://upload.wikimedia.org/wikipedia/commons/6/69/Plastic_syringe_10ml-01.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/e5/Einwegspritze-2.jpg",
  ],
  "luer-lock-syringe-20ml": [
    "https://upload.wikimedia.org/wikipedia/commons/5/5c/Uni-Record_20ml_%281%29.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/f/f2/Disposable_syringe_30ml_1.jpg",
  ],
  "luer-lock-syringe-50ml": [
    "https://upload.wikimedia.org/wikipedia/commons/7/75/Eppendor_-Multipipette_plus_syringe_50_and_10_ml.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/2/20/Disposable_syringe_30ml_2.jpg",
  ],
  "luer-slip-syringe-1ml-tuberculin": [
    "https://upload.wikimedia.org/wikipedia/commons/e/e0/Disposable_syringe_1ml.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/5/5f/Comparing_insulin_and_tuberculin_syringes.jpg",
  ],
  "luer-slip-syringe-3ml": [
    "https://upload.wikimedia.org/wikipedia/commons/e/ec/BD_3ml_syringe.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/2/2b/Set_of_disposable_syringes.jpg",
  ],
  "luer-slip-syringe-5ml-eccentric": [
    "https://upload.wikimedia.org/wikipedia/commons/a/a9/Disposable_syringe_5ml_3.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/3/32/Syringe.jpg",
  ],
  "auto-disable-safety-syringe-0-5ml": [
    "https://upload.wikimedia.org/wikipedia/commons/b/b8/Auto_Disable_Syringe.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/0/0b/Sicherheitsspritze_001.JPG",
  ],
  "retractable-safety-syringe-3ml": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/Sicherheitsspritze_010.JPG/1280px-Sicherheitsspritze_010.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/5/53/Sicherheitsspritze_002.JPG",
  ],
  "insulin-syringe-u100-1ml": [
    "https://upload.wikimedia.org/wikipedia/commons/0/06/Insulin_syringe_foto.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/6/64/Insulin_syringe_white_background.jpg",
  ],
  "bowie-dick-test-pack": [
    "https://upload.wikimedia.org/wikipedia/commons/e/eb/Rectangular-medical-autoclave-cutaway.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/6/68/Autoclavetape.jpg",
  ],
  "bowie-dick-helix-pcd-kit": [
    "https://upload.wikimedia.org/wikipedia/commons/1/14/Autoclave_and_steam_sterilizator_in_exposition_History_of_making_of_drugs_in_Kuks_Hospital_in_Kuks%2C_Trutnov_District.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/7/73/Multifunctional_indicator.jpg",
  ],
  "tyvek-sterilization-reel": [
    "https://upload.wikimedia.org/wikipedia/commons/e/e1/Tyvek_1056D_Envelope_13032009849.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/4/43/Tyvek-Anzug.jpg",
  ],
  "self-seal-sterilization-pouches-90x260": [
    "https://upload.wikimedia.org/wikipedia/commons/3/37/020260812_Sterilization_pouches_with_medical_swabs_for_DNA_sampling.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/e1/Tyvek_1056D_Envelope_13032009849.jpg",
  ],
  "flat-sterilization-reel-100mm": [
    "https://upload.wikimedia.org/wikipedia/commons/6/68/Autoclavetape.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/3/37/020260812_Sterilization_pouches_with_medical_swabs_for_DNA_sampling.jpg",
  ],
  "class-5-integrator-strip": [
    "https://upload.wikimedia.org/wikipedia/commons/7/73/Multifunctional_indicator.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/e1/Blaugel_trocken.jpg",
  ],
  "class-6-emulating-indicator-card": [
    "https://upload.wikimedia.org/wikipedia/commons/1/13/Blaugel_feucht.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/7/73/Multifunctional_indicator.jpg",
  ],
  "autoclave-tape-19mm": [
    "https://upload.wikimedia.org/wikipedia/commons/6/68/Autoclavetape.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/7/73/Multifunctional_indicator.jpg",
  ],
  "eo-gas-indicator-tape-19mm": [
    "https://upload.wikimedia.org/wikipedia/commons/6/68/Autoclavetape.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/eb/Rectangular-medical-autoclave-cutaway.jpg",
  ],
  "biological-indicator-rapid-24min": [
    "https://upload.wikimedia.org/wikipedia/commons/b/ba/A_nurse_by_an_Autoclave_%28probably%29.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/a/aa/Autoclave_Certoclav_in_exposition_History_of_making_of_drugs_in_Kuks_Hospital_in_Kuks%2C_Trutnov_District.jpg",
  ],
  "rigid-sterilization-container-din": [
    "https://upload.wikimedia.org/wikipedia/commons/4/4f/Autoclave_con_recipiente.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/eb/Rectangular-medical-autoclave-cutaway.jpg",
  ],
  "nitrile-examination-gloves": [
    "https://upload.wikimedia.org/wikipedia/commons/7/73/Protective_nitrile_gloves.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/6/64/Nitrile_Gloves_holder_20230316_110111.jpg",
  ],
  "sterile-latex-surgical-gloves": [
    "https://upload.wikimedia.org/wikipedia/commons/9/91/Surgical_gloves_01.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/1/15/Surgical_Gloves.jpg",
  ],
  "iv-infusion-set-vented": [
    "https://upload.wikimedia.org/wikipedia/commons/8/85/Diffuseur_m%C3%A9dical.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/9/97/Druppelcilinder_%281%29.JPG",
  ],
  "iv-cannula-with-wings-20g": [
    "https://upload.wikimedia.org/wikipedia/commons/c/c3/Color-coding_of_IV_cannulas.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/b/b3/IV_cannulation.jpg",
  ],
  "three-way-stopcock-lipid-resistant": [
    "https://upload.wikimedia.org/wikipedia/commons/6/60/3waystopcock.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/f/f0/Stopcock_2013_000.JPG",
  ],
  "sterile-gauze-swabs-10x10": [
    "https://upload.wikimedia.org/wikipedia/commons/1/13/Eizai.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/d/d1/Abstrichtupfer_mit_Transportr%C3%B6hrchen.JPG",
  ],
  "transparent-iv-dressing-6x7cm": [
    "https://upload.wikimedia.org/wikipedia/commons/6/69/Sparadrap_2.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/0/09/Close-up_of_a_childs_Hand_with_an_IV_cannula_secured_by_a_gauze_bandage.jpg",
  ],
  "surgical-mask-type-iir": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Surgical_face_mask.jpg/1280px-Surgical_face_mask.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/f/f4/Blue_Medical_Mask.jpg",
  ],
  "ffp2-n95-particulate-respirator": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/1512-Cropped.jpg/1280px-1512-Cropped.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/d/d0/Respirador.jpg",
  ],
  "sterile-alcohol-prep-pads": [
    "https://upload.wikimedia.org/wikipedia/commons/d/d1/Abstrichtupfer_mit_Transportr%C3%B6hrchen.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/8/80/Standard_First_Aid_Kit_and_Essential_Emergency_Medical_Supplies_02.jpg",
  ],
  "sterile-surgical-drape-pack": [
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Operating_room_activity_150702-F-LP903-062.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/7/77/Meningitis_-_Lumbar_puncture.jpg",
  ],
  "cesarean-section-drape-pack": [
    "https://upload.wikimedia.org/wikipedia/commons/d/dc/Joint_Readiness_Training_Center_140117-F-XL333-804.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/7/77/Meningitis_-_Lumbar_puncture.jpg",
  ],
  "orthopedic-hip-arthroplasty-drape": [
    "https://upload.wikimedia.org/wikipedia/commons/d/d0/Joint_Readiness_Training_Center_140117-F-XL333-836.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/2/2d/Operating_room_activity_150702-F-LP903-062.jpg",
  ],
  "reinforced-surgical-gown-aami-l4": [
    "https://upload.wikimedia.org/wikipedia/commons/a/a5/Iranian_surgical_technologist_with_hijab_02.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/f/fe/A_doctor_wearing_personal_protective_equipment_for_treating_patients_with_COVID-19.jpg",
  ],
  "disposable-isolation-gown-l2": [
    "https://upload.wikimedia.org/wikipedia/commons/0/0b/Gown%2C_isolation%2C_939973_001.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/2/21/PPE_California_Government_Public_Health_2025_018.jpg",
  ],
  "scrub-suit-disposable-sms": [
    "https://upload.wikimedia.org/wikipedia/commons/6/6a/A_set_of_light_blue_scrubs.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/8/8d/Disp-med-ppe.jpg",
  ],
  "reusable-hospital-bedsheet-cotton": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Prze%C5%9Bcierad%C5%82o.jpg/1280px-Prze%C5%9Bcierad%C5%82o.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/9/92/Bettzeug_Fenster_Aschbach%2C_Schl%C3%BCsselfeld.JPG",
  ],
  "waterproof-mattress-protector-hospital": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Madrasskydd.JPG/1280px-Madrasskydd.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/9/92/Bettzeug_Fenster_Aschbach%2C_Schl%C3%BCsselfeld.JPG",
  ],
  "mayo-stand-cover-sterile": [
    "https://upload.wikimedia.org/wikipedia/commons/7/75/US_Navy_040907-N-5134H-001_Hospital_Corpsman_Second_Class_Eric_Tooneo%2C_right%2C_and_Hospitalman_Matt_Winchester%2C_left%2C_place_sterile_covers_over_the_light_handles.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/4/41/Medical_tray_on_a_trolley.jpg",
  ],
  "patient-transfer-draw-sheet": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Prze%C5%9Bcierad%C5%82o.jpg/1280px-Prze%C5%9Bcierad%C5%82o.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/8/80/Gst_Room_Bedding_%282284499076%29.jpg",
  ],
  "mayo-hegar-needle-holder-18cm": [
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Naaldvoerder_Mayo-hegar.jpg/1280px-Naaldvoerder_Mayo-hegar.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/0/03/Ig%C5%82otrzymacz_Hegar.jpg",
  ],
  "crile-wood-needle-holder-15cm": [
    "https://upload.wikimedia.org/wikipedia/commons/0/02/Needle_holder_02.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/c/cf/Nadelhalter_01.JPG",
  ],
  "adson-brown-tissue-forceps-12cm": [
    "https://upload.wikimedia.org/wikipedia/commons/c/c4/Debakey_forceps.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/e6/Forceps_%28PSF%29.png",
  ],
  "kelly-hemostat-forceps-curved-14cm": [
    "https://upload.wikimedia.org/wikipedia/commons/9/93/Hemostatic_forceps%2C_grooved_bent_with_box_lock_01.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/e/ec/Hemostat_01.jpg",
  ],
  "allison-tissue-forceps-15cm": [
    "https://upload.wikimedia.org/wikipedia/commons/f/f1/Hemostat_Clamp.JPG",
    "https://upload.wikimedia.org/wikipedia/commons/4/49/Pinza_kocher.jpg",
  ],
  "metzenbaum-dissecting-scissors-18cm": [
    "https://upload.wikimedia.org/wikipedia/commons/8/8b/Metzenbaum_scissors.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/0/01/Metzenbaum_scissors_04.jpg",
  ],
  "weitlaner-retractor-16-5cm": [
    "https://upload.wikimedia.org/wikipedia/commons/2/2b/Weitlaner_Retraktor.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/d/de/Dissection_tools.jpg",
  ],
  "langenbeck-retractor-21cm": [
    "https://upload.wikimedia.org/wikipedia/commons/d/de/Dissection_tools.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/2/2b/Weitlaner_Retraktor.jpg",
  ],
  "minor-surgery-instrument-tray-28pc": [
    "https://upload.wikimedia.org/wikipedia/commons/5/5b/Circumcision_instruments_on_green_cloth_in_tray_2_-_centered.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/4/41/Medical_tray_on_a_trolley.jpg",
  ],
  "suture-removal-tray-sterile-kit": [
    "https://upload.wikimedia.org/wikipedia/commons/4/41/Medical_tray_on_a_trolley.jpg",
    "https://upload.wikimedia.org/wikipedia/commons/1/14/Autopsy_instruments.jpg",
  ],
}

export const SEED_PRODUCTS: SeedProduct[] = [
  // =========================================================================
  // 1. SYRINGES (11 items)
  // =========================================================================
  {
    slug: "luer-lock-syringe-5ml",
    sku: "MV-SYR-005",
    name: "Luer-Lock Syringe 5ml",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Luer-Lock",
    complianceBadge: "ISO 7886-1",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "EO sterilized, latex-free polypropylene barrel. 100 units per box.",
    fullDescription:
      "Three-part 5ml Luer-Lock hypodermic syringe featuring a medical-grade polypropylene barrel, high-contrast graduation markings, and a silicone-lubricated double-seal elastomer plunger for zero-leakage aspiration.",
    moq: "50 boxes",
    packSize: "100 units / box · 2,000 units / carton",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["luer-lock-syringe-5ml"],
    variants: [
      {
        id: "v-1a",
        label: "Standard 5ml Box (100 units)",
        sku: "MV-SYR-005-100",
      },
      {
        id: "v-1b",
        label: "Hospital Master Carton (2,000 units)",
        sku: "MV-SYR-005-2K",
      },
      {
        id: "v-1c",
        label: "Institutional Pallet (40,000 units)",
        sku: "MV-SYR-005-40K",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 7886-1 / CE Class Is" },
      { label: "Sterilization", value: "Ethylene Oxide (EO) · SAL 10⁻⁶" },
      {
        label: "Barrel Material",
        value: "Medical-grade Polypropylene (Latex-Free)",
      },
      { label: "Shelf Life", value: "60 Months from manufacture" },
    ],
    clinicalApplications: [
      "Hospital inpatient medication administration and IV bolus delivery.",
      "Pharmaceutical cleanroom compounding and sterile fluid transfer.",
    ],
  },
  {
    slug: "luer-lock-syringe-2ml",
    sku: "MV-SYR-002",
    name: "Luer-Lock Syringe 2ml",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Luer-Lock",
    complianceBadge: "ISO 7886-1",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Low-dead-space 2ml Luer-Lock syringe for precise low-volume dosing.",
    fullDescription:
      "Precision 2ml three-part Luer-Lock syringe engineered with bold 0.1ml graduations and a secure threaded collar for leak-free needle or tubing engagement.",
    moq: "50 boxes",
    packSize: "100 units / box · 2,400 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["luer-lock-syringe-2ml"],
    variants: [
      {
        id: "v-syr2-a",
        label: "Standard Box (100 units)",
        sku: "MV-SYR-002-100",
      },
      {
        id: "v-syr2-b",
        label: "Master Carton (2,400 units)",
        sku: "MV-SYR-002-2400",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 7886-1 / ISO 80369-7" },
      { label: "Sterilization", value: "EO Gas · SAL 10⁻⁶" },
      { label: "Dead Space", value: "< 0.04 ml" },
      { label: "Shelf Life", value: "60 Months" },
    ],
    clinicalApplications: [
      "Pediatric and oncology low-volume dose preparation.",
      "Intramuscular and intravenous bolus injection.",
    ],
  },
  {
    slug: "luer-lock-syringe-10ml",
    sku: "MV-SYR-010",
    name: "Luer-Lock Syringe 10ml",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Luer-Lock",
    complianceBadge: "ISO 7886-1",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Crystal-clear 10ml Luer-Lock barrel with smooth plunger glide.",
    fullDescription:
      "Heavy-duty 10ml Luer-Lock hypodermic syringe built for IV flushing, contrast dilution, and multi-dose hospital pharmacy preparation with anti-disengagement plunger stop.",
    moq: "40 boxes",
    packSize: "100 units / box · 1,200 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["luer-lock-syringe-10ml"],
    variants: [
      {
        id: "v-syr10-a",
        label: "Standard Box (100 units)",
        sku: "MV-SYR-010-100",
      },
      {
        id: "v-syr10-b",
        label: "Master Carton (1,200 units)",
        sku: "MV-SYR-010-1200",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 7886-1 / CE Class Is" },
      { label: "Graduations", value: "0.2 ml increments" },
      { label: "Latex Content", value: "100% Latex-Free / DEHP-Free" },
    ],
    clinicalApplications: [
      "Saline catheter flushing and central line maintenance.",
      "Diagnostic radiology contrast drawing.",
    ],
  },
  {
    slug: "luer-lock-syringe-20ml",
    sku: "MV-SYR-020",
    name: "Luer-Lock Syringe 20ml",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Luer-Lock",
    complianceBadge: "ISO 7886-1",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Eccentric/central Luer-Lock 20ml syringe for high-volume aspiration.",
    fullDescription:
      "Wide-flange 20ml Luer-Lock syringe with ribbed finger grips designed for controlled pressure infusion and rapid aseptic transfer in compounding pharmacies.",
    moq: "30 boxes",
    packSize: "50 units / box · 600 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["luer-lock-syringe-20ml"],
    variants: [
      {
        id: "v-syr20-a",
        label: "Standard Box (50 units)",
        sku: "MV-SYR-020-50",
      },
      {
        id: "v-syr20-b",
        label: "Master Carton (600 units)",
        sku: "MV-SYR-020-600",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 7886-1" },
      { label: "Graduations", value: "1.0 ml increments" },
      { label: "Sterilization", value: "EO Gas Sterilized" },
    ],
    clinicalApplications: [
      "Sterile compounding and parenteral nutrition admixture.",
      "Large-volume wound irrigation and aspiration.",
    ],
  },
  {
    slug: "luer-lock-syringe-50ml",
    sku: "MV-SYR-050",
    name: "Luer-Lock Syringe 50ml (Perfusor)",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Luer-Lock",
    complianceBadge: "ISO 7886-2",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Syringe pump compatible 50/60ml Luer-Lock perfusor syringe.",
    fullDescription:
      "Calibrated 50/60ml three-part Luer-Lock perfusor syringe validated for ICU infusion pumps, featuring ultra-consistent barrel inner diameter and low breakaway friction.",
    moq: "25 boxes",
    packSize: "50 units / box · 400 units / carton",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["luer-lock-syringe-50ml"],
    variants: [
      {
        id: "v-syr50-a",
        label: "Clear Barrel Box (50 units)",
        sku: "MV-SYR-050-50",
      },
      {
        id: "v-syr50-b",
        label: "Amber UV-Protected (50 units)",
        sku: "MV-SYR-050-AMB",
      },
    ],
    specifications: [
      {
        label: "Regulatory Standard",
        value: "ISO 7886-2 (Power-Driven Pumps)",
      },
      { label: "Capacity", value: "50 ml (graduated to 60 ml)" },
      { label: "Tip Configuration", value: "Central Luer-Lock" },
    ],
    clinicalApplications: [
      "ICU vasopressor and sedative continuous infusion.",
      "Operating room syringe pump anesthesia delivery.",
    ],
  },
  {
    slug: "luer-slip-syringe-1ml-tuberculin",
    sku: "MV-SYR-101",
    name: "Tuberculin Luer-Slip Syringe 1ml",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Luer-Slip",
    complianceBadge: "ISO 7886-1",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Fine-scale 0.01ml graduation tuberculin syringe with minimal waste.",
    fullDescription:
      "Slender 1ml central Luer-Slip syringe with razor-sharp 0.01ml black ink graduations for intradermal testing, vaccine micro-dosing, and neonatal pharmacology.",
    moq: "50 boxes",
    packSize: "100 units / box · 3,000 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["luer-slip-syringe-1ml-tuberculin"],
    variants: [
      {
        id: "v-syr101-a",
        label: "Without Needle (100 units)",
        sku: "MV-SYR-101-100",
      },
      {
        id: "v-syr101-b",
        label: 'With 26G×1/2" Needle (100 units)',
        sku: "MV-SYR-101-26G",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 7886-1" },
      { label: "Graduations", value: "0.01 ml increments" },
      { label: "Dead Space", value: "Low dead space plunger tip" },
    ],
    clinicalApplications: [
      "PPD/Mantoux tuberculin skin testing.",
      "Allergy desensitization and neonatal micro-dosing.",
    ],
  },
  {
    slug: "luer-slip-syringe-3ml",
    sku: "MV-SYR-103",
    name: "Luer-Slip Syringe 3ml",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Luer-Slip",
    complianceBadge: "ISO 7886-1",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Smooth central Luer-Slip 3ml syringe for routine ward injections.",
    fullDescription:
      "Cost-efficient 3ml three-part Luer-Slip syringe individually sealed in peel-open blister packs with tamper-evident sterilization lot coding.",
    moq: "60 boxes",
    packSize: "100 units / box · 2,400 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["luer-slip-syringe-3ml"],
    variants: [
      {
        id: "v-syr103-a",
        label: "Standard Box (100 units)",
        sku: "MV-SYR-103-100",
      },
      {
        id: "v-syr103-b",
        label: "Institutional Case (2,400 units)",
        sku: "MV-SYR-103-2400",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 7886-1" },
      { label: "Tip Type", value: "Central 6% Luer-Slip" },
      { label: "Shelf Life", value: "60 Months" },
    ],
    clinicalApplications: [
      "General hospital ward IM and IV medication delivery.",
      "Outpatient clinic immunization programs.",
    ],
  },
  {
    slug: "luer-slip-syringe-5ml-eccentric",
    sku: "MV-SYR-105",
    name: "Luer-Slip Syringe 5ml (Eccentric Tip)",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Luer-Slip",
    complianceBadge: "ISO 7886-1",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Offset eccentric Luer-Slip tip for shallow-angle venipuncture.",
    fullDescription:
      "5ml hypodermic syringe featuring an offset eccentric nozzle that allows near-parallel needle insertion during blood collection and peripheral venous access.",
    moq: "50 boxes",
    packSize: "100 units / box · 2,000 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["luer-slip-syringe-5ml-eccentric"],
    variants: [
      {
        id: "v-syr105-a",
        label: "Standard Box (100 units)",
        sku: "MV-SYR-105-100",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 7886-1" },
      { label: "Nozzle", value: "Eccentric Luer-Slip" },
      { label: "Material", value: "Polypropylene / Elastomer Seal" },
    ],
    clinicalApplications: [
      "Difficult venous access blood sampling.",
      "Low-angle peripheral IV administration.",
    ],
  },
  {
    slug: "auto-disable-safety-syringe-0-5ml",
    sku: "MV-SYR-205",
    name: "Auto-Disable Safety Syringe 0.5ml",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Safety Syringes",
    complianceBadge: "WHO PQS / ISO 7886-3",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Single-use fixed-dose immunization syringe with auto-lock plunger.",
    fullDescription:
      "WHO-compliant 0.5ml auto-disable syringe engineered for public health vaccination campaigns, irreversibly locking the plunger after a single full injection stroke.",
    moq: "100 boxes",
    packSize: "100 units / box · 3,000 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["auto-disable-safety-syringe-0-5ml"],
    variants: [
      {
        id: "v-syr205-a",
        label: 'With 23G×1" Fixed Needle',
        sku: "MV-SYR-205-23G",
      },
      {
        id: "v-syr205-b",
        label: 'With 25G×5/8" Fixed Needle',
        sku: "MV-SYR-205-25G",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 7886-3 / WHO PQS" },
      { label: "Safety Mechanism", value: "Automatic Plunger Lock" },
      { label: "Dose Volume", value: "Fixed 0.5 ml" },
    ],
    clinicalApplications: [
      "National immunization and institutional vaccination drives.",
      "Prevention of syringe reuse and bloodborne transmission.",
    ],
  },
  {
    slug: "retractable-safety-syringe-3ml",
    sku: "MV-SYR-213",
    name: "Retractable Safety Syringe 3ml",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Safety Syringes",
    complianceBadge: "ISO 23908",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Spring-assisted needle retraction prevents needlestick injuries.",
    fullDescription:
      "OSHA-compliant 3ml safety syringe allowing one-handed needle retraction into the barrel immediately upon injection completion, protecting frontline clinicians.",
    moq: "40 boxes",
    packSize: "100 units / box · 1,600 units / carton",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["retractable-safety-syringe-3ml"],
    variants: [
      {
        id: "v-syr213-a",
        label: '22G×1.5" Retractable',
        sku: "MV-SYR-213-22G",
      },
      { id: "v-syr213-b", label: '23G×1" Retractable', sku: "MV-SYR-213-23G" },
    ],
    specifications: [
      {
        label: "Regulatory Standard",
        value: "ISO 23908 Sharps Injury Protection",
      },
      { label: "Activation", value: "Passive / One-handed post-dose" },
      { label: "Sterilization", value: "EO Gas Sterilized" },
    ],
    clinicalApplications: [
      "Emergency departments and high-acuity acute care wards.",
      "Infectious disease isolation unit medication delivery.",
    ],
  },
  {
    slug: "insulin-syringe-u100-1ml",
    sku: "MV-SYR-301",
    name: "Insulin Syringe U-100 1ml (31G)",
    categorySlug: "syringes",
    categoryName: "Syringes",
    subcategory: "Insulin",
    complianceBadge: "ISO 8537",
    sterilizationMethod: "Gamma Irradiated",
    shortDescription:
      "Ultra-fine 31G×8mm integrated needle with zero dead space.",
    fullDescription:
      "U-100 1ml insulin syringe featuring a triple-beveled silicone-coated 31G stainless needle permanently bonded to eliminate residual insulin waste and minimize patient discomfort.",
    moq: "50 boxes",
    packSize: "100 units / box · 2,000 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["insulin-syringe-u100-1ml"],
    variants: [
      { id: "v-syr301-a", label: "1ml U-100 · 31G×8mm", sku: "MV-SYR-301-1ML" },
      {
        id: "v-syr301-b",
        label: "0.5ml U-100 · 31G×6mm",
        sku: "MV-SYR-301-05ML",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 8537" },
      { label: "Needle Gauge", value: "31G Ultra-Fine Triple Bevel" },
      { label: "Color Cap", value: "Standard U-100 Orange" },
    ],
    clinicalApplications: [
      "Inpatient glycemic management and endocrinology clinics.",
      "Long-term care facility subcutaneous insulin dosing.",
    ],
  },

  // =========================================================================
  // 2. CSSD PRODUCTS (11 items)
  // =========================================================================
  {
    slug: "bowie-dick-test-pack",
    sku: "MV-CSS-104",
    name: "Autoclave Bowie-Dick Test Pack",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Bowie-Dick Packs",
    complianceBadge: "ISO 11140-4",
    sterilizationMethod: "Steam Autoclave",
    shortDescription:
      "ISO 11140-4 steam penetration verification. 20 packs per case.",
    fullDescription:
      "Single-use daily monitoring pack engineered to detect residual air and non-condensable gases in pre-vacuum steam sterilizers operating at 134°C for 3.5 minutes.",
    moq: "50 packs",
    packSize: "20 packs / case",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["bowie-dick-test-pack"],
    variants: [
      {
        id: "v-2a",
        label: "Standard 134°C Pack (20 packs / case)",
        sku: "MV-CSS-104-20",
      },
      {
        id: "v-2b",
        label: "Hospital Bulk Carton (60 packs)",
        sku: "MV-CSS-104-60",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 11140-4 / EN 867-4" },
      { label: "Operating Cycle", value: "134°C · 3.5 Minutes (Pre-Vacuum)" },
      {
        label: "Indicator Chemistry",
        value: "Lead-free, non-toxic water-based ink",
      },
    ],
    clinicalApplications: [
      "Daily morning qualification of hospital CSSD pre-vacuum steam sterilizers.",
      "Post-maintenance autoclave validation.",
    ],
  },
  {
    slug: "bowie-dick-helix-pcd-kit",
    sku: "MV-CSS-109",
    name: "Bowie-Dick Helix PCD Test Kit",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Bowie-Dick Packs",
    complianceBadge: "EN 867-5",
    sterilizationMethod: "Steam Autoclave",
    shortDescription:
      "Hollow-load process challenge device with 250 indicator strips.",
    fullDescription:
      "Reusable PTFE helix coil paired with 250 Class 2 chemical indicator strips engineered to simulate narrow-lumen surgical instruments during vacuum-assisted steam cycles.",
    moq: "10 kits",
    packSize: "1 Helix PCD + 250 strips / kit",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["bowie-dick-helix-pcd-kit"],
    variants: [
      {
        id: "v-css109-a",
        label: "Complete Starter Kit (250 strips)",
        sku: "MV-CSS-109-KIT",
      },
      {
        id: "v-css109-b",
        label: "Refill Indicator Strips (500 strips)",
        sku: "MV-CSS-109-REF",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "EN 867-5 / ISO 11140-1" },
      { label: "Cycle Range", value: "134°C · 3.5–4.0 min" },
    ],
    clinicalApplications: [
      "Daily hollow-load penetration verification in ophthalmic and dental CSSD.",
    ],
  },
  {
    slug: "tyvek-sterilization-reel",
    sku: "MV-CSS-118",
    name: "Tyvek Sterilization Reel",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Sterilization Pouches",
    complianceBadge: "ISO 11607",
    sterilizationMethod: "Plasma & EO Gas",
    shortDescription: "200mm × 100m plasma & EO compatible gusseted reel.",
    fullDescription:
      "High-strength DuPont Tyvek 1073B medical-grade sterilization reel with transparent multi-layer PET/PE film and dual chemical indicators for hydrogen peroxide plasma and EO gas sterilization.",
    moq: "20 rolls",
    packSize: "200mm × 100m / roll",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["tyvek-sterilization-reel"],
    variants: [
      { id: "v-3a", label: "200mm × 100m Flat Reel", sku: "MV-CSS-118-200" },
      {
        id: "v-3b",
        label: "300mm × 100m Gusseted Reel",
        sku: "MV-CSS-118-300",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 11607-1 / EN 868-5" },
      { label: "Compatibility", value: "VH2O2 Plasma & EO Gas" },
      { label: "Seal Strength", value: "> 1.5 N / 15mm" },
    ],
    clinicalApplications: [
      "Packaging delicate endoscopic and microsurgical instruments.",
    ],
  },
  {
    slug: "self-seal-sterilization-pouches-90x260",
    sku: "MV-CSS-120",
    name: "Self-Seal Sterilization Pouches (90×260mm)",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Sterilization Pouches",
    complianceBadge: "EN 868-5",
    sterilizationMethod: "Steam & EO Gas",
    shortDescription:
      "Peel-and-stick sterile barrier pouches with triple-line heat seal.",
    fullDescription:
      "Medical-grade 60gsm kraft paper laminated to tinted blue CPP/PET film with built-in internal and external Class 1 steam/EO indicators for fast clinic instrument packaging.",
    moq: "20 boxes",
    packSize: "200 pouches / box · 10 boxes / case",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["self-seal-sterilization-pouches-90x260"],
    variants: [
      {
        id: "v-css120-a",
        label: "90×260mm Box (200 pouches)",
        sku: "MV-CSS-120-90",
      },
      {
        id: "v-css120-b",
        label: "135×280mm Box (200 pouches)",
        sku: "MV-CSS-120-135",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "EN 868-5 / ISO 11607-1" },
      { label: "Paper Weight", value: "60 gsm Wet-Strength Medical Paper" },
    ],
    clinicalApplications: [
      "Outpatient procedure kits and individual surgical tool sterilization.",
    ],
  },
  {
    slug: "flat-sterilization-reel-100mm",
    sku: "MV-CSS-122",
    name: "Steam Flat Sterilization Reel (100mm×200m)",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Sterilization Pouches",
    complianceBadge: "ISO 11607-1",
    sterilizationMethod: "Steam & EO Gas",
    shortDescription:
      "70gsm medical paper flat roll with clean peel fiber-free opening.",
    fullDescription:
      "Economical bulk flat sterilization reel compatible with rotary impulse sealers, displaying clear color transition indicators for both steam (brown) and EO (yellow).",
    moq: "15 rolls",
    packSize: "100mm × 200m / roll",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["flat-sterilization-reel-100mm"],
    variants: [
      { id: "v-css122-a", label: "100mm × 200m Roll", sku: "MV-CSS-122-100" },
      { id: "v-css122-b", label: "150mm × 200m Roll", sku: "MV-CSS-122-150" },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 11607-1" },
      { label: "Film", value: "Multi-layer Blue PET/CPP" },
    ],
    clinicalApplications: ["High-throughput hospital CSSD wrapping lines."],
  },
  {
    slug: "class-5-integrator-strip",
    sku: "MV-CSS-126",
    name: "Class 5 Integrator Strip",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Chemical Integrators",
    complianceBadge: "ISO 11140-1 Class 5",
    sterilizationMethod: "Steam Autoclave",
    shortDescription:
      "Moving-front steam chemical integrator. 250 strips per box.",
    fullDescription:
      "Type 5 moving-front chemical integrator strip reacting to all critical steam sterilization variables (time, temperature, and saturated steam quality) across 121°C–135°C cycles.",
    moq: "40 boxes",
    packSize: "250 strips / box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["class-5-integrator-strip"],
    variants: [
      { id: "v-4a", label: "Standard Box (250 strips)", sku: "MV-CSS-126-250" },
      { id: "v-4b", label: "CSSD Case (2,500 strips)", sku: "MV-CSS-126-2500" },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 11140-1 Type 5" },
      { label: "Temperature Range", value: "121°C to 135°C" },
    ],
    clinicalApplications: [
      "Internal pack monitoring for wrapped surgical trays.",
    ],
  },
  {
    slug: "class-6-emulating-indicator-card",
    sku: "MV-CSS-128",
    name: "Class 6 Emulating Indicator Card",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Chemical Integrators",
    complianceBadge: "ISO 11140-1 Class 6",
    sterilizationMethod: "Steam Autoclave",
    shortDescription:
      "Cycle-specific 134°C/3.5min emulating indicator with adhesive backing.",
    fullDescription:
      "Precision Type 6 chemical emulating indicator calibrated for exact pre-vacuum steam cycles, with removable documentation strip for CSSD traceability logbooks.",
    moq: "30 boxes",
    packSize: "200 cards / box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["class-6-emulating-indicator-card"],
    variants: [
      {
        id: "v-css128-a",
        label: "134°C / 3.5 min (200 cards)",
        sku: "MV-CSS-128-35",
      },
      {
        id: "v-css128-b",
        label: "134°C / 18 min Prion (200 cards)",
        sku: "MV-CSS-128-18",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 11140-1 Type 6" },
      { label: "Color Shift", value: "Yellow to Dark Blue/Black" },
    ],
    clinicalApplications: [
      "Implant load verification and prion-cycle monitoring.",
    ],
  },
  {
    slug: "autoclave-tape-19mm",
    sku: "MV-CSS-131",
    name: "Autoclave Tape 19mm",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Indicator Tapes",
    complianceBadge: "Lead-Free",
    sterilizationMethod: "Steam Autoclave",
    shortDescription:
      "Lead-free steam exposure indicator tape. 48 rolls per case.",
    fullDescription:
      "Crepe-paper autoclave process indicator tape with high-tack medical adhesive that adheres securely to SMS wraps, linen, and paper pouches without leaving residue.",
    moq: "10 cases",
    packSize: "48 rolls / case (19mm × 50m)",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["autoclave-tape-19mm"],
    variants: [
      { id: "v-5a", label: "19mm × 50m Case (48 rolls)", sku: "MV-CSS-131-19" },
      { id: "v-5b", label: "25mm × 50m Case (36 rolls)", sku: "MV-CSS-131-25" },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 11140-1 Type 1" },
      { label: "Indicator Formulation", value: "100% Lead-Free & Latex-Free" },
    ],
    clinicalApplications: [
      "External pack sealing and visual steam exposure differentiation.",
    ],
  },
  {
    slug: "eo-gas-indicator-tape-19mm",
    sku: "MV-CSS-134",
    name: "EO Gas Process Indicator Tape 19mm",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Indicator Tapes",
    complianceBadge: "ISO 11140-1 Type 1",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Blue-to-yellow/green EO exposure indicator tape for low-temp packs.",
    fullDescription:
      "Dedicated ethylene oxide sterilization tape that transitions clearly after exposure to EO gas, compatible with woven linen, SMS drapes, and plastic wraps.",
    moq: "10 cases",
    packSize: "36 rolls / case (19mm × 50m)",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["eo-gas-indicator-tape-19mm"],
    variants: [
      {
        id: "v-css134-a",
        label: "19mm × 50m Case (36 rolls)",
        sku: "MV-CSS-134-19",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 11140-1 Type 1" },
      { label: "Cycle", value: "Ethylene Oxide (EO)" },
    ],
    clinicalApplications: [
      "Low-temperature EO sterilization batch identification.",
    ],
  },
  {
    slug: "biological-indicator-rapid-24min",
    sku: "MV-CSS-140",
    name: "Rapid Readout Biological Indicator (Steam)",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Chemical Integrators",
    complianceBadge: "ISO 11138-3",
    sterilizationMethod: "Steam Autoclave",
    shortDescription:
      "Geobacillus stearothermophilus self-contained spore vial (10⁶).",
    fullDescription:
      "Self-contained biological indicator vial calibrated with 10⁶ Geobacillus stearothermophilus spores providing dual rapid enzymatic fluorescence readout in 24 minutes.",
    moq: "10 boxes",
    packSize: "50 vials / box",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["biological-indicator-rapid-24min"],
    variants: [
      { id: "v-css140-a", label: "Box of 50 Vials", sku: "MV-CSS-140-50" },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 11138-3" },
      {
        label: "Spore Population",
        value: "10⁶ Geobacillus stearothermophilus",
      },
      { label: "Readout Time", value: "24 min Rapid / 24 hr Visual" },
    ],
    clinicalApplications: [
      "Implant load release qualification in hospital CSSD.",
    ],
  },
  {
    slug: "rigid-sterilization-container-din",
    sku: "MV-CSS-155",
    name: "Rigid Aluminum Sterilization Container (DIN)",
    categorySlug: "cssd-products",
    categoryName: "CSSD Products",
    subcategory: "Bowie-Dick Packs",
    complianceBadge: "EN 868-8",
    sterilizationMethod: "Steam Autoclave",
    shortDescription:
      "Anodized DIN 1/1 instrument cassette with replaceable PTFE filters.",
    fullDescription:
      "Durable anodized aluminum sterilization container featuring dual-locking latches, silicone gasket seal, and tamper-evident filter retainers for zero-tear instrument storage.",
    moq: "5 units",
    packSize: "Individual boxed container with wire basket",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["rigid-sterilization-container-din"],
    variants: [
      {
        id: "v-css155-a",
        label: "DIN 1/1 · 135mm Height",
        sku: "MV-CSS-155-135",
      },
      {
        id: "v-css155-b",
        label: "DIN 1/1 · 200mm Height",
        sku: "MV-CSS-155-200",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "EN 868-8 / ISO 11607" },
      { label: "Dimensions", value: "580 × 280 × 135 mm" },
    ],
    clinicalApplications: [
      "Orthopedic and general surgery instrument set reprocessing.",
    ],
  },

  // =========================================================================
  // 3. CONSUMER DISPOSABLES (10 items)
  // =========================================================================
  {
    slug: "nitrile-examination-gloves",
    sku: "MV-DSP-210",
    name: "Nitrile Examination Gloves",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "Examination Gloves",
    complianceBadge: "EN 455 / ASTM D6319",
    sterilizationMethod: "Non-Sterile / AQL 1.5",
    shortDescription:
      "Powder-free medical grade nitrile gloves, textured fingertips. 100 gloves/box.",
    fullDescription:
      "Accelerator-free, powder-free cobalt nitrile examination gloves tested against chemotherapy permeation and puncture resistance for hospital wards and pharmaceutical labs.",
    moq: "100 boxes",
    packSize: "100 gloves / box · 10 boxes / case",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["nitrile-examination-gloves"],
    variants: [
      {
        id: "v-6a",
        label: "Size Medium Case (1,000 gloves)",
        sku: "MV-DSP-210-M",
      },
      {
        id: "v-6b",
        label: "Size Large Case (1,000 gloves)",
        sku: "MV-DSP-210-L",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "EN 455 Parts 1–4 / ASTM D6319" },
      { label: "AQL Rating", value: "1.5 Pin-hole Free" },
      { label: "Palm Thickness", value: "0.10 mm (4 mil)" },
    ],
    clinicalApplications: [
      "General clinical examination, phlebotomy, and ICU patient care.",
    ],
  },
  {
    slug: "sterile-latex-surgical-gloves",
    sku: "MV-DSP-214",
    name: "Sterile Latex Surgical Gloves (Powder-Free)",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "Examination Gloves",
    complianceBadge: "EN 455 / ISO 10282",
    sterilizationMethod: "Gamma Irradiated",
    shortDescription: "Anatomically curved micro-textured OR gloves, AQL 0.65.",
    fullDescription:
      "Polymer-coated powder-free natural rubber latex surgical gloves with beaded cuff and micro-roughened grip for secure instrument handling in wet operating fields.",
    moq: "20 boxes",
    packSize: "50 pairs / box · 6 boxes / case",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["sterile-latex-surgical-gloves"],
    variants: [
      { id: "v-dsp214-a", label: "Size 7.0 (50 pairs)", sku: "MV-DSP-214-70" },
      { id: "v-dsp214-b", label: "Size 7.5 (50 pairs)", sku: "MV-DSP-214-75" },
      { id: "v-dsp214-c", label: "Size 8.0 (50 pairs)", sku: "MV-DSP-214-80" },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 10282 / EN 455" },
      { label: "AQL Rating", value: "0.65 Surgical Grade" },
    ],
    clinicalApplications: [
      "General, orthopedic, and cardiovascular sterile surgery.",
    ],
  },
  {
    slug: "iv-infusion-set-vented",
    sku: "MV-DSP-221",
    name: "Vented IV Infusion Set (20 drops/ml)",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "IV Infusion",
    complianceBadge: "ISO 8536-4",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "DEHP-free gravity infusion line with 15-micron fluid filter.",
    fullDescription:
      "Vented macro-drip IV administration set with hydrophobic air vent, precision roller clamp, needle-free Y-injection port, and rotating Luer-Lock connector.",
    moq: "10 boxes",
    packSize: "50 sets / box · 500 sets / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["iv-infusion-set-vented"],
    variants: [
      {
        id: "v-dsp221-a",
        label: "Standard Box (50 sets)",
        sku: "MV-DSP-221-50",
      },
      {
        id: "v-dsp221-b",
        label: "Master Carton (500 sets)",
        sku: "MV-DSP-221-500",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 8536-4" },
      { label: "Drop Factor", value: "20 drops/ml" },
      { label: "Tubing Length", value: "180 cm DEHP-Free PVC" },
    ],
    clinicalApplications: [
      "Inpatient IV fluid resuscitation and antibiotic infusions.",
    ],
  },
  {
    slug: "iv-cannula-with-wings-20g",
    sku: "MV-DSP-225",
    name: "Safety IV Cannula with Wings (20G)",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "IV Infusion",
    complianceBadge: "ISO 10555-5",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Radiopaque PUR catheter with passive needle-guard safety clip.",
    fullDescription:
      "Color-coded pink 20G peripheral IV catheter featuring a flashback chamber, silicone-coated triple-bevel introducer needle, and automatic sharps-shielding clip.",
    moq: "20 boxes",
    packSize: "50 units / box · 1,000 units / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["iv-cannula-with-wings-20g"],
    variants: [
      { id: "v-dsp225-a", label: "20G Pink (50 units)", sku: "MV-DSP-225-20G" },
      { id: "v-dsp225-b", label: "22G Blue (50 units)", sku: "MV-DSP-225-22G" },
      {
        id: "v-dsp225-c",
        label: "18G Green (50 units)",
        sku: "MV-DSP-225-18G",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "ISO 10555-5" },
      { label: "Flow Rate", value: "60 ml/min (20G)" },
    ],
    clinicalApplications: [
      "Emergency department and inpatient peripheral venous access.",
    ],
  },
  {
    slug: "three-way-stopcock-lipid-resistant",
    sku: "MV-DSP-228",
    name: "Three-Way Stopcock (Lipid Resistant)",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "IV Infusion",
    complianceBadge: "ISO 80369-7",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "360° rotating polycarbonate manifold rated up to 4.5 bar.",
    fullDescription:
      "Crystal-clear lipid-resistant 3-way stopcock with tactile arrow indicators, smooth low-torque tap, and leak-proof male/female Luer-Lock ports.",
    moq: "20 boxes",
    packSize: "100 units / box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["three-way-stopcock-lipid-resistant"],
    variants: [
      {
        id: "v-dsp228-a",
        label: "Blue Tap Standard (100 units)",
        sku: "MV-DSP-228-100",
      },
    ],
    specifications: [
      { label: "Pressure Rating", value: "Up to 4.5 bar" },
      { label: "Material", value: "Lipid-Resistant Polycarbonate" },
    ],
    clinicalApplications: [
      "Multi-drug ICU infusion lines and arterial pressure monitoring.",
    ],
  },
  {
    slug: "sterile-gauze-swabs-10x10",
    sku: "MV-DSP-232",
    name: "Sterile Gauze Swabs 10×10cm (12-Ply)",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "Wound Care",
    complianceBadge: "EN 14079",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "100% bleached absorbent cotton gauze, folded edges, 5 per pouch.",
    fullDescription:
      "High-absorbency 12-ply surgical cotton gauze swabs woven to 17-thread USP Type VII density with folded edges to prevent loose lint in surgical wounds.",
    moq: "30 boxes",
    packSize: "5 swabs / pouch · 20 pouches / box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["sterile-gauze-swabs-10x10"],
    variants: [
      {
        id: "v-dsp232-a",
        label: "Plain 10×10cm (100 swabs/box)",
        sku: "MV-DSP-232-PLN",
      },
      {
        id: "v-dsp232-b",
        label: "X-Ray Detectable (100 swabs/box)",
        sku: "MV-DSP-232-XRY",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "EN 14079 / BP" },
      { label: "Ply / Threads", value: "12-Ply · 17 Threads/cm²" },
    ],
    clinicalApplications: [
      "Wound debridement, blood absorption, and post-op dressing.",
    ],
  },
  {
    slug: "transparent-iv-dressing-6x7cm",
    sku: "MV-DSP-238",
    name: "Transparent Film IV Dressing (6×7cm)",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "Wound Care",
    complianceBadge: "ISO 13485",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Breathable waterproof PU film with notched catheter stabilization.",
    fullDescription:
      "Semi-permeable polyurethane film dressing offering an impermeable viral/bacterial barrier while allowing continuous visual inspection of IV insertion sites.",
    moq: "20 boxes",
    packSize: "100 dressings / box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["transparent-iv-dressing-6x7cm"],
    variants: [
      {
        id: "v-dsp238-a",
        label: "6×7cm Peripheral (100/box)",
        sku: "MV-DSP-238-67",
      },
      {
        id: "v-dsp238-b",
        label: "10×12cm Central Line (50/box)",
        sku: "MV-DSP-238-1012",
      },
    ],
    specifications: [
      { label: "MVTR", value: "> 1,200 g/m²/24h" },
      { label: "Adhesive", value: "Hypoallergenic Acrylic" },
    ],
    clinicalApplications: [
      "Peripheral IV and central venous catheter site protection.",
    ],
  },
  {
    slug: "surgical-mask-type-iir",
    sku: "MV-DSP-245",
    name: "3-Ply Surgical Mask (EN 14683 Type IIR)",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "PPE",
    complianceBadge: "EN 14683 Type IIR",
    sterilizationMethod: "Non-Sterile Cleanroom",
    shortDescription:
      "Fluid-resistant BFE ≥ 98% earloop medical mask. 50 masks/box.",
    fullDescription:
      "Soft ultrasonically welded 3-ply surgical face mask with meltblown filtration core tested for splash resistance at 16 kPa and low breathing delta-P.",
    moq: "40 boxes",
    packSize: "50 masks / box · 40 boxes / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["surgical-mask-type-iir"],
    variants: [
      {
        id: "v-dsp245-a",
        label: "Earloop Blue (2,000/carton)",
        sku: "MV-DSP-245-EAR",
      },
      {
        id: "v-dsp245-b",
        label: "Tie-On OR (2,000/carton)",
        sku: "MV-DSP-245-TIE",
      },
    ],
    specifications: [
      { label: "BFE", value: "≥ 98%" },
      { label: "Splash Resistance", value: "≥ 16.0 kPa" },
    ],
    clinicalApplications: [
      "Hospital wards, surgical suites, and GMP cleanroom entry.",
    ],
  },
  {
    slug: "ffp2-n95-particulate-respirator",
    sku: "MV-DSP-249",
    name: "FFP2 / N95 Particulate Respirator",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "PPE",
    complianceBadge: "EN 149 FFP2 / NIOSH",
    sterilizationMethod: "Non-Sterile",
    shortDescription:
      "5-layer flat-fold valveless respirator, PFE ≥ 95%. 20/box.",
    fullDescription:
      "Individually wrapped head-strap respirator featuring dual meltblown electret layers, foam nose cushion, and reliable facial seal for airborne isolation precautions.",
    moq: "30 boxes",
    packSize: "20 respirators / box · 24 boxes / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["ffp2-n95-particulate-respirator"],
    variants: [
      {
        id: "v-dsp249-a",
        label: "Standard Adult Box (20/box)",
        sku: "MV-DSP-249-20",
      },
    ],
    specifications: [
      { label: "Filtration", value: "≥ 95% NaCl & Paraffin Oil" },
      { label: "Standard", value: "EN 149:2001+A1:2009 FFP2 NR" },
    ],
    clinicalApplications: [
      "Airborne pathogen isolation and aerosol-generating procedures.",
    ],
  },
  {
    slug: "sterile-alcohol-prep-pads",
    sku: "MV-DSP-255",
    name: "70% Isopropyl Alcohol Prep Pads",
    categorySlug: "consumer-disposables",
    categoryName: "Consumer Disposables",
    subcategory: "Wound Care",
    complianceBadge: "USP Grade IPA",
    sterilizationMethod: "Gamma Irradiated",
    shortDescription:
      "Non-woven saturated skin antisepsis wipes. 200 foil sachets/box.",
    fullDescription:
      "Medium 30×60mm non-woven pads saturated with 70% v/v USP isopropyl alcohol and purified water in hermetic foil-lined packets for consistent evaporation-proof storage.",
    moq: "50 boxes",
    packSize: "200 pads / box · 50 boxes / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["sterile-alcohol-prep-pads"],
    variants: [
      {
        id: "v-dsp255-a",
        label: "Medium 30×60mm (200/box)",
        sku: "MV-DSP-255-200",
      },
      {
        id: "v-dsp255-b",
        label: "Large 60×60mm (100/box)",
        sku: "MV-DSP-255-LRG",
      },
    ],
    specifications: [
      { label: "Active Agent", value: "70% v/v Isopropyl Alcohol" },
      { label: "Packaging", value: "Hermetic Aluminum Foil Sachet" },
    ],
    clinicalApplications: [
      "Pre-injection skin preparation and IV hub disinfection.",
    ],
  },

  // =========================================================================
  // 4. HOSPITAL LINEN (10 items)
  // =========================================================================
  {
    slug: "sterile-surgical-drape-pack",
    sku: "MV-LIN-402",
    name: "Sterile Surgical Drape Pack",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Surgical Drapes",
    complianceBadge: "EN 13795 High Perf",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Fluid-impervious SMS universal laparotomy drape pack with reinforced fenestration.",
    fullDescription:
      "Multi-layer spunbond-meltblown-spunbond (SMS) surgical barrier drape pack engineered with absorbent fluid-control zones and low-linting edges for operating room infection control.",
    moq: "25 packs",
    packSize: "10 sterile packs / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["sterile-surgical-drape-pack"],
    variants: [
      {
        id: "v-7a",
        label: "Universal OR Drape Pack (10/carton)",
        sku: "MV-LIN-402-UNI",
      },
      {
        id: "v-7b",
        label: "Laparotomy Reinforced (10/carton)",
        sku: "MV-LIN-402-LAP",
      },
    ],
    specifications: [
      { label: "Regulatory Standard", value: "EN 13795 High Performance" },
      { label: "Material", value: "65 gsm SMS Non-Woven" },
    ],
    clinicalApplications: [
      "General, orthopedic, and abdominal operating room draping.",
    ],
  },
  {
    slug: "cesarean-section-drape-pack",
    sku: "MV-LIN-406",
    name: "Obstetric / C-Section Drape Pack",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Surgical Drapes",
    complianceBadge: "EN 13795 High Perf",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "360° fluid-collection pouch with integrated incise film fenestration.",
    fullDescription:
      "Complete sterile C-section pack containing main fenestrated drape with drainage port, baby receiving blanket, cord clamps, mayo stand cover, and absorbent hand towels.",
    moq: "15 packs",
    packSize: "6 sterile packs / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["cesarean-section-drape-pack"],
    variants: [
      {
        id: "v-lin406-a",
        label: "Standard C-Section Pack (6/carton)",
        sku: "MV-LIN-406-STD",
      },
    ],
    specifications: [
      { label: "Fluid Pouch", value: "Integrated 360° with suction port" },
      { label: "Standard", value: "EN 13795 High Performance" },
    ],
    clinicalApplications: [
      "Labor & delivery operating suites and obstetric procedures.",
    ],
  },
  {
    slug: "orthopedic-hip-arthroplasty-drape",
    sku: "MV-LIN-409",
    name: "Orthopedic Hip Arthroplasty Drape Set",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Surgical Drapes",
    complianceBadge: "EN 13795 High Perf",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Heavyweight impervious extremity drape with elastic cuff aperture.",
    fullDescription:
      "Engineered for high-fluid total joint replacement surgery with reinforced tri-laminate critical zones, Velcro line holders, and tear-resistant leg stockinettes.",
    moq: "10 packs",
    packSize: "5 sterile packs / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["orthopedic-hip-arthroplasty-drape"],
    variants: [
      {
        id: "v-lin409-a",
        label: "Hip U-Drape Set (5/carton)",
        sku: "MV-LIN-409-HIP",
      },
    ],
    specifications: [
      { label: "Material", value: "75 gsm Tri-Laminate SMS" },
      { label: "Sterilization", value: "EO Gas Sterilized" },
    ],
    clinicalApplications: [
      "Total hip/knee arthroplasty and trauma orthopedic ORs.",
    ],
  },
  {
    slug: "reinforced-surgical-gown-aami-l4",
    sku: "MV-LIN-414",
    name: "Reinforced Surgical Gown (AAMI Level 4)",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Isolation Gowns",
    complianceBadge: "AAMI PB70 Level 4",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Viral-impervious sterile gown with ultrasonic seam sealing.",
    fullDescription:
      "High-barrier surgical gown featuring breathable SMS back panels paired with poly-reinforced chest and sleeve zones meeting ASTM F1671 bloodborne pathogen protection.",
    moq: "20 cartons",
    packSize: "30 sterile gowns / carton",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["reinforced-surgical-gown-aami-l4"],
    variants: [
      {
        id: "v-lin414-a",
        label: "Size Large (30/carton)",
        sku: "MV-LIN-414-L",
      },
      { id: "v-lin414-b", label: "Size XL (30/carton)", sku: "MV-LIN-414-XL" },
    ],
    specifications: [
      { label: "Barrier Rating", value: "AAMI PB70 Level 4 (ASTM F1671)" },
      { label: "Includes", value: "2 Absorbent Hand Towels" },
    ],
    clinicalApplications: [
      "Long-duration vascular, orthopedic, and trauma surgeries.",
    ],
  },
  {
    slug: "disposable-isolation-gown-l2",
    sku: "MV-LIN-418",
    name: "Fluid-Resistant Isolation Gown (Level 2)",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Isolation Gowns",
    complianceBadge: "AAMI PB70 Level 2",
    sterilizationMethod: "Non-Sterile",
    shortDescription:
      "40gsm SMS yellow isolation gown with knitted elastic cuffs.",
    fullDescription:
      "Lightweight, breathable non-sterile isolation gown with neck Velcro closure and waist ties designed for routine contact precautions and ICU ward rounding.",
    moq: "10 cartons",
    packSize: "100 gowns / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["disposable-isolation-gown-l2"],
    variants: [
      {
        id: "v-lin418-a",
        label: "Universal Yellow (100/carton)",
        sku: "MV-LIN-418-YEL",
      },
      {
        id: "v-lin418-b",
        label: "Universal Blue (100/carton)",
        sku: "MV-LIN-418-BLU",
      },
    ],
    specifications: [
      { label: "Material", value: "40 gsm SMS Polypropylene" },
      { label: "Cuff Style", value: "Knitted Elastic Cuff" },
    ],
    clinicalApplications: [
      "Contact isolation wards, ER triage, and phlebotomy units.",
    ],
  },
  {
    slug: "scrub-suit-disposable-sms",
    sku: "MV-LIN-422",
    name: "Disposable OR Scrub Suit (Top + Pant)",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Isolation Gowns",
    complianceBadge: "ISO 13485",
    sterilizationMethod: "Non-Sterile",
    shortDescription:
      "Low-linting 45gsm anti-static SMS V-neck surgical scrub set.",
    fullDescription:
      "Two-piece disposable operating room scrub suit with breast pocket, hip pocket, and drawstring waist pant providing hygienic single-shift turnover.",
    moq: "10 cartons",
    packSize: "50 sets / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["scrub-suit-disposable-sms"],
    variants: [
      { id: "v-lin422-a", label: "Size Medium (50 sets)", sku: "MV-LIN-422-M" },
      { id: "v-lin422-b", label: "Size Large (50 sets)", sku: "MV-LIN-422-L" },
    ],
    specifications: [
      { label: "Material", value: "45 gsm Anti-Static SMS" },
      { label: "Color", value: "Hospital Ceil Blue" },
    ],
    clinicalApplications: [
      "Operating theatres, cath labs, and cleanroom gowning rooms.",
    ],
  },
  {
    slug: "reusable-hospital-bedsheet-cotton",
    sku: "MV-LIN-430",
    name: "Institutional Cotton Ward Bedsheet (200 TC)",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Ward Textiles",
    complianceBadge: "OEKO-TEX Standard 100",
    sterilizationMethod: "Thermal Wash 90°C",
    shortDescription:
      "Industrial-laundry 60/40 cotton-poly blend sheet for hospital beds.",
    fullDescription:
      "High-durability 200 thread-count hospital flat sheet engineered to withstand 300+ thermal disinfection laundry cycles with minimal shrinkage or pilling.",
    moq: "50 sheets",
    packSize: "25 sheets / bale",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["reusable-hospital-bedsheet-cotton"],
    variants: [
      {
        id: "v-lin430-a",
        label: "150×250cm White (25/bale)",
        sku: "MV-LIN-430-WHT",
      },
      {
        id: "v-lin430-b",
        label: "150×250cm Sky Blue (25/bale)",
        sku: "MV-LIN-430-BLU",
      },
    ],
    specifications: [
      { label: "Fabric Blend", value: "60% Cotton / 40% Polyester" },
      { label: "Wash Rating", value: "90°C Commercial Autoclave Laundry" },
    ],
    clinicalApplications: [
      "General inpatient wards, recovery rooms, and nursing homes.",
    ],
  },
  {
    slug: "waterproof-mattress-protector-hospital",
    sku: "MV-LIN-435",
    name: "Antimicrobial Waterproof Mattress Cover",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Ward Textiles",
    complianceBadge: "Fire Retardant BS 7175",
    sterilizationMethod: "Wipe-Down / 75°C Wash",
    shortDescription:
      "PU-coated welded-seam mattress cover for infection prevention.",
    fullDescription:
      "Four-way stretch polyurethane-coated barrier cover with concealed waterproof zipper and antimicrobial treatment to inhibit MRSA and fungal colonization.",
    moq: "20 units",
    packSize: "10 covers / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["waterproof-mattress-protector-hospital"],
    variants: [
      {
        id: "v-lin435-a",
        label: "90×200×15cm Standard Hospital",
        sku: "MV-LIN-435-STD",
      },
    ],
    specifications: [
      { label: "Hydrostatic Head", value: "> 3,000 mm" },
      { label: "Flame Standard", value: "BS 7175 Crib 5" },
    ],
    clinicalApplications: [
      "ICU, burn units, and long-term acute care bedding.",
    ],
  },
  {
    slug: "mayo-stand-cover-sterile",
    sku: "MV-LIN-440",
    name: "Reinforced Mayo Stand Cover (80×145cm)",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Surgical Drapes",
    complianceBadge: "EN 13795",
    sterilizationMethod: "EO Gas Sterilized",
    shortDescription:
      "Telescopic-folded sterile instrument tray cover with poly liner.",
    fullDescription:
      "Impervious SMS-and-polyethylene laminated Mayo stand cover designed for rapid aseptic application over operating room instrument tables.",
    moq: "20 boxes",
    packSize: "25 sterile covers / carton",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["mayo-stand-cover-sterile"],
    variants: [
      {
        id: "v-lin440-a",
        label: "80×145cm Reinforced (25/carton)",
        sku: "MV-LIN-440-80",
      },
    ],
    specifications: [
      { label: "Material", value: "PE Film + SMS Absorbent Top" },
      { label: "Dimensions", value: "80 × 145 cm" },
    ],
    clinicalApplications: [
      "Sterile surgical instrument field preparation in OR.",
    ],
  },
  {
    slug: "patient-transfer-draw-sheet",
    sku: "MV-LIN-446",
    name: "Heavy-Duty Patient Draw Sheet (100×180cm)",
    categorySlug: "hospital-linen",
    categoryName: "Hospital Linen",
    subcategory: "Ward Textiles",
    complianceBadge: "ISO 13485",
    sterilizationMethod: "Thermal Wash 90°C",
    shortDescription:
      "High-tensile twill weave turning sheet for safe patient repositioning.",
    fullDescription:
      "Reinforced selvedge cotton-polyester twill draw sheet built to support lateral patient transfers and reduce caregiver strain across acute care wards.",
    moq: "50 units",
    packSize: "25 sheets / bale",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["patient-transfer-draw-sheet"],
    variants: [
      {
        id: "v-lin446-a",
        label: "100×180cm White (25/bale)",
        sku: "MV-LIN-446-WHT",
      },
    ],
    specifications: [
      { label: "Weave", value: "Heavy 210 gsm Twill" },
      { label: "Wash Rating", value: "90°C Thermal Disinfection" },
    ],
    clinicalApplications: [
      "ICU, orthopedics, and bedridden patient repositioning.",
    ],
  },

  // =========================================================================
  // 5. SURGICAL EQUIPMENT (10 items)
  // =========================================================================
  {
    slug: "mayo-hegar-needle-holder-18cm",
    sku: "MV-SRG-308",
    name: "Mayo-Hegar Needle Holder 18cm",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Needle Holders",
    complianceBadge: "ISO 7153-1",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "Tungsten carbide insert, 420 stainless steel, autoclavable.",
    fullDescription:
      "Precision-forged German 420 surgical stainless steel Mayo-Hegar needle holder equipped with replaceable tungsten carbide jaw inserts and gold-plated finger rings.",
    moq: "20 units",
    packSize: "Individual sterile pouch / 10 per tray box",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["mayo-hegar-needle-holder-18cm"],
    variants: [
      { id: "v-8a", label: "18cm Straight TC", sku: "MV-SRG-308-18" },
      { id: "v-8b", label: "20cm Heavy Pattern TC", sku: "MV-SRG-308-20" },
    ],
    specifications: [
      { label: "Material Grade", value: "DIN 1.4021 (420 Stainless Steel)" },
      { label: "Jaw Insert", value: "Serrated Tungsten Carbide (TC)" },
    ],
    clinicalApplications: [
      "General, cardiovascular, and orthopedic wound closure.",
    ],
  },
  {
    slug: "crile-wood-needle-holder-15cm",
    sku: "MV-SRG-311",
    name: "Crile-Wood Needle Holder 15cm (TC)",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Needle Holders",
    complianceBadge: "ISO 7153-1",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "Tapered fine-tip TC needle holder for 4-0 to 6-0 sutures.",
    fullDescription:
      "Balanced 15cm Crile-Wood needle driver with delicate cross-serrated tungsten carbide jaws engineered for precise vascular and plastic surgery knot tying.",
    moq: "15 units",
    packSize: "Individual pouch / 10 per box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["crile-wood-needle-holder-15cm"],
    variants: [
      {
        id: "v-srg311-a",
        label: "15cm Straight Fine TC",
        sku: "MV-SRG-311-15",
      },
    ],
    specifications: [
      { label: "Suture Range", value: "4-0 to 6-0 Fine Sutures" },
      { label: "Steel Grade", value: "AISI 420 Surgical Stainless" },
    ],
    clinicalApplications: [
      "Vascular, pediatric, and plastic reconstructive closure.",
    ],
  },
  {
    slug: "adson-brown-tissue-forceps-12cm",
    sku: "MV-SRG-315",
    name: "Adson-Brown Tissue Forceps 12cm",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Forceps & Clamps",
    complianceBadge: "ISO 7153-1",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "7×7 fine atraumatic teeth for secure delicate tissue grasping.",
    fullDescription:
      "Lightweight spring-tension thumb forceps with dual rows of precision interlocking micro-teeth and anti-glare satin finish for enhanced OR visibility.",
    moq: "25 units",
    packSize: "Individual sleeve / 25 per box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["adson-brown-tissue-forceps-12cm"],
    variants: [
      { id: "v-srg315-a", label: "12cm (7×7 teeth)", sku: "MV-SRG-315-12" },
    ],
    specifications: [
      { label: "Finish", value: "Anti-glare Matte Satin" },
      { label: "Teeth", value: "7×7 Atraumatic Interlocking" },
    ],
    clinicalApplications: [
      "Skin edge approximation and dermatological excision.",
    ],
  },
  {
    slug: "kelly-hemostat-forceps-curved-14cm",
    sku: "MV-SRG-319",
    name: "Kelly Hemostat Forceps (Curved 14cm)",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Forceps & Clamps",
    complianceBadge: "ISO 7153-1",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "Half-serrated jaw locking arterial clamp, box-joint construction.",
    fullDescription:
      "Precision box-joint Kelly hemostat with three-step ratchet lock engineered for dependable small-vessel occlusion and soft-tissue clamping.",
    moq: "20 units",
    packSize: "10 units / tray box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["kelly-hemostat-forceps-curved-14cm"],
    variants: [
      { id: "v-srg319-a", label: "Curved 14cm", sku: "MV-SRG-319-CRV" },
      { id: "v-srg319-b", label: "Straight 14cm", sku: "MV-SRG-319-STR" },
    ],
    specifications: [
      { label: "Joint Type", value: "Precision Box Joint" },
      { label: "Autoclave Rating", value: "Up to 137°C Steam" },
    ],
    clinicalApplications: [
      "Hemostasis, suture tagging, and minor surgical procedures.",
    ],
  },
  {
    slug: "allison-tissue-forceps-15cm",
    sku: "MV-SRG-322",
    name: "Allis Tissue Forceps (4×5 Teeth, 15cm)",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Forceps & Clamps",
    complianceBadge: "ISO 7153-1",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "Ratchet-locking grasping clamp for fascia and dense soft tissue.",
    fullDescription:
      "Forged stainless steel Allis tissue forceps with inward-curving 4×5 sharp intermeshing teeth providing firm grip during dissection and retraction.",
    moq: "15 units",
    packSize: "10 units / tray box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["allison-tissue-forceps-15cm"],
    variants: [
      { id: "v-srg322-a", label: "15cm (4×5 teeth)", sku: "MV-SRG-322-15" },
      { id: "v-srg322-b", label: "19cm (5×6 teeth)", sku: "MV-SRG-322-19" },
    ],
    specifications: [
      { label: "Material", value: "German 420 Stainless Steel" },
      { label: "Lock", value: "Multi-position Ratchet" },
    ],
    clinicalApplications: [
      "Abdominal wall fascia retraction and general surgery.",
    ],
  },
  {
    slug: "metzenbaum-dissecting-scissors-18cm",
    sku: "MV-SRG-328",
    name: "Metzenbaum Dissecting Scissors 18cm (TC)",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Forceps & Clamps",
    complianceBadge: "ISO 7153-1",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "Curved blunt-tip fine tissue scissors with tungsten carbide blades.",
    fullDescription:
      "Long-shanked surgical dissecting scissors with one micro-serrated tungsten carbide blade and one razor-honed blade for smooth, controlled soft-tissue dissection.",
    moq: "15 units",
    packSize: "Individual pouch / 10 per box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["metzenbaum-dissecting-scissors-18cm"],
    variants: [
      { id: "v-srg328-a", label: "Curved 18cm TC", sku: "MV-SRG-328-18" },
      { id: "v-srg328-b", label: "Curved 20cm TC", sku: "MV-SRG-328-20" },
    ],
    specifications: [
      { label: "Blade Insert", value: "Tungsten Carbide (Black Ring)" },
      { label: "Tip Style", value: "Blunt / Blunt" },
    ],
    clinicalApplications: [
      "Delicate visceral, thoracic, and gynecologic dissection.",
    ],
  },
  {
    slug: "weitlaner-retractor-16-5cm",
    sku: "MV-SRG-334",
    name: "Weitlaner Self-Retaining Retractor 16.5cm",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Retractors",
    complianceBadge: "ISO 7153-1",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "3×4 blunt prong cam-lock self-retaining wound retractor.",
    fullDescription:
      "Ratchet-controlled self-retaining retractor designed to hold incision margins cleanly open hands-free, reducing assistant fatigue during orthopedic and neuro procedures.",
    moq: "10 units",
    packSize: "5 units / tray box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["weitlaner-retractor-16-5cm"],
    variants: [
      {
        id: "v-srg334-a",
        label: "3×4 Blunt Prongs (16.5cm)",
        sku: "MV-SRG-334-BLT",
      },
      {
        id: "v-srg334-b",
        label: "3×4 Sharp Prongs (16.5cm)",
        sku: "MV-SRG-334-SHP",
      },
    ],
    specifications: [
      { label: "Prong Configuration", value: "3×4 Interlocking" },
      { label: "Lock Mechanism", value: "Smooth Thumb-Release Ratchet" },
    ],
    clinicalApplications: [
      "Spine, orthopedic extremity, and deep soft-tissue exposure.",
    ],
  },
  {
    slug: "langenbeck-retractor-21cm",
    sku: "MV-SRG-338",
    name: "Langenbeck Hand-Held Retractor 21cm",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Retractors",
    complianceBadge: "ISO 7153-1",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "Right-angle flat blade retractor with ergonomic fenestrated grip.",
    fullDescription:
      "One-piece forged 316L stainless Langenbeck retractor offering smooth atraumatic blade edges for gentle retraction of soft tissue and wound borders.",
    moq: "15 units",
    packSize: "10 units / box",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["langenbeck-retractor-21cm"],
    variants: [
      { id: "v-srg338-a", label: "Blade 30×11mm (21cm)", sku: "MV-SRG-338-30" },
      { id: "v-srg338-b", label: "Blade 40×11mm (21cm)", sku: "MV-SRG-338-40" },
    ],
    specifications: [
      { label: "Material Grade", value: "316L Surgical Stainless Steel" },
      { label: "Length", value: "21 cm" },
    ],
    clinicalApplications: [
      "General abdominal, hernia, and orthopedic surgical access.",
    ],
  },
  {
    slug: "minor-surgery-instrument-tray-28pc",
    sku: "MV-SRG-345",
    name: "Minor Surgery Instrument Tray (28-Piece)",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Sterile Trays",
    complianceBadge: "ISO 13485 / CE",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "Complete perforated DIN tray with forceps, scissors, clamps & holders.",
    fullDescription:
      "Ready-to-sterilize 28-piece minor surgery kit housed in a brushed 304 stainless steel perforated wire basket, including scalpel handles, hemostats, tissue forceps, and retractors.",
    moq: "5 sets",
    packSize: "1 complete 28-piece tray / case",
    status: "Active",
    featured: true,
    images: PRODUCT_IMAGES["minor-surgery-instrument-tray-28pc"],
    variants: [
      {
        id: "v-srg345-a",
        label: "Standard 28-Piece Minor Set",
        sku: "MV-SRG-345-28",
      },
    ],
    specifications: [
      { label: "Set Count", value: "28 Reusable Instruments + Basket" },
      { label: "Traceability", value: "Laser-etched UDI per piece" },
    ],
    clinicalApplications: [
      "Ambulatory surgery centers, ER procedure rooms, and clinics.",
    ],
  },
  {
    slug: "suture-removal-tray-sterile-kit",
    sku: "MV-SRG-350",
    name: "Perforated Stainless Instrument Tray (304)",
    categorySlug: "surgical-equipment",
    categoryName: "Surgical Equipment",
    subcategory: "Sterile Trays",
    complianceBadge: "DIN 1.4301",
    sterilizationMethod: "Autoclavable Stainless",
    shortDescription:
      "Electropolished mesh sterilization basket with silicone instrument mat.",
    fullDescription:
      "Rigid welded-mesh stainless steel reprocessing tray featuring burr-free rolled edges, folding carrying handles, and removable heat-resistant silicone pin mat.",
    moq: "10 trays",
    packSize: "Individual boxed tray",
    status: "Active",
    featured: false,
    images: PRODUCT_IMAGES["suture-removal-tray-sterile-kit"],
    variants: [
      {
        id: "v-srg350-a",
        label: "DIN 1/2 (240×250×60mm)",
        sku: "MV-SRG-350-HALF",
      },
      {
        id: "v-srg350-b",
        label: "DIN 1/1 (480×250×60mm)",
        sku: "MV-SRG-350-FULL",
      },
    ],
    specifications: [
      { label: "Material", value: "Electropolished AISI 304 Steel" },
      { label: "Max Temp", value: "137°C Steam / Washer-Disinfector" },
    ],
    clinicalApplications: [
      "Hospital CSSD instrument sorting, washing, and steam autoclaving.",
    ],
  },
]
