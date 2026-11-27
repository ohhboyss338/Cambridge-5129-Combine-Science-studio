import type { SyllabusTopic } from '../types.ts';

export const SYLLABUS_TOPICS: SyllabusTopic[] = [
  // ================= BIOLOGY (1 - 12) =================
  {
    id: 'bio-1',
    number: 1,
    section: 'biology',
    title: 'Cells',
    subtopics: ['1.1 Cell structure and function', '1.2 Movement into and out of cells'],
    diagramImage: '/src/assets/images/diagram_bio_cells_1795764504052.jpg',
    bio3dModelId: 'animal_cell',
    bulletNotes: [
      {
        heading: '1.1 Cell Structure & Function',
        points: [
          'Animal cell structures: nucleus (controls activities & stores DNA), cytoplasm (site of metabolic reactions), cell membrane (partially permeable barrier controlling entry/exit), mitochondria (site of aerobic respiration).',
          'Plant cell extra structures: cellulose cell wall (gives rigidity & prevents bursting), chloroplasts (contain chlorophyll for photosynthesis), large sap vacuole (maintains turgor pressure).',
          'Specialised cells have structures adapted to their specific functions (e.g., root hair cells have large surface area; red blood cells lack a nucleus for more haemoglobin).',
        ],
      },
      {
        heading: '1.2 Movement Into and Out of Cells',
        points: [
          'Water acts as a vital biological solvent in digestion (dissolving enzymes/nutrients), excretion (dissolving urea), and transport (blood plasma).',
          'Diffusion: net movement of molecules/ions down a concentration gradient due to random movement; faster with larger surface area, higher temperature, steeper gradient, shorter distance.',
          'Osmosis: net movement of water molecules from higher water potential to lower water potential through a partially permeable membrane.',
          'Plant tissues in pure water become turgid (high turgor pressure); in concentrated sugar/salt solutions they lose water, become flaccid, and undergo plasmolysis.',
        ],
      },
    ],
    keyEquationsOrTests: ['Diffusion rate ↑ with ↑ Surface Area, ↑ Temp, ↑ Gradient, ↓ Distance'],
    mindMap: {
      centralTitle: '1. Cells',
      branches: [
        {
          id: 'b1-1',
          title: 'Animal & Plant Organelles',
          summary: 'Shared vs plant-only structures',
          children: [
            { id: 'b1-1a', label: 'Nucleus & Mitochondria', detail: 'Nucleus holds DNA; mitochondria release ATP via aerobic respiration.' },
            { id: 'b1-1b', label: 'Cell Membrane & Cytoplasm', detail: 'Membrane is partially permeable; cytoplasm hosts chemical reactions.' },
            { id: 'b1-1c', label: 'Plant-Only Structures', detail: 'Cellulose cell wall, chloroplasts, and permanent large sap vacuole.' },
          ],
        },
        {
          id: 'b1-2',
          title: 'Diffusion & Osmosis',
          summary: 'Passive transport down gradients',
          children: [
            { id: 'b1-2a', label: 'Diffusion Factors', detail: 'Surface area, temperature, concentration gradient, diffusion distance.' },
            { id: 'b1-2b', label: 'Osmosis & Water Potential', detail: 'Water moves from higher to lower water potential across partially permeable membrane.' },
            { id: 'b1-2c', label: 'Turgid vs Plasmolysed', detail: 'Water entry builds turgor pressure; water exit causes flaccidity and plasmolysis.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-2',
    number: 2,
    section: 'biology',
    title: 'Enzymes',
    subtopics: ['2.1 Enzyme action'],
    bulletNotes: [
      {
        heading: '2.1 Enzyme Action & Specificity',
        points: [
          'A catalyst increases the rate of a chemical reaction without being chemically changed at the end.',
          'Enzymes are proteins functioning as biological catalysts; most act inside the cell that produces them to control metabolism.',
          'Substrate binds to the enzyme’s complementary active site to form an enzyme-substrate complex, releasing products.',
          'Specificity arises from the complementary 3D shape and fit between active site and substrate.',
        ],
      },
      {
        heading: 'Effects of Temperature & pH',
        points: [
          'Increasing temperature up to the optimum increases kinetic energy and frequency of effective collisions.',
          'Above optimum temperature or at extreme pH, the enzyme denatures: the active site permanently changes shape so the substrate no longer fits.',
        ],
      },
    ],
    keyEquationsOrTests: ['Enzyme + Substrate ⇌ Enzyme-Substrate Complex → Enzyme + Products'],
    mindMap: {
      centralTitle: '2. Enzymes',
      branches: [
        {
          id: 'b2-1',
          title: 'Mechanism & Specificity',
          summary: 'Lock-and-key complementarity',
          children: [
            { id: 'b2-1a', label: 'Biological Catalyst', detail: 'Protein molecule that speeds up metabolic reactions without being used up.' },
            { id: 'b2-1b', label: 'Active Site Fit', detail: 'Complementary shape binds specific substrate -> enzyme-substrate complex.' },
          ],
        },
        {
          id: 'b2-2',
          title: 'Temperature & pH',
          summary: 'Kinetic energy vs denaturation',
          children: [
            { id: 'b2-2a', label: 'Optimum Conditions', detail: 'Maximum rate of effective collisions at optimum temperature and pH.' },
            { id: 'b2-2b', label: 'Denaturation', detail: 'Excess heat or extreme pH permanently distorts the active site shape.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-3',
    number: 3,
    section: 'biology',
    title: 'Plant nutrition and transport',
    subtopics: ['3.1 Photosynthesis', '3.2 Leaf structure', '3.3 Transport in flowering plants'],
    diagramImage: '/src/assets/images/diagram_bio_leaf_cross_section_1795764503788.jpg',
    bio3dModelId: 'leaf',
    bulletNotes: [
      {
        heading: '3.1 Photosynthesis',
        points: [
          'Chlorophyll (green pigment in chloroplasts) transfers light energy into chemical energy to synthesise carbohydrates.',
          'Glucose uses: respiration for energy, stored as starch, converted to cellulose for cell walls, transported as sucrose, combined with nitrate ions to form amino acids/proteins.',
        ],
      },
      {
        heading: '3.2 Leaf Structure & 3.3 Plant Transport',
        points: [
          'Leaves have a large surface area and are thin; waxy cuticle reduces water loss; palisade mesophyll has dense chloroplasts; spongy mesophyll has air spaces for gas diffusion; stomata with guard cells regulate gas exchange.',
          'Root hair cells have elongated projections for water (osmosis) and mineral ion uptake: nitrate ions (amino acids/proteins) and magnesium ions (chlorophyll).',
          'Water pathway: root hair cells → root cortex cells → xylem → leaf mesophyll cells.',
          'Transpiration: evaporation from mesophyll cell surfaces into air spaces, then diffusion of water vapour out via stomata. Translocation: transport of sucrose and amino acids in phloem from sources to sinks.',
        ],
      },
    ],
    keyEquationsOrTests: [
      'Word: carbon dioxide + water → glucose + oxygen (light + chlorophyll)',
      'Symbol: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂',
    ],
    mindMap: {
      centralTitle: '3. Plant Nutrition & Transport',
      branches: [
        {
          id: 'b3-1',
          title: 'Photosynthesis',
          summary: 'Light energy to chemical energy',
          children: [
            { id: 'b3-1a', label: 'Equation', detail: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ in chloroplasts.' },
            { id: 'b3-1b', label: 'Carbohydrate Fates', detail: 'Starch (storage), cellulose (walls), sucrose (transport), respiration, proteins (+ nitrate).' },
          ],
        },
        {
          id: 'b3-2',
          title: 'Leaf & Vascular Tissues',
          summary: 'Adaptations & transport paths',
          children: [
            { id: 'b3-2a', label: 'Mesophyll & Stomata', detail: 'Palisade captures light; spongy air spaces & stomata allow gas diffusion.' },
            { id: 'b3-2b', label: 'Xylem & Transpiration', detail: 'Water moves root hair → cortex → xylem → mesophyll → evaporates via stomata.' },
            { id: 'b3-2c', label: 'Phloem & Translocation', detail: 'Moves sucrose and amino acids from sources to sinks.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-4',
    number: 4,
    section: 'biology',
    title: 'Human nutrition',
    subtopics: ['4.1 Diet', '4.2 Human digestive system', '4.3 Absorption and assimilation'],
    diagramImage: '/src/assets/images/diagram_bio_digestive_system_1795764505019.jpg',
    bio3dModelId: 'digestive_system',
    bulletNotes: [
      {
        heading: '4.1 Diet & Food Tests',
        points: [
          'Carbohydrates & lipids contain C, H, O; proteins contain C, H, O, N (and sometimes S).',
          'Macromolecules: starch/glycogen/cellulose from glucose; proteins from amino acids; lipids from glycerol + fatty acids.',
          'Balanced diet includes carbohydrates, proteins, lipids, vitamins C & D, calcium & iron, fibre (roughage), and water.',
          'Type 2 diabetes signs: high blood glucose and glucose in urine; managed via diet, exercise, and/or insulin.',
        ],
      },
      {
        heading: '4.2 Digestion & 4.3 Absorption',
        points: [
          'Physical digestion (teeth, stomach churning) increases surface area without chemical change; chemical digestion breaks large insoluble molecules into small soluble ones.',
          'Enzymes: amylase (starch → maltose in mouth/duodenum), maltase (maltose → glucose in small intestine), protease (protein → amino acids in stomach/duodenum at different pH optima), lipase (lipids → fatty acids + glycerol).',
          'Stomach HCl kills ingested bacteria; liver stores glycogen and deaminates excess amino acids into urea.',
          'Ileum villi vastly increase surface area for absorption into blood; hepatic portal vein carries absorbed nutrients to the liver; assimilation is uptake/use by body cells.',
        ],
      },
    ],
    keyEquationsOrTests: [
      'Starch: Iodine → blue-black',
      'Glucose/Maltose: Benedict’s + heat → brick-red ppt',
      'Protein: Biuret → purple/lilac',
      'Lipids: Ethanol + water → cloudy white emulsion',
    ],
    mindMap: {
      centralTitle: '4. Human Nutrition',
      branches: [
        {
          id: 'b4-1',
          title: 'Nutrients & Chemical Tests',
          summary: 'Diet components and lab tests',
          children: [
            { id: 'b4-1a', label: 'Food Tests', detail: 'Iodine (starch), Benedict’s (reducing sugars), Biuret (protein), Ethanol (lipids).' },
            { id: 'b4-1b', label: 'Deficiencies & Diabetes', detail: 'Vit C/D, Ca/Fe, fibre; Type 2 diabetes = elevated blood/urine glucose.' },
          ],
        },
        {
          id: 'b4-2',
          title: 'Alimentary Canal & Enzymes',
          summary: 'Digestion, absorption, assimilation',
          children: [
            { id: 'b4-2a', label: 'Digestive Enzymes', detail: 'Amylase → maltose; maltase → glucose; protease → amino acids; lipase → fatty acids + glycerol.' },
            { id: 'b4-2b', label: 'Villi & Hepatic Portal Vein', detail: 'Ileum absorbs nutrients & most water; hepatic portal vein routes nutrients to liver.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-5',
    number: 5,
    section: 'biology',
    title: 'Human gas exchange',
    subtopics: ['5.1 Human gas exchange'],
    diagramImage: '/src/assets/images/diagram_bio_alveoli_gas_exchange_1795764504504.jpg',
    bio3dModelId: 'alveoli',
    bulletNotes: [
      {
        heading: '5.1 Airway Structures & Alveoli',
        points: [
          'Airway path: larynx → trachea → bronchi → bronchioles → alveoli surrounded by blood capillaries.',
          'Alveoli are the gas exchange sites: oxygen diffuses into blood; carbon dioxide diffuses out of blood into alveolar air.',
          'Inspired vs expired air: inspired has ~21% O₂, 0.04% CO₂, variable water vapour; expired has ~16% O₂, ~4% CO₂, and saturated water vapour (warmer).',
          'Physical activity increases both breathing rate and depth to supply more O₂ and remove extra CO₂ from respiring muscles.',
        ],
      },
    ],
    keyEquationsOrTests: ['Expired air turns limewater milky faster (higher CO₂ ~4% vs 0.04%)'],
    mindMap: {
      centralTitle: '5. Human Gas Exchange',
      branches: [
        {
          id: 'b5-1',
          title: 'Respiratory Anatomy',
          summary: 'Larynx down to capillaries',
          children: [
            { id: 'b5-1a', label: 'Airway Tree', detail: 'Larynx → trachea → bronchi → bronchioles → alveoli.' },
            { id: 'b5-1b', label: 'Alveolar Exchange', detail: 'O₂ diffuses into capillary blood; CO₂ diffuses out into alveoli.' },
          ],
        },
        {
          id: 'b5-2',
          title: 'Air Composition & Exercise',
          summary: 'Inspired vs expired differences',
          children: [
            { id: 'b5-2a', label: 'Inspired vs Expired', detail: 'O₂ drops (21% → 16%); CO₂ rises (0.04% → 4%); water vapour & temp rise.' },
            { id: 'b5-2b', label: 'Exercise Response', detail: 'Rate and depth of breathing increase to clear CO₂ and meet O₂ demand.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-6',
    number: 6,
    section: 'biology',
    title: 'Respiration',
    subtopics: ['6.1 Respiration', '6.2 Aerobic and anaerobic respiration'],
    bulletNotes: [
      {
        heading: '6.1 & 6.2 Aerobic vs Anaerobic Respiration',
        points: [
          'Respiration is the chemical reactions in all living cells that release energy from glucose.',
          'Aerobic respiration releases a large amount of energy by breaking down glucose in the presence of oxygen; CO₂ is excreted through the lungs.',
          'Anaerobic respiration in humans releases a small amount of energy without oxygen, producing lactic acid.',
          'During vigorous exercise, lactic acid builds up in muscles and blood causing an oxygen debt.',
          'Oxygen debt removal after exercise: fast heart rate transports lactic acid to the liver, and deeper/faster breathing supplies oxygen for its breakdown in the liver.',
        ],
      },
    ],
    keyEquationsOrTests: [
      'Aerobic: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O',
      'Anaerobic (humans): glucose → lactic acid',
    ],
    mindMap: {
      centralTitle: '6. Respiration',
      branches: [
        {
          id: 'b6-1',
          title: 'Aerobic Respiration',
          summary: 'High energy yield with oxygen',
          children: [
            { id: 'b6-1a', label: 'Balanced Equation', detail: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O.' },
            { id: 'b6-1b', label: 'Waste Excretion', detail: 'Carbon dioxide is carried in plasma and excreted by the lungs.' },
          ],
        },
        {
          id: 'b6-2',
          title: 'Anaerobic & Oxygen Debt',
          summary: 'Vigorous exercise recovery',
          children: [
            { id: 'b6-2a', label: 'Lactic Acid Build-up', detail: 'Glucose → lactic acid (small energy yield without O₂).' },
            { id: 'b6-2b', label: 'Debt Repayment', detail: 'Fast heart rate + deep breathing deliver lactic acid & O₂ to the liver.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-7',
    number: 7,
    section: 'biology',
    title: 'Transport in humans',
    subtopics: ['7.1 Circulatory system', '7.2 Blood vessels', '7.3 Blood'],
    diagramImage: '/src/assets/images/diagram_bio_heart_anatomy_1795764504620.jpg',
    bio3dModelId: 'heart',
    bulletNotes: [
      {
        heading: '7.1 Heart & Coronary Heart Disease',
        points: [
          'Circulatory system = blood vessels + muscular pump (heart) + valves ensuring one-way flow.',
          'Left ventricle has a much thicker muscle wall than the right ventricle (pumps to whole body vs lungs); ventricles have thicker walls than atria.',
          'Atria contract first pushing blood through atrioventricular valves into ventricles; ventricles contract closing AV valves and opening semilunar valves.',
          'Coronary heart disease (CHD): blockage of coronary arteries; risk factors include diet, sedentary lifestyle, stress, smoking, genetics, age, gender.',
        ],
      },
      {
        heading: '7.2 Blood Vessels & 7.3 Blood',
        points: [
          'Main vessels: vena cava & aorta (body), pulmonary artery & vein (lungs), hepatic artery, hepatic vein & hepatic portal vein (liver).',
          'Arteries: thick muscular/elastic walls, narrow lumen, high pressure. Veins: thinner walls, wide lumen, valves, low pressure. Capillaries: one-cell-thick wall for exchange.',
          'Blood components: RBCs (O₂ transport), WBCs (lymphocytes make antibodies; phagocytes engulf pathogens), platelets (clotting), plasma (transports blood cells, ions, glucose, amino acids, hormones, CO₂, urea, vitamins, antibodies).',
        ],
      },
    ],
    keyEquationsOrTests: ['Left ventricle wall > Right ventricle wall > Atria walls'],
    mindMap: {
      centralTitle: '7. Transport in Humans',
      branches: [
        {
          id: 'b7-1',
          title: 'Mammalian Heart',
          summary: 'Chambers, valves & coronary vessels',
          children: [
            { id: 'b7-1a', label: 'Wall Thickness', detail: 'Left ventricle thickest (systemic pressure); septum separates O₂/de-O₂ blood.' },
            { id: 'b7-1b', label: 'Valves & CHD', detail: 'AV & semilunar valves stop backflow; blocked coronary arteries cause CHD.' },
          ],
        },
        {
          id: 'b7-2',
          title: 'Vessels & Blood Components',
          summary: 'Structure matched to pressure',
          children: [
            { id: 'b7-2a', label: 'Arteries, Veins, Capillaries', detail: 'Arteries thick/narrow; veins wide + valves; capillaries 1-cell thick.' },
            { id: 'b7-2b', label: 'Blood Cells & Plasma', detail: 'RBCs (O₂), lymphocytes (antibodies), phagocytes (engulf), platelets (clotting).' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-8',
    number: 8,
    section: 'biology',
    title: 'Drugs and their effects',
    subtopics: ['8.1 Drugs and their effects'],
    bulletNotes: [
      {
        heading: '8.1 Antibiotics, Alcohol & Tobacco Smoke',
        points: [
          'A drug is any substance taken into the body that modifies or affects chemical reactions in the body.',
          'Antibiotics treat bacterial infections (not viruses); antibiotic-resistant bacteria are minimised by using antibiotics only when essential.',
          'Excessive alcohol: depressant, reduces self-control, slows reaction times, causes liver damage and social harm.',
          'Tobacco smoke toxins (nicotine, tar, carbon monoxide): strongly linked to bronchitis, emphysema, lung cancer, heart disease, and reduced birth weight during pregnancy.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '8. Drugs & Their Effects',
      branches: [
        {
          id: 'b8-1',
          title: 'Medical Drugs',
          summary: 'Antibiotics & resistance',
          children: [
            { id: 'b8-1a', label: 'Antibiotics', detail: 'Kill/inhibit bacteria only; minimise resistance by using only when essential.' },
          ],
        },
        {
          id: 'b8-2',
          title: 'Alcohol & Tobacco',
          summary: 'Physiological & social harm',
          children: [
            { id: 'b8-2a', label: 'Alcohol', detail: 'Depressant: slower reaction time, reduced self-control, liver damage.' },
            { id: 'b8-2b', label: 'Tobacco Smoke', detail: 'Nicotine, tar, CO → bronchitis, emphysema, lung cancer, CHD, low birth weight.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-9',
    number: 9,
    section: 'biology',
    title: 'Coordination and control',
    subtopics: ['9.1 Human nervous system and hormones'],
    diagramImage: '/src/assets/images/diagram_bio_neuron_1795764505719.jpg',
    bio3dModelId: 'neuron',
    bulletNotes: [
      {
        heading: '9.1 Nervous System & Hormones',
        points: [
          'Central Nervous System (CNS) = brain + spinal cord; Peripheral Nervous System (PNS) = nerves outside brain and spinal cord.',
          'Sensory receptors detect environmental stimuli; reflex action is a rapid, automatic response.',
          'Simple reflex arc pathway: stimulus → receptor → sensory neurone → relay neurone (in CNS) → motor neurone → effector (muscle or gland).',
          'A hormone (e.g., insulin) is a chemical substance produced by an endocrine gland and carried by blood to alter the activity of one or more target organs.',
        ],
      },
    ],
    keyEquationsOrTests: ['Reflex Arc: Receptor → Sensory Neurone → Relay Neurone → Motor Neurone → Effector'],
    mindMap: {
      centralTitle: '9. Coordination & Control',
      branches: [
        {
          id: 'b9-1',
          title: 'Nervous System',
          summary: 'Fast electrical impulse control',
          children: [
            { id: 'b9-1a', label: 'CNS & PNS', detail: 'CNS = brain + spinal cord; PNS = cranial/spinal nerves.' },
            { id: 'b9-1b', label: 'Reflex Arc', detail: 'Receptor → sensory → relay → motor neurone → effector (rapid, automatic).' },
          ],
        },
        {
          id: 'b9-2',
          title: 'Hormonal Control',
          summary: 'Chemical messengers in blood',
          children: [
            { id: 'b9-2a', label: 'Hormone Action', detail: 'Secreted by glands into blood (e.g., insulin) to act on specific target organs.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-10',
    number: 10,
    section: 'biology',
    title: 'Development of organisms and continuity of life',
    subtopics: ['10.1 Nuclear division', '10.2 Sexual reproduction in humans'],
    bulletNotes: [
      {
        heading: '10.1 Chromosomes, Mitosis & Meiosis',
        points: [
          'Chromosomes contain DNA carrying genes; a gene is a specific section of DNA coding for a specific protein (usually an enzyme).',
          'Human body cells have a diploid nucleus (2 sets = 23 pairs = 46 chromosomes).',
          'Mitosis: nuclear division producing genetically identical cells with maintained chromosome number (growth, repair, cell replacement).',
          'Meiosis: reduction division in testes and ovaries halving chromosome number (diploid → haploid) to produce genetically different gametes.',
        ],
      },
      {
        heading: '10.2 Sexual Reproduction & HIV',
        points: [
          'Male system: testes, scrotum, sperm ducts, prostate gland, urethra, penis. Female system: ovaries, oviducts, uterus, cervix, vagina.',
          'Fertilisation = fusion of sperm and egg nuclei to form a diploid zygote which develops into an embryo.',
          'Menstrual cycle involves egg development/release and thickening/shedding of the uterus lining.',
          'HIV transmission via sexual contact, shared needles, blood transfusion, mother-to-child; may lead to AIDS; controlled via condoms, sterile needles, screening blood, antiretroviral drugs.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '10. Development & Continuity',
      branches: [
        {
          id: 'b10-1',
          title: 'Nuclear Division',
          summary: 'DNA, mitosis & meiosis',
          children: [
            { id: 'b10-1a', label: 'Mitosis', detail: 'Maintains diploid number; identical cells for growth & tissue repair.' },
            { id: 'b10-1b', label: 'Meiosis', detail: 'Reduction division (2n → n) in testes/ovaries forming varied gametes.' },
          ],
        },
        {
          id: 'b10-2',
          title: 'Human Reproduction & HIV',
          summary: 'Gametes, fertilisation & health',
          children: [
            { id: 'b10-2a', label: 'Fertilisation', detail: 'Fusion of sperm and egg nuclei → zygote → embryo in uterus.' },
            { id: 'b10-2b', label: 'HIV & AIDS', detail: 'Fluid transmission; controlled by barrier protection, clean needles, blood screening.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-11',
    number: 11,
    section: 'biology',
    title: 'Biotechnology and genetic modification',
    subtopics: ['11.1 Biotechnology and genetic modification'],
    bulletNotes: [
      {
        heading: '11.1 Genetic Modification & Bacteria',
        points: [
          'Genetic modification = changing an organism’s genetic material by removing, inserting, or changing individual genes.',
          'Bacteria are ideal for biotechnology because of rapid reproduction rate, ability to synthesise complex molecules, and lack of ethical concerns.',
          'Human insulin gene is inserted into bacterial DNA for large-scale commercial insulin production.',
          'GM crops are engineered to resist herbicides, resist insect pests, or produce additional vitamins.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '11. Biotechnology & GM',
      branches: [
        {
          id: 'b11-1',
          title: 'Why Bacteria?',
          summary: 'Fast, capable, low ethical barrier',
          children: [
            { id: 'b11-1a', label: 'Bacterial Advantages', detail: 'Rapid reproduction, make complex molecules, no ethical objections.' },
            { id: 'b11-1b', label: 'Human Insulin', detail: 'Human insulin gene inserted into bacterial DNA for commercial production.' },
          ],
        },
        {
          id: 'b11-2',
          title: 'GM Crop Applications',
          summary: 'Agricultural improvements',
          children: [
            { id: 'b11-2a', label: 'Crop Traits', detail: 'Herbicide resistance, insect pest resistance, extra vitamins.' },
          ],
        },
      ],
    },
  },
  {
    id: 'bio-12',
    number: 12,
    section: 'biology',
    title: 'Relationships of organisms with one another and with the environment',
    subtopics: ['12.1 Nutrient cycles and energy flow', '12.2 Effects of humans on ecosystems'],
    bulletNotes: [
      {
        heading: '12.1 Energy Flow & Carbon Cycle',
        points: [
          'The Sun is the principal source of energy input; most life depends on photosynthesis.',
          'Energy flows through food chains from light → living organisms → lost to environment (heat/respiration); eating crop plants directly is more energy-efficient than eating livestock.',
          'Carbon cycle processes: photosynthesis (removes atmospheric CO₂), respiration, feeding, decomposition by decomposers, fossil fuel formation, combustion (releases CO₂).',
        ],
      },
      {
        heading: '12.2 Human Impacts on Ecosystems',
        points: [
          'Deforestation reduces biodiversity, risks extinction, causes soil loss and flooding, and raises atmospheric CO₂.',
          'Other human impacts: over-harvesting, introducing non-native species, water pollution by untreated sewage & nitrogen fertilisers (reduces dissolved O₂, killing aquatic life), and non-biodegradable plastics.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '12. Ecosystems & Cycles',
      branches: [
        {
          id: 'b12-1',
          title: 'Energy & Carbon Cycle',
          summary: 'Solar input & carbon fluxes',
          children: [
            { id: 'b12-1a', label: 'Trophic Efficiency', detail: 'Crops → humans loses far less energy than crops → livestock → humans.' },
            { id: 'b12-1b', label: 'Carbon Cycle', detail: 'Photosynthesis removes CO₂; respiration, decomposition & combustion return CO₂.' },
          ],
        },
        {
          id: 'b12-2',
          title: 'Human Impacts',
          summary: 'Deforestation & pollution',
          children: [
            { id: 'b12-2a', label: 'Deforestation', detail: 'Habitat loss, extinction, soil erosion, flooding, higher atmospheric CO₂.' },
            { id: 'b12-2b', label: 'Water & Plastic Pollution', detail: 'Sewage/fertilisers lower dissolved O₂; non-biodegradable plastics harm ecosystems.' },
          ],
        },
      ],
    },
  },

  // ================= CHEMISTRY (13 - 22) =================
  {
    id: 'chem-13',
    number: 13,
    section: 'chemistry',
    title: 'States of matter',
    subtopics: ['13.1 Solids, liquids and gases'],
    bulletNotes: [
      {
        heading: '13.1 Kinetic Particle Theory',
        points: [
          'Solids: fixed shape/volume, particles tightly packed in regular lattice, vibrate about fixed positions.',
          'Liquids: fixed volume, take container shape, particles close together in irregular arrangement, slide past one another.',
          'Gases: no fixed shape/volume, compressible, particles far apart moving rapidly and randomly in all directions.',
          'Changes of state (melting, boiling, evaporation, freezing, condensing) occur as particles gain or lose thermal/kinetic energy to overcome or form intermolecular forces.',
          'Gas volume increases with higher temperature (faster particles, more forceful collisions) and decreases with higher pressure.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '13. States of Matter',
      branches: [
        {
          id: 'c13-1',
          title: 'Particle Arrangement & Motion',
          summary: 'Solid, liquid, gas models',
          children: [
            { id: 'c13-1a', label: 'Solids & Liquids', detail: 'Solid: regular vibrating lattice. Liquid: close, irregular, sliding particles.' },
            { id: 'c13-1b', label: 'Gases', detail: 'Wide separation, rapid random motion, easily compressed.' },
          ],
        },
        {
          id: 'c13-2',
          title: 'Changes of State & Gas Laws',
          summary: 'Energy, T and P effects',
          children: [
            { id: 'c13-2a', label: 'Heating & Cooling', detail: 'Melting/boiling absorb energy; freezing/condensing release energy.' },
            { id: 'c13-2b', label: 'Temp & Pressure on Gas', detail: '↑ Temp increases volume; ↑ Pressure compresses volume.' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-14',
    number: 14,
    section: 'chemistry',
    title: 'Atoms, elements and compounds',
    subtopics: [
      '14.1 Elements, compounds and mixtures',
      '14.2 Atomic structure and the Periodic Table',
      '14.3 Ions and ionic bonds',
      '14.4 Simple molecules and covalent bonds',
    ],
    diagramImage: '/src/assets/images/diagram_chem_apparatus_bonding_1795764506285.jpg',
    bulletNotes: [
      {
        heading: '14.1 Mixtures & Chromatography + 14.2 Atomic Structure',
        points: [
          'Solute dissolves in solvent to form a solution. Paper chromatography separates soluble mixtures; pure substances produce 1 spot, impure mixtures produce multiple spots.',
          'Atom: central nucleus (protons +1, mass 1; neutrons 0, mass 1) surrounded by electrons (-1, negligible mass 1/1840) in shells.',
          'Proton (atomic) number = number of protons; Mass (nucleon) number = protons + neutrons.',
          'Electronic configuration (elements 1–20, e.g. 2,8,3): outer-shell electrons = Group (I–VII); occupied shells = Period; Group VIII noble gases have full outer shells (unreactive).',
        ],
      },
      {
        heading: '14.3 Ionic Bonding & 14.4 Covalent Bonding',
        points: [
          'Ionic bond: strong electrostatic attraction between oppositely charged cations (+) and anions (-) formed by electron transfer (e.g., NaCl, MgCl₂) in a giant regular lattice.',
          'Ionic properties: high melting/boiling points (strong electrostatic forces), conduct electricity only when molten or aqueous (mobile ions), poor when solid.',
          'Covalent bond: shared pair of electrons between non-metal atoms (e.g., H₂, Cl₂, H₂O, CH₄, NH₃, HCl, O₂, CO₂).',
          'Simple molecular properties: low melting/boiling points (weak intermolecular forces) and poor electrical conductivity (no free ions/electrons).',
        ],
      },
    ],
    mindMap: {
      centralTitle: '14. Atoms, Elements & Bonding',
      branches: [
        {
          id: 'c14-1',
          title: 'Atomic Structure & Chromatography',
          summary: 'Subatomic particles & purity',
          children: [
            { id: 'c14-1a', label: 'Protons, Neutrons, Electrons', detail: 'p (+1, 1), n (0, 1), e (-1, ~0); shells give Period, outer e⁻ give Group.' },
            { id: 'c14-1b', label: 'Chromatography', detail: 'Separates soluble dyes; compare Rf/spot height to identify unknowns.' },
          ],
        },
        {
          id: 'c14-2',
          title: 'Ionic vs Covalent Bonds',
          summary: 'Lattice vs simple molecules',
          children: [
            { id: 'c14-2a', label: 'Ionic Giant Lattice', detail: 'Electron transfer (NaCl, MgCl₂); high MP/BP; conducts when molten/aqueous.' },
            { id: 'c14-2b', label: 'Simple Covalent', detail: 'Shared electron pairs; weak intermolecular forces → low MP/BP, non-conductor.' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-15',
    number: 15,
    section: 'chemistry',
    title: 'Stoichiometry',
    subtopics: ['15.1 Formulae', '15.2 Relative masses of atoms and molecules'],
    bulletNotes: [
      {
        heading: '15.1 Formulae & Equations + 15.2 Mr & Concentration',
        points: [
          'Molecular formula shows exact number and type of atoms in one molecule; deduce ionic formulae by balancing total positive and negative charges.',
          'Include state symbols in equations: (s) solid, (l) liquid, (g) gas, (aq) aqueous solution.',
          'Relative molecular/formula mass (Mr) = sum of relative atomic masses (Ar) of all atoms in the formula.',
          'Use balanced equations and Mr ratios to calculate stoichiometric reacting masses.',
          'Concentration (g/dm³) = mass of solute (g) ÷ volume of solution (dm³). Note: 1 dm³ = 1000 cm³.',
        ],
      },
    ],
    keyEquationsOrTests: [
      'Concentration (g/dm³) = mass (g) / volume (dm³)',
      '1 dm³ = 1000 cm³',
    ],
    mindMap: {
      centralTitle: '15. Stoichiometry',
      branches: [
        {
          id: 'c15-1',
          title: 'Formulae & Equations',
          summary: 'Balancing & state symbols',
          children: [
            { id: 'c15-1a', label: 'State Symbols', detail: '(s), (l), (g), (aq) added to balanced symbol equations.' },
            { id: 'c15-1b', label: 'Deduce Formulae', detail: 'Count atoms in models or balance ion charges (e.g., Mg²⁺ + 2Cl⁻ → MgCl₂).' },
          ],
        },
        {
          id: 'c15-2',
          title: 'Mr, Masses & Concentration',
          summary: 'Quantitative calculations',
          children: [
            { id: 'c15-2a', label: 'Relative Formula Mass (Mr)', detail: 'Sum of Ar values; used to scale reacting masses.' },
            { id: 'c15-2b', label: 'Solution Concentration', detail: 'Measured in g/dm³ using volumetric flasks, pipettes & balances.' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-16',
    number: 16,
    section: 'chemistry',
    title: 'Chemical energetics',
    subtopics: ['16.1 Exothermic and endothermic reactions'],
    bulletNotes: [
      {
        heading: '16.1 Exothermic & Endothermic Reactions',
        points: [
          'Exothermic reaction: transfers thermal energy TO the surroundings, causing surroundings’ temperature to increase (e.g., neutralisation, combustion).',
          'Endothermic reaction: absorbs thermal energy FROM the surroundings, causing surroundings’ temperature to decrease (e.g., dissolving ammonium nitrate, thermal cracking).',
          'Interpret temperature-time graphs: rising temperature = exothermic; falling temperature = endothermic.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '16. Chemical Energetics',
      branches: [
        {
          id: 'c16-1',
          title: 'Exothermic',
          summary: 'Releases heat to surroundings',
          children: [
            { id: 'c16-1a', label: 'Temperature Rises', detail: 'Surroundings get warmer; examples: combustion and neutralisation.' },
          ],
        },
        {
          id: 'c16-2',
          title: 'Endothermic',
          summary: 'Absorbs heat from surroundings',
          children: [
            { id: 'c16-2a', label: 'Temperature Falls', detail: 'Surroundings cool down; examples: dissolving NH₄NO₃ and cracking.' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-17',
    number: 17,
    section: 'chemistry',
    title: 'Chemical reactions',
    subtopics: ['17.1 Physical and chemical changes', '17.2 Rate of reaction', '17.3 Redox'],
    bulletNotes: [
      {
        heading: '17.1 Changes & 17.2 Rate of Reaction',
        points: [
          'Chemical changes form new substances (often irreversible); physical changes alter state/appearance without forming new substances.',
          'Rate of reaction increases with: higher concentration of solutions, larger surface area (smaller solid pieces/powder), higher temperature, and adding a catalyst.',
          'A catalyst speeds up a reaction and remains chemically unchanged at the end.',
        ],
      },
      {
        heading: '17.3 Redox & Oxygen Test',
        points: [
          'Redox reactions involve simultaneous oxidation and reduction.',
          'Oxidation = gain of oxygen; Reduction = loss of oxygen.',
          'Test for oxygen gas (O₂): relights a glowing wooden splint.',
        ],
      },
    ],
    keyEquationsOrTests: ['Oxygen test: relights a glowing splint'],
    mindMap: {
      centralTitle: '17. Chemical Reactions',
      branches: [
        {
          id: 'c17-1',
          title: 'Rate of Reaction',
          summary: '4 factors & gas collection',
          children: [
            { id: 'c17-1a', label: 'Rate Factors', detail: '↑ Concentration, ↑ surface area, ↑ temperature, or adding a catalyst.' },
            { id: 'c17-1b', label: 'Measuring Rate', detail: 'Track gas volume vs time (steeper gradient = faster rate).' },
          ],
        },
        {
          id: 'c17-2',
          title: 'Redox & Physical/Chemical',
          summary: 'Oxygen transfer',
          children: [
            { id: 'c17-2a', label: 'Oxidation & Reduction', detail: 'Gain of O₂ = oxidation; loss of O₂ = reduction (simultaneous).' },
            { id: 'c17-2b', label: 'O₂ Gas Test', detail: 'Glowing splint relights in pure oxygen.' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-18',
    number: 18,
    section: 'chemistry',
    title: 'Acids, bases and salts',
    subtopics: ['18.1 The characteristic properties of acids and bases', '18.2 Preparation of salts'],
    bulletNotes: [
      {
        heading: '18.1 Acids, Bases & Indicators',
        points: [
          'Aqueous acids contain H⁺ ions; aqueous alkalis (soluble bases) contain OH⁻ ions. Bases are metal oxides or metal hydroxides.',
          'Acids react with: reactive metals (→ salt + H₂), bases (→ salt + H₂O), carbonates (→ salt + H₂O + CO₂).',
          'Bases react with acids (neutralisation: H⁺ + OH⁻ → H₂O) and warm ammonium salts (→ salt + H₂O + NH₃).',
          'Universal indicator shows pH 0–14 (red strong acid → green pH 7 neutral → purple strong alkali). Acids/alkalis can be corrosive.',
        ],
      },
      {
        heading: '18.2 Preparation of Salts',
        points: [
          'Soluble salts: react dilute acid with excess metal, excess insoluble base, or excess insoluble carbonate; filter off excess solid (residue), then crystallise the filtrate.',
          'Insoluble salts: prepared by precipitation (mixing two soluble salt solutions, filtering out the precipitate residue, washing and drying).',
        ],
      },
    ],
    keyEquationsOrTests: [
      'CO₂: turns limewater milky',
      'H₂: squeaky pop with lighted splint',
      'NH₃: turns damp red litmus paper blue',
    ],
    mindMap: {
      centralTitle: '18. Acids, Bases & Salts',
      branches: [
        {
          id: 'c18-1',
          title: 'Acid & Base Reactions',
          summary: 'Ions, pH & gas tests',
          children: [
            { id: 'c18-1a', label: 'Ions & pH', detail: 'Acids = H⁺ (pH < 7); alkalis = OH⁻ (pH > 7); neutral = pH 7.' },
            { id: 'c18-1b', label: 'Gas Tests', detail: 'H₂ (lighted splint pops), CO₂ (limewater milky), NH₃ (damp red litmus blue).' },
          ],
        },
        {
          id: 'c18-2',
          title: 'Salt Preparation',
          summary: 'Soluble vs insoluble methods',
          children: [
            { id: 'c18-2a', label: 'Soluble Salts', detail: 'Acid + excess solid → filtration (remove residue) → crystallisation.' },
            { id: 'c18-2b', label: 'Insoluble Salts', detail: 'Precipitation: mix two aqueous solutions → filter precipitate.' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-19',
    number: 19,
    section: 'chemistry',
    title: 'The Periodic Table',
    subtopics: ['19.1 Arrangement of elements', '19.2 Group I properties', '19.3 Group VII properties', '19.4 Identification of ions'],
    bulletNotes: [
      {
        heading: '19.1 Arrangement, 19.2 Group I & 19.3 Group VII',
        points: [
          'Elements arranged in order of increasing proton number; metallic → non-metallic across a period; same group = same outer electrons = similar chemical properties.',
          'Group I alkali metals (Li, Na, K): soft, flammable; down the group melting point decreases & reactivity with water increases. Flame tests: Li⁺ red, Na⁺ yellow, K⁺ lilac.',
          'Group VII halogens (Cl₂ pale yellow-green gas, Br₂ red-brown liquid, I₂ grey-black solid): diatomic non-metals; down the group density increases & reactivity decreases.',
          'More reactive halogens displace less reactive halide ions from solution; Cl₂ bleaches damp litmus paper.',
        ],
      },
      {
        heading: '19.4 Identification of Anions & Cations',
        points: [
          'Anions: CO₃²⁻ (+ dilute acid → CO₂ effervescence); Cl⁻/Br⁻/I⁻ (+ dilute HNO₃ + AgNO₃ → white/cream/yellow ppt); SO₄²⁻ (+ dilute HNO₃ + Ba(NO₃)₂ → white ppt).',
          'Cations with NaOH / NH₃: Cu²⁺ light blue ppt (dark blue in excess NH₃); Fe²⁺ green ppt; Fe³⁺ red-brown ppt; Ca²⁺ white ppt insoluble in excess NaOH; Al³⁺ & Zn²⁺ white ppt soluble in excess NaOH (only Zn²⁺ dissolves in excess NH₃).',
        ],
      },
    ],
    keyEquationsOrTests: [
      'Flame tests: Li⁺ red · Na⁺ yellow · K⁺ lilac',
      'Halides + AgNO₃: AgCl white · AgBr cream · AgI yellow',
    ],
    mindMap: {
      centralTitle: '19. The Periodic Table',
      branches: [
        {
          id: 'c19-1',
          title: 'Groups I & VII Trends',
          summary: 'Alkali metals vs halogens',
          children: [
            { id: 'c19-1a', label: 'Group I Alkali Metals', detail: 'Down group: MP ↓, reactivity ↑. Flame: Li⁺ red, Na⁺ yellow, K⁺ lilac.' },
            { id: 'c19-1b', label: 'Group VII Halogens', detail: 'Down group: density ↑, reactivity ↓; displacement & Cl₂ bleaches litmus.' },
          ],
        },
        {
          id: 'c19-2',
          title: 'Qualitative Ion Tests',
          summary: 'Anions & cations analysis',
          children: [
            { id: 'c19-2a', label: 'Anions', detail: 'CO₃²⁻ (acid→CO₂), SO₄²⁻ (Ba(NO₃)₂→white ppt), Cl⁻/Br⁻/I⁻ (AgNO₃).' },
            { id: 'c19-2b', label: 'Cations (NaOH / NH₃)', detail: 'Cu²⁺ blue, Fe²⁺ green, Fe³⁺ red-brown, NH₄⁺ (NH₃ on warming).' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-20',
    number: 20,
    section: 'chemistry',
    title: 'Metals',
    subtopics: ['20.1 Properties and uses of metals', '20.2 Reactivity series'],
    bulletNotes: [
      {
        heading: '20.1 Uses of Metals & 20.2 Reactivity Series',
        points: [
          'Metals are good thermal and electrical conductors, malleable, and ductile (unlike non-metals).',
          'Aluminium uses: aircraft (low density), overhead cables (low density + good conductivity), food containers (corrosion resistance due to protective aluminium oxide layer).',
          'Copper uses: electrical wiring (good conductivity + ductility).',
          'Reactivity series ranks metals by tendency to form positive ions (Mg > Zn > Fe > [H] > Cu > Ag). More reactive metals displace less reactive metals from salt solutions and displace H₂ from water/steam/dilute HCl.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '20. Metals',
      branches: [
        {
          id: 'c20-1',
          title: 'Properties & Uses',
          summary: 'Aluminium & copper applications',
          children: [
            { id: 'c20-1a', label: 'Aluminium', detail: 'Low density (aircraft/cables); oxide layer resists corrosion (food cans).' },
            { id: 'c20-1b', label: 'Copper', detail: 'High electrical conductivity and ductility for wiring.' },
          ],
        },
        {
          id: 'c20-2',
          title: 'Reactivity Series',
          summary: 'Displacement & acid reactions',
          children: [
            { id: 'c20-2a', label: 'Displacement Order', detail: 'Mg > Zn > Fe > H > Cu > Ag; more reactive metal displaces less reactive ion.' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-21',
    number: 21,
    section: 'chemistry',
    title: 'Chemistry of the environment',
    subtopics: ['21.1 Water', '21.2 Air quality and climate'],
    bulletNotes: [
      {
        heading: '21.1 Water Treatment & Distillation',
        points: [
          'Distilled water (by evaporation & condensation) is used in labs because it contains fewer chemical impurities than tap water.',
          'Domestic water treatment: sedimentation & filtration (remove insoluble solids) → carbon (removes tastes/odours) → chlorination (kills microbes). Desalination obtains drinking water from sea water.',
        ],
      },
      {
        heading: '21.2 Air Quality, Climate & Fuel Cells',
        points: [
          'Clean dry air: ~78% N₂, ~21% O₂, ~1% noble gases & CO₂.',
          'Pollutants: CO₂ (complete combustion → global warming), CO & particulates (incomplete combustion → CO is toxic; particulates cause respiratory illness/cancer), CH₄ (decomposition/livestock → global warming), burning plastics (toxic gases).',
          'Mitigation: renewable energy, less fossil fuel, limit deforestation, reduce livestock farming.',
          'Hydrogen–oxygen fuel cell produces electricity with water as the only chemical product.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '21. Chemistry of Environment',
      branches: [
        {
          id: 'c21-1',
          title: 'Water Purification',
          summary: 'Lab vs domestic supply',
          children: [
            { id: 'c21-1a', label: 'Domestic Treatment', detail: 'Sedimentation & filtration → activated carbon → chlorination.' },
            { id: 'c21-1b', label: 'Distillation & Desalination', detail: 'Evaporation + condensation removes dissolved salts and impurities.' },
          ],
        },
        {
          id: 'c21-2',
          title: 'Air, Climate & Fuel Cells',
          summary: '78% N₂, 21% O₂ & pollutants',
          children: [
            { id: 'c21-2a', label: 'Air Pollutants', detail: 'CO₂ & CH₄ (warming), CO (toxic), particulates (respiratory/cancer).' },
            { id: 'c21-2b', label: 'H₂–O₂ Fuel Cell', detail: 'Generates electricity cleanly with only water produced.' },
          ],
        },
      ],
    },
  },
  {
    id: 'chem-22',
    number: 22,
    section: 'chemistry',
    title: 'Organic chemistry',
    subtopics: ['22.1 Names and formulae of organic compounds', '22.2 Fuels', '22.3 Alkanes', '22.4 Alkenes'],
    bulletNotes: [
      {
        heading: '22.1 Formulae & 22.2 Fractional Distillation',
        points: [
          'Hydrocarbons contain hydrogen and carbon only. Fossil fuels: coal, natural gas (mainly methane CH₄), and petroleum.',
          'Unbranched alkanes (-ane, single C–C, saturated) and alkenes (-ene, double C=C, unsaturated) up to C3: methane/ethene/propane/propene.',
          'Petroleum separated by fractional distillation; from bottom to top of column: chain length ↓, boiling point ↓, viscosity ↓, volatility ↑, flammability ↑.',
          'Fractions: refinery gas (heating/cooking), gasoline (cars), naphtha (feedstock), kerosene (jet fuel), diesel (diesel engines), fuel oil (ships/heating), lubricating oil (lubricants/waxes), bitumen (roads).',
        ],
      },
      {
        heading: '22.3 Alkanes & 22.4 Alkenes',
        points: [
          'Alkanes are saturated and generally unreactive except for combustion.',
          'Alkenes contain C=C double bonds; manufactured by cracking large alkanes (high temperature + catalyst) to meet demand for smaller fuels and alkenes.',
          'Test for unsaturation: aqueous bromine turns from orange-brown to colourless with alkenes (no change with alkanes).',
          'Addition polymerisation: many ethene monomers join (only one product) to form poly(ethene) plastic.',
        ],
      },
    ],
    keyEquationsOrTests: ['Unsaturated alkene test: aqueous bromine decolourises (orange → colourless)'],
    mindMap: {
      centralTitle: '22. Organic Chemistry',
      branches: [
        {
          id: 'c22-1',
          title: 'Petroleum & Fuels',
          summary: 'Fractional distillation trends',
          children: [
            { id: 'c22-1a', label: 'Column Trends (Top)', detail: 'Shorter chains, lower boiling point, lower viscosity, higher volatility & flammability.' },
            { id: 'c22-1b', label: 'Key Fractions', detail: 'Refinery gas, petrol, naphtha, kerosene, diesel, fuel oil, bitumen.' },
          ],
        },
        {
          id: 'c22-2',
          title: 'Alkanes vs Alkenes',
          summary: 'Cracking, bromine test & polymers',
          children: [
            { id: 'c22-2a', label: 'Alkanes (-ane)', detail: 'Single C–C bonds, saturated, unreactive except combustion.' },
            { id: 'c22-2b', label: 'Alkenes (-ene)', detail: 'C=C double bond, decolourise bromine water, form poly(ethene).' },
          ],
        },
      ],
    },
  },

  // ================= PHYSICS (23 - 27) =================
  {
    id: 'phys-23',
    number: 23,
    section: 'physics',
    title: 'Motion, forces and energy',
    subtopics: [
      '23.1 Physical quantities and measurement',
      '23.2 Motion',
      '23.3 Mass and weight',
      '23.4 Density',
      '23.5 Forces',
      '23.6 Energy, work and power',
    ],
    bulletNotes: [
      {
        heading: '23.1–23.4 Measurement, Motion, Weight & Density',
        points: [
          'Measure irregular solid volume by water displacement in a measuring cylinder; use tapes/rulers for length and digital timers for time.',
          'Distance-time graph: gradient = speed (horizontal = at rest; straight slope = constant speed; curving up = accelerating).',
          'Speed-time graph: gradient = acceleration; area under graph = distance travelled.',
          'Gravitational field strength g = W / m (equivalent to acceleration of free fall); density ρ = m / V.',
        ],
      },
      {
        heading: '23.5 Forces & 23.6 Energy',
        points: [
          'Forces change speed or direction; resultant force F = m × a. Friction impedes motion and produces heating.',
          'Spring constant k = F / x (force per unit extension). Moment of a force = force × perpendicular distance from pivot.',
          'Energy stores: kinetic, gravitational potential, chemical, elastic, nuclear, electrostatic, internal (thermal). Principle of conservation of energy.',
          'Work done W = F × d. Renewable sources (solar, wind, hydro, geothermal, tides, waves, biofuels) vs non-renewable (fossil fuels, nuclear).',
        ],
      },
    ],
    keyEquationsOrTests: [
      'v = s / t · a = Δv / Δt · g = W / m · ρ = m / V',
      'F = m × a · k = F / x · Moment = F × d · W = F × d',
    ],
    mindMap: {
      centralTitle: '23. Motion, Forces & Energy',
      branches: [
        {
          id: 'p23-1',
          title: 'Kinematics & Properties',
          summary: 'Speed, graphs, mass, density',
          children: [
            { id: 'p23-1a', label: 'Motion Graphs', detail: 'd-t gradient = speed; v-t gradient = acceleration & area = distance.' },
            { id: 'p23-1b', label: 'Mass, Weight & Density', detail: 'g = W/m (N/kg); ρ = m/V (displacement method for irregular solids).' },
          ],
        },
        {
          id: 'p23-2',
          title: 'Forces & Energy Resources',
          summary: 'F=ma, moments, conservation',
          children: [
            { id: 'p23-2a', label: 'Forces & Moments', detail: 'F = ma; k = F/x; Moment = F × perpendicular distance.' },
            { id: 'p23-2b', label: 'Work & Energy', detail: 'W = Fd; energy conserved across stores; renewable vs fossil/nuclear.' },
          ],
        },
      ],
    },
  },
  {
    id: 'phys-24',
    number: 24,
    section: 'physics',
    title: 'Thermal physics',
    subtopics: [
      '24.1 Kinetic particle model of matter',
      '24.2 Thermal expansion of solids, liquids and gases',
      '24.3 Transfer of thermal energy',
    ],
    bulletNotes: [
      {
        heading: '24.1 Particle Model & 24.2 Thermal Expansion',
        points: [
          'Particle forces & spacing explain properties of solids, liquids, and gases.',
          'When heated, particles move/vibrate faster and average separation increases, causing thermal expansion (gases expand most, solids least). Used in liquid-in-glass thermometers.',
        ],
      },
      {
        heading: '24.3 Conduction, Convection & Radiation',
        points: [
          'Conduction: thermal energy transfer through solids (best in metals due to free electrons + lattice vibrations; poor in insulators/wood/air).',
          'Convection: occurs in liquids and gases—warm fluid expands, becomes less dense and rises, while cooler denser fluid sinks.',
          'Infrared radiation: thermal transfer by electromagnetic waves (requires no medium). Matte black surfaces are best emitters AND best absorbers; shiny silver surfaces are poor emitters/absorbers.',
          'Applications: metal pans (conduction), room radiators (convection), IR thermometers (radiation), vacuum flasks/building insulation.',
        ],
      },
    ],
    mindMap: {
      centralTitle: '24. Thermal Physics',
      branches: [
        {
          id: 'p24-1',
          title: 'Expansion & Particle Model',
          summary: 'Heating increases separation',
          children: [
            { id: 'p24-1a', label: 'Thermal Expansion', detail: 'Faster particle vibration/motion increases separation; liquid-in-glass thermometer.' },
          ],
        },
        {
          id: 'p24-2',
          title: 'Thermal Energy Transfer',
          summary: 'Conduction, convection, radiation',
          children: [
            { id: 'p24-2a', label: 'Conduction & Convection', detail: 'Metals conduct via free electrons; fluids convect via density changes.' },
            { id: 'p24-2b', label: 'Infrared Radiation', detail: 'Matte black = best absorber & emitter; shiny silver = best reflector.' },
          ],
        },
      ],
    },
  },
  {
    id: 'phys-25',
    number: 25,
    section: 'physics',
    title: 'Waves',
    subtopics: ['25.1 General properties of waves', '25.2 Light', '25.3 Electromagnetic spectrum'],
    diagramImage: '/src/assets/images/diagram_phys_optics_circuits_nuclear_1795764506413.jpg',
    bulletNotes: [
      {
        heading: '25.1 Wave Properties & 25.2 Light',
        points: [
          'Waves transfer energy without transferring matter.',
          'Frequency f (Hz) = wavelengths passing a point per second; Wavelength λ (m) = distance between two consecutive crests; Amplitude = maximum displacement from mean.',
          'Transverse waves (EM waves, water waves, S-waves): vibration perpendicular to energy transfer. Longitudinal waves (sound, P-waves): vibration parallel to energy transfer.',
          'Law of reflection: angle of incidence i = angle of reflection r (measured to the normal). Refraction: light bends toward the normal entering denser glass, away exiting into air.',
        ],
      },
      {
        heading: '25.3 Electromagnetic Spectrum',
        points: [
          'Order from lowest frequency/longest λ to highest frequency/shortest λ: Radio → Microwaves → Infrared → Visible → Ultraviolet → X-rays → Gamma rays.',
          'All EM waves travel at 3.0 × 10⁸ m/s in a vacuum (and approx. same in air).',
          'Uses: Radio (comms), Microwaves (phones/Bluetooth/ovens), IR (heaters/remotes/thermal imaging), Visible (vision/photography), UV (security marking/water sterilisation), X-rays (medical imaging/scanners), Gamma (cancer treatment/sterilisation/metal cracks).',
        ],
      },
    ],
    keyEquationsOrTests: [
      'Wave speed: v = f × λ',
      'EM speed in vacuum: c = 3.0 × 10⁸ m/s · Law of reflection: i = r',
    ],
    mindMap: {
      centralTitle: '25. Waves',
      branches: [
        {
          id: 'p25-1',
          title: 'Wave Motion & Light',
          summary: 'v = fλ, reflection & refraction',
          children: [
            { id: 'p25-1a', label: 'Transverse vs Longitudinal', detail: 'Perpendicular (light, water) vs parallel (sound) oscillation.' },
            { id: 'p25-1b', label: 'Reflection & Refraction', detail: 'i = r (measured to normal); light slows and bends toward normal in glass.' },
          ],
        },
        {
          id: 'p25-2',
          title: 'Electromagnetic Spectrum',
          summary: 'All travel at 3.0 × 10⁸ m/s',
          children: [
            { id: 'p25-2a', label: 'Spectrum Order', detail: 'Radio · Micro · IR · Visible · UV · X-ray · Gamma (↑ frequency, ↓ λ).' },
            { id: 'p25-2b', label: 'Applications', detail: 'Comms (radio/micro), imaging (IR/X-ray), sterilisation (UV/gamma).' },
          ],
        },
      ],
    },
  },
  {
    id: 'phys-26',
    number: 26,
    section: 'physics',
    title: 'Electricity',
    subtopics: ['26.1 Electrical quantities', '26.2 Electrical circuits', '26.3 Practical electricity'],
    diagramImage: '/src/assets/images/diagram_phys_optics_circuits_nuclear_1795764506413.jpg',
    bulletNotes: [
      {
        heading: '26.1 Charge, Current, p.d. & Resistance',
        points: [
          'Charge Q (coulombs C): unlike charges attract, like repel; charging by friction transfers negative electrons only. Metals conduct via free (delocalised) electrons.',
          'Electric current I = Q / t (measured by ammeter in series); Potential difference V (measured by voltmeter in parallel); Resistance R = V / I.',
          'Series circuits: current is identical everywhere; total V = sum of individual p.d.s; total R = R₁ + R₂.',
          'Parallel circuits: current splits at junctions (I_in = I_out); p.d. across each parallel branch is the same.',
        ],
      },
      {
        heading: '26.2 Components & 26.3 Practical Safety',
        points: [
          'Recognise circuit symbols: cell, battery, switch, fixed/variable resistor, NTC thermistor, LDR, heater, diode, LED, fuse, ammeter, voltmeter.',
          'Power P = I × V; Energy E = I × V × t; 1 kWh is used to calculate electricity cost.',
          'Hazards: damaged insulation, overheating cables, damp conditions, overloaded sockets.',
          'Switches, fuses, and trip switches are wired into the LIVE wire. Metal cases are earthed so a fault blows the fuse; plastic cases are double insulated.',
        ],
      },
    ],
    keyEquationsOrTests: [
      'I = Q / t · R = V / I · R_total = R₁ + R₂ (series)',
      'P = I × V · E = I × V × t · Cost = kWh × unit price',
    ],
    mindMap: {
      centralTitle: '26. Electricity',
      branches: [
        {
          id: 'p26-1',
          title: 'Quantities & Circuits',
          summary: 'Series vs parallel rules',
          children: [
            { id: 'p26-1a', label: 'Core Equations', detail: 'I = Q/t, R = V/I, P = IV, E = IVt.' },
            { id: 'p26-1b', label: 'Series vs Parallel', detail: 'Series: same I, V adds. Parallel: same V across branches, I splits.' },
          ],
        },
        {
          id: 'p26-2',
          title: 'Practical Safety',
          summary: 'Live wire, fuses & earthing',
          children: [
            { id: 'p26-2a', label: 'Live, Neutral, Earth', detail: 'Switches & fuses always on the LIVE wire; earth wire protects metal casings.' },
            { id: 'p26-2b', label: 'Double Insulation', detail: 'Non-conducting outer plastic casing eliminates shock risk without earth wire.' },
          ],
        },
      ],
    },
  },
  {
    id: 'phys-27',
    number: 27,
    section: 'physics',
    title: 'Nuclear physics',
    subtopics: ['27.1 The nuclear model of the atom', '27.2 Radioactivity'],
    bulletNotes: [
      {
        heading: '27.1 Nuclear Atom & Isotopes',
        points: [
          'Atom consists of a tiny positively charged nucleus (protons + neutrons) orbited by negatively charged electrons.',
          'Proton number Z = protons; Nucleon number A = protons + neutrons; Neutrons = A − Z.',
          'Isotopes are atoms of the same element (same Z) with different numbers of neutrons (different A).',
        ],
      },
      {
        heading: '27.2 Radioactivity, Half-Life & Safety',
        points: [
          'Radioactive decay is spontaneous and random from an unstable nucleus, detected using a GM tube/counter (β, γ) or cloud chamber/spark counter (α), above background radiation.',
          'α-particles (2p + 2n, helium nuclei): highest ionising power, stopped by paper/few cm air. β-particles (high-speed electrons): medium ionising/penetrating, stopped by thin aluminium. γ-rays (high-freq EM): lowest ionising, highest penetration, reduced by thick lead.',
          'Half-life = time taken for half the unstable nuclei in a sample to decay.',
          'Uses: smoke alarms (α), thickness control (β), food/equipment sterilisation & cancer diagnosis/treatment (γ). Safety: minimise exposure time, maximise distance (tongs), use lead shielding.',
        ],
      },
    ],
    keyEquationsOrTests: ['Neutron number N = A − Z · Half-life: N → N/2 → N/4 → N/8'],
    mindMap: {
      centralTitle: '27. Nuclear Physics',
      branches: [
        {
          id: 'p27-1',
          title: 'Nuclear Model & Isotopes',
          summary: 'Z, A and neutron count',
          children: [
            { id: 'p27-1a', label: 'Z & A Definitions', detail: 'Z = protons; A = protons + neutrons; isotopes have same Z, different N.' },
          ],
        },
        {
          id: 'p27-2',
          title: 'α, β, γ & Half-Life',
          summary: 'Properties, uses & safety',
          children: [
            { id: 'p27-2a', label: '3 Emissions', detail: 'α (He nucleus, paper), β (e⁻, Al), γ (EM wave, thick lead).' },
            { id: 'p27-2b', label: 'Applications & Safety', detail: 'Smoke alarms (α), thickness (β), cancer/sterilisation (γ); time, distance, shielding.' },
          ],
        },
      ],
    },
  },
];
