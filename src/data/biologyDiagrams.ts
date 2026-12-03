export interface DiagramCallout {
  id: number;
  label: string;
  x: number; // SVG viewBox X (0-400)
  y: number; // SVG viewBox Y (0-260)
  explanation: string;
}

export type BiologyDiagramCategory =
  | 'Cell Biology'
  | 'Human Physiology'
  | 'Plant Anatomy'
  | 'Reproduction'
  | 'Genetics';

export interface BiologyDiagramItem {
  id: string;
  category: BiologyDiagramCategory;
  title: string;
  chapterName: string;
  summary: string;
  callouts: DiagramCallout[];
}

export const BIOLOGY_DIAGRAMS: BiologyDiagramItem[] = [
  {
    id: 'bio_mitochondria',
    category: 'Cell Biology',
    title: 'Structure of Mitochondrion (Longitudinal Section)',
    chapterName: 'Cell: The Unit of Life',
    summary:
      'Double-membrane organelle where aerobic respiration (Krebs cycle & oxidative phosphorylation) generates ATP.',
    callouts: [
      {
        id: 1,
        label: 'Outer Membrane',
        x: 78,
        y: 52,
        explanation: 'Smooth outer boundary containing porins; permeable to small molecules and ions.',
      },
      {
        id: 2,
        label: 'Inner Membrane',
        x: 118,
        y: 80,
        explanation: 'Selectively permeable membrane housing Electron Transport Chain (ETC) complexes I–IV and ATP synthase.',
      },
      {
        id: 3,
        label: 'Cristae',
        x: 205,
        y: 85,
        explanation: 'Infoldings of the inner membrane towards the matrix that increase surface area for ATP synthesis.',
      },
      {
        id: 4,
        label: 'Matrix',
        x: 196,
        y: 136,
        explanation: 'Dense compartment containing Krebs cycle enzymes, single circular dsDNA, 70S ribosomes, and RNA.',
      },
      {
        id: 5,
        label: 'Intermembrane Space',
        x: 312,
        y: 105,
        explanation: 'Space between outer and inner membranes where H⁺ ions accumulate to create proton-motive gradient.',
      },
    ],
  },
  {
    id: 'bio_nephron',
    category: 'Human Physiology',
    title: 'Nephron & Urine Formation Functional Unit',
    chapterName: 'Excretory Products and their Elimination',
    summary:
      'Structural and functional unit of the kidney performing ultrafiltration, selective reabsorption, and tubular secretion.',
    callouts: [
      {
        id: 1,
        label: "Bowman's Capsule & Glomerulus",
        x: 74,
        y: 74,
        explanation: 'Malpighian body where blood undergoes glomerular ultrafiltration across 3 filtration layers.',
      },
      {
        id: 2,
        label: 'Proximal Convoluted Tubule (PCT)',
        x: 164,
        y: 76,
        explanation: 'Lined by simple cuboidal brush border epithelium; reabsorbs ~70–80% of electrolytes and water, all glucose/amino acids.',
      },
      {
        id: 3,
        label: 'Descending Limb of Loop of Henle',
        x: 158,
        y: 185,
        explanation: 'Permeable to water and almost impermeable to electrolytes; concentrates the filtrate.',
      },
      {
        id: 4,
        label: 'Ascending Limb of Loop of Henle',
        x: 230,
        y: 178,
        explanation: 'Impermeable to water; transports NaCl actively/passively into medullary interstitium to dilute filtrate.',
      },
      {
        id: 5,
        label: 'Distal Convoluted Tubule (DCT) & Collecting Duct',
        x: 326,
        y: 95,
        explanation: 'Conditional reabsorption of Na⁺ (Aldosterone) and water (ADH/Vasopressin) plus K⁺/H⁺ secretion.',
      },
    ],
  },
  {
    id: 'bio_heart',
    category: 'Human Physiology',
    title: 'Human Heart: Chambers & Double Circulation',
    chapterName: 'Body Fluids and Circulation',
    summary:
      'Four-chambered myogenic heart separating oxygenated and deoxygenated blood through pulmonary and systemic circuits.',
    callouts: [
      {
        id: 1,
        label: 'Right Atrium & SA Node',
        x: 128,
        y: 84,
        explanation: 'Receives deoxygenated blood from vena cavae; houses Sino-Atrial Node (pacemaker, 70–75 beats/min).',
      },
      {
        id: 2,
        label: 'Left Atrium',
        x: 266,
        y: 84,
        explanation: 'Receives oxygenated blood from lungs via four pulmonary veins.',
      },
      {
        id: 3,
        label: 'Right Ventricle (Tricuspid Valve)',
        x: 138,
        y: 175,
        explanation: 'Receives blood through right AV (tricuspid) valve and pumps to lungs via pulmonary artery.',
      },
      {
        id: 4,
        label: 'Left Ventricle (Bicuspid/Mitral Valve)',
        x: 254,
        y: 176,
        explanation: 'Thickest myocardial wall; receives blood through mitral valve and pumps oxygenated blood into systemic aorta.',
      },
      {
        id: 5,
        label: 'Interventricular Septum',
        x: 198,
        y: 178,
        explanation: 'Muscular partition separating right and left ventricles and housing Bundle of His branches.',
      },
    ],
  },
  {
    id: 'bio_stomata',
    category: 'Plant Anatomy',
    title: 'Stomatal Apparatus (Dicot vs Monocot Guard Cells)',
    chapterName: 'Anatomy of Flowering Plants',
    summary:
      'Epidermal pore complex regulating transpiration and gaseous exchange via turgor-driven opening of guard cells.',
    callouts: [
      {
        id: 1,
        label: 'Stomatal Pore',
        x: 198,
        y: 132,
        explanation: 'Aperture opening during daytime turgor increase for CO₂ uptake and water vapour release.',
      },
      {
        id: 2,
        label: 'Guard Cells (Bean / Dumbbell)',
        x: 158,
        y: 126,
        explanation: 'Bean-shaped in dicots, dumbbell-shaped in monocots (grasses); possess chloroplasts & thickened inner walls.',
      },
      {
        id: 3,
        label: 'Chloroplasts',
        x: 240,
        y: 102,
        explanation: 'Guard cells contain chloroplasts whereas typical surrounding epidermal cells lack them.',
      },
      {
        id: 4,
        label: 'Subsidiary Cells',
        x: 102,
        y: 118,
        explanation: 'Specialised epidermal cells adjacent to guard cells aiding osmotic ion exchange.',
      },
      {
        id: 5,
        label: 'Epidermal Layer',
        x: 312,
        y: 152,
        explanation: 'Outermost protective parenchymatous cells covered externally by a waxy cuticle.',
      },
    ],
  },
  {
    id: 'bio_embryo_sac',
    category: 'Reproduction',
    title: 'Mature Embryo Sac (7-Celled, 8-Nucleate)',
    chapterName: 'Sexual Reproduction in Flowering Plants',
    summary:
      'Monosporic female gametophyte in angiosperms formed by 3 mitotic nuclear divisions from one functional megaspore.',
    callouts: [
      {
        id: 1,
        label: 'Antipodal Cells (3)',
        x: 200,
        y: 52,
        explanation: 'Three haploid cells located at the chalazal end; degenerate after fertilisation.',
      },
      {
        id: 2,
        label: 'Central Cell (2 Polar Nuclei)',
        x: 200,
        y: 128,
        explanation: 'Largest cell with 2 haploid polar nuclei; fuses with second male gamete to form triploid PEN (3n).',
      },
      {
        id: 3,
        label: 'Egg Cell (Female Gamete)',
        x: 200,
        y: 184,
        explanation: 'Haploid egg cell at micropylar end; fuses with male gamete (syngamy) to form diploid zygote (2n).',
      },
      {
        id: 4,
        label: 'Synergids (2) + Filiform Apparatus',
        x: 158,
        y: 206,
        explanation: 'Micropylar cells with cellular thickenings (filiform apparatus) that chemically guide pollen tube entry.',
      },
    ],
  },
  {
    id: 'bio_dna_fork',
    category: 'Genetics',
    title: 'DNA Replication Fork (Semiconservative)',
    chapterName: 'Molecular Basis of Inheritance',
    summary:
      'Bidirectional unwinding and synthesis in 5′→3′ polarity catalysed by DNA-dependent DNA polymerase.',
    callouts: [
      {
        id: 1,
        label: 'Replication Fork & Helicase',
        x: 116,
        y: 130,
        explanation: 'Y-shaped unwinding junction opened by helicase breaking hydrogen bonds between base pairs.',
      },
      {
        id: 2,
        label: 'Leading Strand (Continuous 5′→3′)',
        x: 235,
        y: 76,
        explanation: 'Synthesised continuously towards the replication fork on the 3′→5′ parental template strand.',
      },
      {
        id: 3,
        label: 'Lagging Strand (Okazaki Fragments)',
        x: 256,
        y: 176,
        explanation: 'Synthesised discontinuously in short 5′→3′ fragments away from the fork on the 5′→3′ template.',
      },
      {
        id: 4,
        label: 'DNA Ligase',
        x: 318,
        y: 196,
        explanation: 'Joins Okazaki fragments together by forming phosphodiester bonds after RNA primers are replaced.',
      },
    ],
  },
];
