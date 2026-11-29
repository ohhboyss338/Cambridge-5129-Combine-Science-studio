import type { ScienceSection } from '../types.ts';

export type ScienceGameId = 'memory' | 'blitz' | 'sequence' | 'classifier' | 'diagram_fill';

export interface ScienceGameMeta {
  id: ScienceGameId;
  title: string;
  subtitle: string;
  howToPlay: string;
  durationLabel: string;
}

export const SCIENCE_GAMES_META: ScienceGameMeta[] = [
  {
    id: 'diagram_fill',
    title: 'Diagram Label Fill-in-Blank',
    subtitle: 'Type the missing scientific name on picture & lab diagrams',
    howToPlay: 'Look at the highlighted pin on the diagram, read the prompt above it, and type the missing label.',
    durationLabel: '10 Pins · Diagram Type-In',
  },
  {
    id: 'memory',
    title: 'Concept Memory Flip',
    subtitle: 'Match syllabus terms, tests & equations with their meanings',
    howToPlay: 'Flip two cards at a time to pair each Cambridge 5129 term or test with its correct result.',
    durationLabel: '6 Pairs · Streak Bonus',
  },
  {
    id: 'blitz',
    title: '60s Science Blitz',
    subtitle: 'Fast-fire diagram & syllabus quiz against the clock',
    howToPlay: 'Answer rapid questions from your selected science section in 60 seconds with streak multipliers.',
    durationLabel: '60s Arcade · 3 Lives',
  },
  {
    id: 'sequence',
    title: 'Pathway & Process Builder',
    subtitle: 'Order biological, chemical & physical steps cleanly',
    howToPlay: 'Arrange shuffled syllabus steps (reflex arc, salt prep, EM spectrum) into the exact scientific sequence.',
    durationLabel: '3 Rounds · Step Check',
  },
  {
    id: 'classifier',
    title: 'Lab Bucket Classifier',
    subtitle: 'Sort concepts into the right scientific category fast',
    howToPlay: 'Read each card and drop it into the matching scientific bucket to build accuracy and combo streaks.',
    durationLabel: '10 Cards · Category Rush',
  },
];

// ================= 1. MEMORY PAIR MATCH DATA =================
export interface MemoryPairItem {
  id: string;
  topicRef: string;
  term: string;
  match: string;
}

export const MEMORY_PAIRS_BY_SECTION: Record<ScienceSection, MemoryPairItem[]> = {
  biology: [
    { id: 'bm-1', topicRef: 'Topic 1', term: 'Mitochondria', match: 'Site of aerobic respiration releasing ATP' },
    { id: 'bm-2', topicRef: 'Topic 1', term: 'Osmosis', match: 'Water moves high → low water potential via membrane' },
    { id: 'bm-3', topicRef: 'Topic 2', term: 'Enzyme Denaturation', match: 'Active site shape permanently altered by heat/pH' },
    { id: 'bm-4', topicRef: 'Topic 3', term: 'Xylem Vessels', match: 'Transports water & mineral ions upward' },
    { id: 'bm-5', topicRef: 'Topic 3', term: 'Phloem Tissue', match: 'Translocates sucrose & amino acids' },
    { id: 'bm-6', topicRef: 'Topic 4', term: "Benedict's Test (heated)", match: 'Blue turns brick-red for reducing sugars' },
    { id: 'bm-7', topicRef: 'Topic 4', term: 'Biuret Reagent', match: 'Turns lilac/purple when protein is present' },
    { id: 'bm-8', topicRef: 'Topic 4', term: 'Iodine Solution', match: 'Turns blue-black in the presence of starch' },
    { id: 'bm-9', topicRef: 'Topic 5', term: 'Limewater Test (CO₂)', match: 'Expired air turns limewater milky/cloudy' },
    { id: 'bm-10', topicRef: 'Topic 7', term: 'Left Ventricle', match: 'Thickest muscular wall pumping to aorta' },
    { id: 'bm-11', topicRef: 'Topic 9', term: 'Insulin Hormone', match: 'Lowers blood glucose by converting to glycogen' },
    { id: 'bm-12', topicRef: 'Topic 12', term: 'Decomposers', match: 'Bacteria & fungi recycling nutrients in ecosystems' },
  ],
  chemistry: [
    { id: 'cm-1', topicRef: 'Topic 13', term: 'Sublimation', match: 'Solid changes directly into a gas on heating' },
    { id: 'cm-2', topicRef: 'Topic 14', term: 'Ionic Lattice', match: 'Electrostatic attraction between + and − ions' },
    { id: 'cm-3', topicRef: 'Topic 14', term: 'Rf Value', match: 'Distance moved by dye ÷ distance by solvent front' },
    { id: 'cm-4', topicRef: 'Topic 16', term: 'Exothermic Reaction', match: 'Releases thermal energy; surroundings warm up' },
    { id: 'cm-5', topicRef: 'Topic 17', term: 'Oxygen Gas Test', match: 'Relights a glowing wooden splint' },
    { id: 'cm-6', topicRef: 'Topic 18', term: 'Hydrogen Gas Test', match: 'Burns with a squeaky pop using a lit splint' },
    { id: 'cm-7', topicRef: 'Topic 18', term: 'Ammonia Gas Test', match: 'Turns damp red litmus paper blue' },
    { id: 'cm-8', topicRef: 'Topic 19', term: 'Group VIII Noble Gases', match: 'Full outer electron shell; chemically unreactive' },
    { id: 'cm-9', topicRef: 'Topic 19', term: 'Chlorine Gas Test', match: 'Bleaches damp blue litmus paper white' },
    { id: 'cm-10', topicRef: 'Topic 20', term: 'Galvanising Steel', match: 'Zinc coating provides sacrificial rust protection' },
    { id: 'cm-11', topicRef: 'Topic 21', term: 'Hydrogen Fuel Cell', match: 'Produces only water and electrical energy' },
    { id: 'cm-12', topicRef: 'Topic 22', term: 'Alkene Bromine Test', match: 'Orange aqueous bromine decolourises immediately' },
  ],
  physics: [
    { id: 'pm-1', topicRef: 'Topic 23', term: 'Average Speed', match: 'v = total distance ÷ total time (m/s)' },
    { id: 'pm-2', topicRef: 'Topic 23', term: 'Density', match: 'ρ = mass ÷ volume (kg/m³ or g/cm³)' },
    { id: 'pm-3', topicRef: 'Topic 23', term: 'Kinetic Energy', match: 'Ek = ½mv² (measured in Joules)' },
    { id: 'pm-4', topicRef: 'Topic 24', term: 'Convection', match: 'Thermal transfer via fluid density currents' },
    { id: 'pm-5', topicRef: 'Topic 24', term: 'Infrared Radiation', match: 'Transfers thermal energy across a vacuum' },
    { id: 'pm-6', topicRef: 'Topic 25', term: 'Wave Equation', match: 'v = f × λ (speed = frequency × wavelength)' },
    { id: 'pm-7', topicRef: 'Topic 25', term: 'Law of Reflection', match: 'Angle of incidence equals angle of reflection' },
    { id: 'pm-8', topicRef: 'Topic 26', term: "Ohm's Law", match: 'V = I × R (Voltage = Current × Resistance)' },
    { id: 'pm-9', topicRef: 'Topic 26', term: 'Electrical Power', match: 'P = I × V (Watts = Amperes × Volts)' },
    { id: 'pm-10', topicRef: 'Topic 26', term: 'Fuse Safety Rating', match: 'Melts to break live circuit on excess current' },
    { id: 'pm-11', topicRef: 'Topic 27', term: 'Alpha Particle (α)', match: '2 protons + 2 neutrons; stopped by paper' },
    { id: 'pm-12', topicRef: 'Topic 27', term: 'Half-Life', match: 'Time for radioactive count rate to halve' },
  ],
};

// ================= 2. PROCESS CHAIN SORTER DATA =================
export interface ProcessChainPuzzle {
  id: string;
  topicRef: string;
  title: string;
  directionHint: string;
  steps: string[];
  explanation: string;
}

export const PROCESS_CHAINS_BY_SECTION: Record<ScienceSection, ProcessChainPuzzle[]> = {
  biology: [
    {
      id: 'bseq-1',
      topicRef: 'Topic 9 · Coordination & Control',
      title: 'Reflex Arc Signal Pathway',
      directionHint: 'Order from initial stimulus detection to response:',
      steps: [
        'Stimulus detected by receptor',
        'Sensory neurone conducts impulse to CNS',
        'Relay neurone in spinal cord links impulse',
        'Motor neurone carries impulse outward',
        'Effector (muscle or gland) responds',
      ],
      explanation: 'A reflex arc bypasses conscious brain processing: receptor → sensory → relay (CNS) → motor → effector.',
    },
    {
      id: 'bseq-2',
      topicRef: 'Topic 3 · Plant Transport',
      title: 'Transpiration Water Pathway',
      directionHint: 'Trace water from soil into the atmosphere:',
      steps: [
        'Water enters root hair cell by osmosis',
        'Water crosses root cortex cells',
        'Water travels up hollow xylem vessels',
        'Water evaporates from spongy mesophyll walls',
        'Water vapour diffuses out through open stomata',
      ],
      explanation: 'Transpiration pull draws water up xylem vessels from root hairs to leaf air spaces and out via stomata.',
    },
    {
      id: 'bseq-3',
      topicRef: 'Topic 4 · Human Nutrition',
      title: 'Passage Through Alimentary Canal',
      directionHint: 'Arrange organs from ingestion to egestion:',
      steps: [
        'Mouth: mechanical chewing & salivary amylase',
        'Oesophagus: peristalsis moves bolus down',
        'Stomach: HCl kills bacteria & pepsin digests protein',
        'Small intestine: enzymes finish digestion & villi absorb',
        'Large intestine: remaining water absorbed; faeces formed',
      ],
      explanation: 'Food travels sequentially along the alimentary canal, with chemical absorption peaking in the small intestine.',
    },
    {
      id: 'bseq-4',
      topicRef: 'Topic 7 · Transport in Humans',
      title: 'Double Circulation Blood Route',
      directionHint: 'Follow deoxygenated blood from body back to aorta:',
      steps: [
        'Vena cava brings deoxygenated blood to right atrium',
        'Right ventricle pumps blood to pulmonary artery',
        'Alveoli capillaries oxygenate blood in lungs',
        'Pulmonary vein returns blood to left atrium',
        'Left ventricle pumps oxygenated blood into aorta',
      ],
      explanation: 'The right side pumps to the lungs (low pressure); the thick-walled left ventricle pumps to the whole body.',
    },
  ],
  chemistry: [
    {
      id: 'cseq-1',
      topicRef: 'Topic 18 · Salt Preparation',
      title: 'Preparing Pure Copper(II) Sulfate Crystals',
      directionHint: 'Order the laboratory steps from acid + insoluble base:',
      steps: [
        'Warm dilute sulfuric acid gently in a beaker',
        'Add excess black copper(II) oxide until solid remains',
        'Filter mixture to remove unreacted copper(II) oxide',
        'Heat blue filtrate to evaporate to crystallisation point',
        'Leave solution to cool, filter and pat crystals dry',
      ],
      explanation: 'Adding excess insoluble CuO ensures all acid reacts; filtration removes excess solid before crystallisation.',
    },
    {
      id: 'cseq-2',
      topicRef: 'Topic 14 · Separation Techniques',
      title: 'Paper Chromatography Experiment',
      directionHint: 'Arrange practical steps from setup to Rf calculation:',
      steps: [
        'Draw baseline on filter paper using a pencil',
        'Place concentrated ink spots along the pencil line',
        'Suspend paper in solvent kept below the baseline',
        'Wait for solvent front to rise and separate dyes',
        'Measure dye distance ÷ solvent front distance for Rf',
      ],
      explanation: 'Pencil graphite is insoluble so it does not run; keeping solvent below spots prevents dyes dissolving directly into the beaker.',
    },
    {
      id: 'cseq-3',
      topicRef: 'Topic 20 · Metals',
      title: 'Reactivity Series (Most → Least Reactive)',
      directionHint: 'Sort these 5 metals from MOST reactive to LEAST reactive:',
      steps: [
        'Potassium (reacts violently with cold water)',
        'Magnesium (reacts rapidly with dilute acid)',
        'Zinc (displaces iron from iron sulfate)',
        'Iron (displaces copper from copper sulfate)',
        'Copper (does not react with dilute hydrochloric acid)',
      ],
      explanation: 'Cambridge 5129 order: K > Na > Ca > Mg > Al > (C) > Zn > Fe > (H) > Cu > Ag > Au.',
    },
    {
      id: 'cseq-4',
      topicRef: 'Topic 22 · Organic Chemistry',
      title: 'Petroleum Fractions (Lowest → Highest Boiling Point)',
      directionHint: 'Order from coolest top column outlet to hottest bottom:',
      steps: [
        'Refinery gas (bottled heating & cooking gas)',
        'Gasoline / Petrol (car fuel)',
        'Kerosene / Paraffin (aircraft jet fuel)',
        'Diesel oil (lorry & train engines)',
        'Bitumen (road surfacing & roofing)',
      ],
      explanation: 'Smaller hydrocarbon chains have weaker intermolecular forces, lower boiling points, and condense near the top.',
    },
  ],
  physics: [
    {
      id: 'pseq-1',
      topicRef: 'Topic 25 · Electromagnetic Spectrum',
      title: 'EM Spectrum (Longest λ → Shortest λ)',
      directionHint: 'Order from longest wavelength / lowest frequency to shortest:',
      steps: [
        'Radio waves (broadcasting & communications)',
        'Microwaves (satellite links & cooking)',
        'Infrared & Visible light (thermal imaging & optics)',
        'Ultraviolet (fluorescence & sterilisation)',
        'X-rays & Gamma rays (medical imaging & radiotherapy)',
      ],
      explanation: 'All EM waves travel at 3.0 × 10⁸ m/s in vacuum; wavelength decreases as frequency increases from radio to gamma.',
    },
    {
      id: 'pseq-2',
      topicRef: 'Topic 23 · Energy Transfers',
      title: 'Fossil-Fuel Power Station Energy Chain',
      directionHint: 'Trace energy stores from fuel to national grid:',
      steps: [
        'Chemical energy stored in coal or natural gas',
        'Thermal energy boils water into high-pressure steam',
        'Kinetic energy spins turbine blades',
        'Generator transfers kinetic store into electrical power',
        'Step-up transformer raises voltage for transmission lines',
      ],
      explanation: 'High-voltage transmission reduces current (I) so power lost as heat (I²R) in cables is minimised.',
    },
    {
      id: 'pseq-3',
      topicRef: 'Topic 27 · Nuclear Physics',
      title: 'Radiation Penetration (Least → Most Penetrating)',
      directionHint: 'Order radiation types from easiest to stop to hardest to stop:',
      steps: [
        'Alpha (α): stopped by a single sheet of paper',
        'Beta (β): passes paper; stopped by thin aluminium',
        'Gamma (γ): penetrates aluminium; reduced by thick lead',
      ],
      explanation: 'Alpha is most ionising and least penetrating; gamma is weakly ionising and most penetrating.',
    },
    {
      id: 'pseq-4',
      topicRef: 'Topic 26 · Electrical Safety',
      title: 'Fuse Protection Sequence During Fault',
      directionHint: 'Order what happens when a live wire shorts to a casing:',
      steps: [
        'Live wire touches earthed metal appliance casing',
        'Large fault current surges through low-resistance earth path',
        'Thin fuse wire heats rapidly and melts',
        'Live circuit breaks immediately, preventing electric shock',
      ],
      explanation: 'A fuse is always wired on the live side so melting isolates the appliance from high mains potential.',
    },
  ],
};

// ================= 3. LAB BUCKET CLASSIFIER DATA =================
export interface ClassifierDeck {
  id: string;
  topicRef: string;
  title: string;
  buckets: { id: string; label: string; hint: string }[];
  cards: {
    id: string;
    item: string;
    bucketId: string;
    reason: string;
  }[];
}

export const CLASSIFIER_DECKS_BY_SECTION: Record<ScienceSection, ClassifierDeck[]> = {
  biology: [
    {
      id: 'bcat-1',
      topicRef: 'Topic 1 · Cells',
      title: 'Animal Cell vs Plant-Specific Structures',
      buckets: [
        { id: 'both', label: 'Both Animal & Plant', hint: 'Shared eukaryotic features' },
        { id: 'plant', label: 'Plant Cells Only', hint: 'Extra structural/photosynthetic parts' },
      ],
      cards: [
        { id: 'bc1-1', item: 'Nucleus (DNA control centre)', bucketId: 'both', reason: 'Both animal and plant cells contain a nucleus.' },
        { id: 'bc1-2', item: 'Cellulose Cell Wall', bucketId: 'plant', reason: 'Only plant cells have a rigid cellulose wall outside the membrane.' },
        { id: 'bc1-3', item: 'Chloroplasts with Chlorophyll', bucketId: 'plant', reason: 'Chloroplasts carry out photosynthesis exclusively in green plant cells.' },
        { id: 'bc1-4', item: 'Mitochondria (aerobic respiration)', bucketId: 'both', reason: 'Both plant and animal cells respire aerobically in mitochondria.' },
        { id: 'bc1-5', item: 'Large Permanent Sap Vacuole', bucketId: 'plant', reason: 'Plant cells hold a large central sap vacuole to maintain turgor.' },
        { id: 'bc1-6', item: 'Partially Permeable Cell Membrane', bucketId: 'both', reason: 'Every living cell uses a cell membrane to regulate entry and exit.' },
        { id: 'bc1-7', item: 'Cytoplasm (metabolic site)', bucketId: 'both', reason: 'Metabolic chemical reactions occur in the cytoplasm of both cell types.' },
        { id: 'bc1-8', item: 'Ribosomes (protein synthesis)', bucketId: 'both', reason: 'Both animal and plant cells synthesise proteins at ribosomes.' },
      ],
    },
    {
      id: 'bcat-2',
      topicRef: 'Topic 6 · Respiration',
      title: 'Aerobic vs Anaerobic Respiration',
      buckets: [
        { id: 'aerobic', label: 'Aerobic Respiration', hint: 'Uses O₂ · High energy yield' },
        { id: 'anaerobic', label: 'Anaerobic Respiration', hint: 'No O₂ · Less energy released' },
      ],
      cards: [
        { id: 'bc2-1', item: 'Releases CO₂ + H₂O as products', bucketId: 'aerobic', reason: 'Complete oxidation of glucose with oxygen produces carbon dioxide and water.' },
        { id: 'bc2-2', item: 'Produces lactic acid in muscles', bucketId: 'anaerobic', reason: 'During vigorous exercise without enough O₂, muscles form lactic acid.' },
        { id: 'bc2-3', item: 'Releases much more energy per glucose', bucketId: 'aerobic', reason: 'Aerobic respiration completely breaks down glucose for maximum ATP.' },
        { id: 'bc2-4', item: 'Produces ethanol + CO₂ in yeast', bucketId: 'anaerobic', reason: 'Yeast carries out anaerobic fermentation for bread and biofuels.' },
        { id: 'bc2-5', item: 'Creates an oxygen debt after sprinting', bucketId: 'anaerobic', reason: 'Extra oxygen is needed after exercise to break down accumulated lactic acid.' },
        { id: 'bc2-6', item: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O', bucketId: 'aerobic', reason: 'Balanced symbol equation for aerobic respiration.' },
        { id: 'bc2-7', item: 'Occurs primarily inside mitochondria', bucketId: 'aerobic', reason: 'Aerobic respiration completes inside mitochondria.' },
        { id: 'bc2-8', item: 'Causes muscle fatigue during sprint', bucketId: 'anaerobic', reason: 'Lactic acid buildup contributes to muscle cramp and fatigue.' },
      ],
    },
  ],
  chemistry: [
    {
      id: 'ccat-1',
      topicRef: 'Topic 14 · Bonding',
      title: 'Ionic vs Simple Covalent Compounds',
      buckets: [
        { id: 'ionic', label: 'Ionic Compound', hint: 'Metal + non-metal · Electron transfer' },
        { id: 'covalent', label: 'Simple Covalent', hint: 'Non-metals · Shared electron pairs' },
      ],
      cards: [
        { id: 'cc1-1', item: 'Sodium chloride (NaCl)', bucketId: 'ionic', reason: 'Metal Na transfers an electron to non-metal Cl to form Na⁺ and Cl⁻.' },
        { id: 'cc1-2', item: 'Methane (CH₄)', bucketId: 'covalent', reason: 'Carbon shares pairs of electrons with four hydrogen atoms.' },
        { id: 'cc1-3', item: 'High melting point giant lattice', bucketId: 'ionic', reason: 'Strong electrostatic forces between oppositely charged ions need high energy to break.' },
        { id: 'cc1-4', item: 'Low boiling point gas/liquid (H₂O, CO₂)', bucketId: 'covalent', reason: 'Weak intermolecular forces between simple molecules need little energy to overcome.' },
        { id: 'cc1-5', item: 'Conducts electricity when molten/aqueous', bucketId: 'ionic', reason: 'Free-moving ions carry electrical charge when melted or dissolved.' },
        { id: 'cc1-6', item: 'Does NOT conduct electricity in any state', bucketId: 'covalent', reason: 'Simple covalent molecules have no free ions or delocalised electrons.' },
        { id: 'cc1-7', item: 'Magnesium oxide (MgO)', bucketId: 'ionic', reason: 'Mg²⁺ and O²⁻ ions attract strongly in a giant ionic lattice.' },
        { id: 'cc1-8', item: 'Hydrogen chloride gas (HCl)', bucketId: 'covalent', reason: 'Two non-metals (H and Cl) share one pair of electrons.' },
      ],
    },
    {
      id: 'ccat-2',
      topicRef: 'Topic 18 & 22 · Acids & Hydrocarbons',
      title: 'Acids vs Alkalis (pH & Reactions)',
      buckets: [
        { id: 'acid', label: 'Acidic (pH < 7)', hint: 'H⁺ donor · Red/orange indicator' },
        { id: 'alkali', label: 'Alkaline (pH > 7)', hint: 'OH⁻ source · Blue/purple indicator' },
      ],
      cards: [
        { id: 'cc2-1', item: 'Aqueous H⁺ ions in solution', bucketId: 'acid', reason: 'Acids dissolve in water to release hydrogen ions (H⁺).' },
        { id: 'cc2-2', item: 'Aqueous OH⁻ ions (e.g. NaOH)', bucketId: 'alkali', reason: 'Alkalis are soluble bases supplying hydroxide ions (OH⁻).' },
        { id: 'cc2-3', item: 'Turns methyl orange red', bucketId: 'acid', reason: 'Methyl orange is red in acidic solutions and yellow in alkaline solutions.' },
        { id: 'cc2-4', item: 'Turns thymolphthalein blue', bucketId: 'alkali', reason: 'Thymolphthalein is colourless in acid/neutral and blue in alkali.' },
        { id: 'cc2-5', item: 'Reacts with carbonate → CO₂ gas', bucketId: 'acid', reason: 'Acid + metal carbonate → salt + water + carbon dioxide.' },
        { id: 'cc2-6', item: 'Reacts with ammonium salt → NH₃ gas', bucketId: 'alkali', reason: 'Warming an alkali with an ammonium salt releases pungent ammonia.' },
        { id: 'cc2-7', item: 'Universal indicator pH 1–2 (red)', bucketId: 'acid', reason: 'Strong acids give red universal indicator colour around pH 1–2.' },
        { id: 'cc2-8', item: 'Universal indicator pH 13–14 (violet)', bucketId: 'alkali', reason: 'Strong alkalis give purple/violet universal indicator colour.' },
      ],
    },
  ],
  physics: [
    {
      id: 'pcat-1',
      topicRef: 'Topic 23 · Motion & Forces',
      title: 'Scalar vs Vector Quantities',
      buckets: [
        { id: 'scalar', label: 'Scalar Quantity', hint: 'Magnitude only' },
        { id: 'vector', label: 'Vector Quantity', hint: 'Magnitude + direction' },
      ],
      cards: [
        { id: 'pc1-1', item: 'Speed (m/s)', bucketId: 'scalar', reason: 'Speed has size only; velocity adds direction.' },
        { id: 'pc1-2', item: 'Velocity (m/s due North)', bucketId: 'vector', reason: 'Velocity specifies both speed and direction.' },
        { id: 'pc1-3', item: 'Mass (kg)', bucketId: 'scalar', reason: 'Mass is a scalar measure of matter; weight is a vector force.' },
        { id: 'pc1-4', item: 'Force & Weight (N)', bucketId: 'vector', reason: 'Every force acts in a specific direction.' },
        { id: 'pc1-5', item: 'Distance (m)', bucketId: 'scalar', reason: 'Total path length without direction is scalar.' },
        { id: 'pc1-6', item: 'Acceleration (m/s²)', bucketId: 'vector', reason: 'Acceleration measures rate of change of velocity (a vector).' },
        { id: 'pc1-7', item: 'Energy & Time (J, s)', bucketId: 'scalar', reason: 'Energy and time have magnitude only, no direction.' },
        { id: 'pc1-8', item: 'Displacement (m East)', bucketId: 'vector', reason: 'Shortest straight-line change in position with direction.' },
      ],
    },
    {
      id: 'pcat-2',
      topicRef: 'Topic 26 · Circuits',
      title: 'Series vs Parallel Circuits',
      buckets: [
        { id: 'series', label: 'Series Circuit', hint: 'Single loop path' },
        { id: 'parallel', label: 'Parallel Circuit', hint: 'Multiple branches' },
      ],
      cards: [
        { id: 'pc2-1', item: 'Current is identical everywhere (I₁ = I₂)', bucketId: 'series', reason: 'In a single loop, charge flows at the same rate through every component.' },
        { id: 'pc2-2', item: 'Potential difference is same across branches', bucketId: 'parallel', reason: 'Each parallel branch connects directly across the same supply p.d.' },
        { id: 'pc2-3', item: 'Total resistance R = R₁ + R₂', bucketId: 'series', reason: 'Resistors in series simply add up.' },
        { id: 'pc2-4', item: 'Combined R is less than smallest branch resistor', bucketId: 'parallel', reason: 'Adding parallel paths gives current more routes, lowering total R.' },
        { id: 'pc2-5', item: 'Household lighting circuits use this layout', bucketId: 'parallel', reason: 'Lamps stay at full brightness and work independently if one breaks.' },
        { id: 'pc2-6', item: 'One broken bulb switches off whole loop', bucketId: 'series', reason: 'An open gap anywhere in a series loop stops all current.' },
        { id: 'pc2-7', item: 'Source p.d. is shared across components', bucketId: 'series', reason: 'V_total = V₁ + V₂ across series components.' },
        { id: 'pc2-8', item: 'Junction current I_total = I₁ + I₂', bucketId: 'parallel', reason: 'Total current from the supply splits between the branches.' },
      ],
    },
  ],
};

// ================= 4. DIAGRAM LABEL FILL-IN-THE-BLANK DATA =================
export interface DiagramFillChallenge {
  id: string;
  topicRef: string;
  sourceQuestionId: string;
  pinNumber: number;
  promptWithBlank: string;
  answer: string;
  acceptedAnswers: string[];
  hint: string;
  explanation: string;
}

export const DIAGRAM_FILL_CHALLENGES_BY_SECTION: Record<ScienceSection, DiagramFillChallenge[]> = {
  biology: [
    {
      id: 'bdf-1',
      topicRef: 'Topic 1 · Cells',
      sourceQuestionId: 'bio-lbl-1',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 points to the organelle containing genetic DNA that controls cell activities: ________.',
      answer: 'Nucleus',
      acceptedAnswers: ['nucleus', 'animal cell nucleus', 'cell nucleus'],
      hint: 'Starts with N (7 letters)',
      explanation: 'The nucleus stores chromosomes (DNA) and controls cellular metabolism and division.',
    },
    {
      id: 'bdf-2',
      topicRef: 'Topic 1 · Cells',
      sourceQuestionId: 'bio-lbl-1',
      pinNumber: 2,
      promptWithBlank: 'Pin #2 highlights the site of aerobic respiration releasing ATP energy: ________.',
      answer: 'Mitochondrion',
      acceptedAnswers: ['mitochondrion', 'mitochondria'],
      hint: 'Starts with M (13 letters)',
      explanation: 'Mitochondria carry out aerobic respiration to release energy needed for active transport and contraction.',
    },
    {
      id: 'bdf-3',
      topicRef: 'Topic 1 · Cells',
      sourceQuestionId: 'bio-lbl-1',
      pinNumber: 4,
      promptWithBlank: 'Pin #4 points to the green plant organelle containing chlorophyll for photosynthesis: ________.',
      answer: 'Chloroplast',
      acceptedAnswers: ['chloroplast', 'chloroplasts'],
      hint: 'Starts with C (11 letters)',
      explanation: 'Chloroplasts trap light energy using chlorophyll to synthesise glucose from CO₂ and water.',
    },
    {
      id: 'bdf-4',
      topicRef: 'Topic 1 · Cells',
      sourceQuestionId: 'bio-lbl-2',
      pinNumber: 2,
      promptWithBlank: 'Pin #2 points to the rigid outer cellulose boundary surrounding the plant cell: ________.',
      answer: 'Cell Wall',
      acceptedAnswers: ['cell wall', 'cellulose cell wall'],
      hint: '2 words · C___ W___',
      explanation: 'The cellulose cell wall is freely permeable and prevents the plant cell from bursting during osmosis.',
    },
    {
      id: 'bdf-5',
      topicRef: 'Topic 3 · Plant Nutrition',
      sourceQuestionId: 'bio-lbl-3',
      pinNumber: 2,
      promptWithBlank: 'Pin #2 marks the tall, chloroplast-packed layer near the upper leaf surface: ________.',
      answer: 'Palisade Mesophyll',
      acceptedAnswers: ['palisade mesophyll', 'palisade', 'palisade layer', 'palisade cells'],
      hint: 'P_______ M________',
      explanation: 'Palisade mesophyll cells are vertically packed beneath the upper epidermis to maximise light absorption.',
    },
    {
      id: 'bdf-6',
      topicRef: 'Topic 3 · Plant Nutrition',
      sourceQuestionId: 'bio-lbl-4',
      pinNumber: 3,
      promptWithBlank: 'Pin #3 points to the pore in the lower epidermis controlling gas exchange: ________.',
      answer: 'Stoma',
      acceptedAnswers: ['stoma', 'stomata', 'guard cells', 'stoma & guard cells', 'stoma and guard cells'],
      hint: 'Starts with S (5 letters)',
      explanation: 'Stomata flanked by guard cells allow CO₂ in and O₂ and water vapour to diffuse out.',
    },
    {
      id: 'bdf-7',
      topicRef: 'Topic 7 · Transport in Humans',
      sourceQuestionId: 'bio-lbl-5',
      pinNumber: 4,
      promptWithBlank: 'Pin #4 highlights the heart chamber with the thickest muscular wall pumping blood to the body: ________.',
      answer: 'Left Ventricle',
      acceptedAnswers: ['left ventricle'],
      hint: 'L___ V________',
      explanation: 'The left ventricle generates high pressure to pump oxygenated blood all around the systemic circulation.',
    },
    {
      id: 'bdf-8',
      topicRef: 'Topic 7 · Transport in Humans',
      sourceQuestionId: 'bio-lbl-6',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 points to the largest artery carrying oxygenated blood out of the left ventricle: ________.',
      answer: 'Aorta',
      acceptedAnswers: ['aorta'],
      hint: 'Starts with A (5 letters)',
      explanation: 'The aorta arches out from the left ventricle to distribute oxygenated blood to tissues.',
    },
    {
      id: 'bdf-9',
      topicRef: 'Topic 5 · Respiration',
      sourceQuestionId: 'bio-lbl-8',
      pinNumber: 2,
      promptWithBlank: 'Pin #2 marks the tiny thin-walled air sac in the lungs where gas exchange occurs: ________.',
      answer: 'Alveolus',
      acceptedAnswers: ['alveolus', 'alveoli', 'alveolar air space', 'air sac'],
      hint: 'Starts with A (8 letters)',
      explanation: 'Millions of alveoli provide a massive surface area with moist, one-cell-thick walls for diffusion.',
    },
    {
      id: 'bdf-10',
      topicRef: 'Topic 9 · Coordination',
      sourceQuestionId: 'bio-lbl-12',
      pinNumber: 3,
      promptWithBlank: 'Pin #3 highlights the fatty insulating layer speeding up nerve impulses along the axon: ________.',
      answer: 'Myelin Sheath',
      acceptedAnswers: ['myelin sheath', 'myelin'],
      hint: 'M_____ S_____',
      explanation: 'The myelin sheath insulates the axon so electrical nerve impulses travel rapidly.',
    },
  ],
  chemistry: [
    {
      id: 'cdf-1',
      topicRef: 'Topic 14 · Purification',
      sourceQuestionId: 'chem-lbl-1',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 marks the instrument measuring boiling vapour temperature at the flask neck: ________.',
      answer: 'Thermometer',
      acceptedAnswers: ['thermometer'],
      hint: 'Starts with T (11 letters)',
      explanation: 'A sharp constant boiling temperature on the thermometer confirms purity of the distillate.',
    },
    {
      id: 'cdf-2',
      topicRef: 'Topic 14 · Purification',
      sourceQuestionId: 'chem-lbl-1',
      pinNumber: 3,
      promptWithBlank: 'Pin #3 highlights the water-cooled glass tube that turns hot vapour back into liquid: ________.',
      answer: 'Condenser',
      acceptedAnswers: ['condenser', 'liebig condenser', 'water condenser'],
      hint: 'Starts with C (9 letters)',
      explanation: 'Cold water flows through the outer jacket of the condenser to cool and condense rising vapour.',
    },
    {
      id: 'cdf-3',
      topicRef: 'Topic 14 · Purification',
      sourceQuestionId: 'chem-lbl-1',
      pinNumber: 4,
      promptWithBlank: 'Pin #4 points to the glassware collecting the pure liquid distillate at the end: ________.',
      answer: 'Conical Flask',
      acceptedAnswers: ['conical flask', 'conical flask (distillate)', 'flask'],
      hint: 'C______ F____',
      explanation: 'A conical flask has a narrow neck to reduce splashing while collecting condensed distillate.',
    },
    {
      id: 'cdf-4',
      topicRef: 'Topic 14 · Practical Skills',
      sourceQuestionId: 'chem-lbl-2',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 shows the gas laboratory heat source placed beneath the tripod: ________.',
      answer: 'Bunsen Burner',
      acceptedAnswers: ['bunsen burner', 'bunsen', 'burner'],
      hint: 'B_____ B_____',
      explanation: 'Opening the air hole of a Bunsen burner produces a hot roaring blue flame for heating.',
    },
    {
      id: 'cdf-5',
      topicRef: 'Topic 14 · Bonding',
      sourceQuestionId: 'chem-lbl-2',
      pinNumber: 3,
      promptWithBlank: 'Pin #3 points to the negatively charged green ion (Cl⁻) in the ionic crystal lattice: ________.',
      answer: 'Chloride Ion',
      acceptedAnswers: ['chloride ion', 'chloride anion', 'chloride', 'chloride anion (cl⁻)', 'cl-', 'cl⁻'],
      hint: 'C_______ I__',
      explanation: 'A chlorine atom gains one electron to form a negatively charged chloride anion (Cl⁻).',
    },
    {
      id: 'cdf-6',
      topicRef: 'Topic 14 · Chromatography',
      sourceQuestionId: 'chem-lbl-3',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 marks the furthest line reached by the moving solvent near the top of the paper: ________.',
      answer: 'Solvent Front',
      acceptedAnswers: ['solvent front'],
      hint: 'S______ F____',
      explanation: 'Rf = distance travelled by dye ÷ distance travelled by the solvent front.',
    },
    {
      id: 'cdf-7',
      topicRef: 'Topic 14 · Chromatography',
      sourceQuestionId: 'chem-lbl-3',
      pinNumber: 4,
      promptWithBlank: 'Pin #4 highlights the line drawn in graphite pencil where ink samples are spotted: ________.',
      answer: 'Pencil Baseline',
      acceptedAnswers: ['pencil baseline', 'baseline', 'pencil line', 'start line'],
      hint: 'P_____ B_______',
      explanation: 'Pencil is insoluble in chromatography solvents so it stays fixed as the baseline.',
    },
    {
      id: 'cdf-8',
      topicRef: 'Topic 18 · Acids & Bases',
      sourceQuestionId: 'chem-lbl-4',
      pinNumber: 2,
      promptWithBlank: 'Pin #2 points to the green pH 7 midpoint of the Universal Indicator scale, meaning ________.',
      answer: 'Neutral',
      acceptedAnswers: ['neutral', 'neutral (ph 7)', 'ph 7'],
      hint: 'Starts with N (7 letters)',
      explanation: 'Pure water has pH 7 (neutral), turning green in Universal Indicator.',
    },
    {
      id: 'cdf-9',
      topicRef: 'Topic 14 · Atomic Structure',
      sourceQuestionId: 'chem-lbl-6',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 marks the dense central region of the atom holding protons and neutrons: ________.',
      answer: 'Nucleus',
      acceptedAnswers: ['nucleus', 'nucleus (13p, 14n)', 'atomic nucleus'],
      hint: 'Starts with N (7 letters)',
      explanation: 'Almost all atomic mass is concentrated in the positively charged nucleus containing protons and neutrons.',
    },
    {
      id: 'cdf-10',
      topicRef: 'Topic 14 · Bonding',
      sourceQuestionId: 'chem-lbl-7',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 highlights the shared pair of electrons joining two non-metal atoms, forming a ________.',
      answer: 'Covalent Bond',
      acceptedAnswers: ['covalent bond', 'shared pair', 'shared pair (covalent bond)', 'covalent'],
      hint: 'C_______ B___',
      explanation: 'Non-metals share pairs of outer-shell electrons to achieve stable noble gas configurations.',
    },
  ],
  physics: [
    {
      id: 'pdf-1',
      topicRef: 'Topic 26 · Electricity',
      sourceQuestionId: 'phys-lbl-1',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 marks the instrument wired in series to measure electric current in amperes: ________.',
      answer: 'Ammeter',
      acceptedAnswers: ['ammeter', 'analogue ammeter'],
      hint: 'Starts with A (7 letters)',
      explanation: 'An ammeter has very low resistance and is connected in series to measure current (I).',
    },
    {
      id: 'pdf-2',
      topicRef: 'Topic 26 · Electricity',
      sourceQuestionId: 'phys-lbl-1',
      pinNumber: 3,
      promptWithBlank: 'Pin #3 highlights the component that glows by converting electrical energy to light: ________.',
      answer: 'Filament Lamp',
      acceptedAnswers: ['filament lamp', 'lamp', 'bulb', 'light bulb'],
      hint: 'F_______ L___ (or Lamp)',
      explanation: 'Current heats the thin tungsten filament inside the lamp until it emits bright visible light.',
    },
    {
      id: 'pdf-3',
      topicRef: 'Topic 26 · Electricity',
      sourceQuestionId: 'phys-lbl-1',
      pinNumber: 4,
      promptWithBlank: 'Pin #4 points to the mechanical component used to open or close the circuit loop: ________.',
      answer: 'Switch',
      acceptedAnswers: ['switch', 'knife switch'],
      hint: 'Starts with S (6 letters)',
      explanation: 'Opening a switch creates an air gap that breaks the complete conducting path.',
    },
    {
      id: 'pdf-4',
      topicRef: 'Topic 25 · Light & Optics',
      sourceQuestionId: 'phys-lbl-2',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 marks the incoming light ray in air before striking the glass block: ________.',
      answer: 'Incident Ray',
      acceptedAnswers: ['incident ray', 'incident ray in air'],
      hint: 'I_______ R__',
      explanation: 'The angle of incidence is measured between the incident ray and the normal line.',
    },
    {
      id: 'pdf-5',
      topicRef: 'Topic 25 · Light & Optics',
      sourceQuestionId: 'phys-lbl-2',
      pinNumber: 2,
      promptWithBlank: 'Pin #2 highlights the ray bending towards the normal inside the denser glass block: ________.',
      answer: 'Refracted Ray',
      acceptedAnswers: ['refracted ray', 'refracted ray in glass'],
      hint: 'R________ R__',
      explanation: 'Light slows down upon entering glass, so it bends towards the normal (refraction).',
    },
    {
      id: 'pdf-6',
      topicRef: 'Topic 26 · Electrical Quantities',
      sourceQuestionId: 'phys-lbl-3',
      pinNumber: 4,
      promptWithBlank: 'Pin #4 marks the meter connected in parallel across the resistor to measure p.d. (volts): ________.',
      answer: 'Voltmeter',
      acceptedAnswers: ['voltmeter', 'voltmeter (in parallel)'],
      hint: 'Starts with V (9 letters)',
      explanation: 'A voltmeter is always connected in parallel across a component to measure potential difference.',
    },
    {
      id: 'pdf-7',
      topicRef: 'Topic 25 · Waves',
      sourceQuestionId: 'phys-lbl-4',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 points to the highest positive peak of the transverse wave: ________.',
      answer: 'Crest',
      acceptedAnswers: ['crest', 'wave crest', 'peak'],
      hint: 'Starts with C (5 letters)',
      explanation: 'The crest is the maximum upward displacement of a transverse wave.',
    },
    {
      id: 'pdf-8',
      topicRef: 'Topic 25 · Waves',
      sourceQuestionId: 'phys-lbl-4',
      pinNumber: 3,
      promptWithBlank: 'Pin #3 marks the horizontal distance between two adjacent wave crests (λ): ________.',
      answer: 'Wavelength',
      acceptedAnswers: ['wavelength', 'wavelength (λ)', 'lambda', 'λ'],
      hint: 'Starts with W (10 letters)',
      explanation: 'Wavelength (λ) is measured in metres from crest to crest or trough to trough.',
    },
    {
      id: 'pdf-9',
      topicRef: 'Topic 25 · Waves',
      sourceQuestionId: 'phys-lbl-4',
      pinNumber: 4,
      promptWithBlank: 'Pin #4 highlights the maximum displacement from the rest position (linked to loudness/brightness): ________.',
      answer: 'Amplitude',
      acceptedAnswers: ['amplitude'],
      hint: 'Starts with A (9 letters)',
      explanation: 'Greater amplitude means greater wave energy carried per oscillation.',
    },
    {
      id: 'pdf-10',
      topicRef: 'Topic 27 · Radioactivity',
      sourceQuestionId: 'phys-lbl-6',
      pinNumber: 1,
      promptWithBlank: 'Pin #1 marks the helium-nucleus ionising radiation stopped by a single sheet of paper: ________.',
      answer: 'Alpha',
      acceptedAnswers: ['alpha', 'alpha particle', 'alpha radiation', 'alpha (α)', 'α'],
      hint: 'Starts with A (5 letters)',
      explanation: 'Alpha (α) particles consist of 2 protons and 2 neutrons; strongly ionising with low penetration.',
    },
  ],
};
