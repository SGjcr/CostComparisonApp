
import { TreatmentPart } from './types';

/** Default job site center [lng, lat] for placing the 3D model on the map */
export const JOB_SITE_CENTER: [number, number] = [-98.0, 29.5];

export const TREATMENT_PARTS: TreatmentPart[] = [
  {
    id: 'clarifier-1',
    name: 'Circular Primary Clarifier',
    category: 'Sedimentation',
    description: 'High-capacity settling tank designed for initial removal of suspended solids. Features automatic sludge scraping and scum removal mechanisms.',
    detailedSpecs: [
      'Diameter: 30-150 ft',
      'Surface Overflow Rate: 800-1200 gpd/sf',
      'Hydraulic Retention: 2-3 hours',
      'Motor: TEFC Washdown Duty'
    ],
    stats: {
      cost: 450,
      efficacy: 65,
      installTime: 5,
      durability: 85,
      maintenanceFreq: 30
    },
    technicalSummary: 'Primary clarification stage with strong durability and moderate efficacy. Ideal for high-flow headworks.',
    recommendation: 'Schedule sludge removal per design HRT; maintain scraper mechanisms quarterly.',
    modelPath: '/models/futuristic_building.glb',
  },
  {
    id: 'aeration-2',
    name: 'Fine Bubble Aeration Grid',
    category: 'Secondary Treatment',
    description: 'Advanced oxygen transfer system utilizing micro-pore diffusers for maximum biological processing efficiency. Optimized for low energy consumption.',
    detailedSpecs: [
      'Diffuser Density: 10-35%',
      'Transfer Efficiency: 7.5-9.0 lb O2/hp-hr',
      'Membrane Material: EPDM/Silicone',
      'Frame: SS304/SS316'
    ],
    stats: {
      cost: 280,
      efficacy: 92,
      installTime: 3,
      durability: 70,
      maintenanceFreq: 45
    },
    technicalSummary: 'High oxygen transfer efficiency with relatively quick install. Core of biological treatment.',
    recommendation: 'Inspect diffusers annually; monitor DO setpoints for energy optimization.',
    modelPath: '/models/asia_building.glb',
  },
  {
    id: 'uv-3',
    name: 'Open-Channel UV System',
    category: 'Disinfection',
    description: 'Chemical-free disinfection unit employing high-output low-pressure lamps to neutralize pathogenic microorganisms with minimal head loss.',
    detailedSpecs: [
      'Wavelength: 254nm Peak',
      'Dose Capacity: 30-40 mJ/cm²',
      'Lamp Life: 12,000 hrs',
      'Control: PLC-based Auto Pacing'
    ],
    stats: {
      cost: 150,
      efficacy: 99,
      installTime: 2,
      durability: 90,
      maintenanceFreq: 60
    },
    technicalSummary: 'Chemical-free disinfection with excellent efficacy and lamp life. Low head loss design.',
    recommendation: 'Replace lamps per rated hours; clean quartz sleeves on schedule.',
    modelPath: undefined,
  },
  {
    id: 'scrubber-4',
    name: 'Chemical Wet Scrubber',
    category: 'Odor Control',
    description: 'Multi-stage air purification system designed to neutralize H2S and VOCs using counter-current liquid contact technology.',
    detailedSpecs: [
      'Removal Efficiency: 99.9% H2S',
      'Vessel: Fiberglass Reinforced Plastic',
      'Media: Random Packing/Tri-Packs',
      'Mist Eliminator: Chevron Type'
    ],
    stats: {
      cost: 320,
      efficacy: 98,
      installTime: 4,
      durability: 80,
      maintenanceFreq: 40
    },
    technicalSummary: 'High H2S and VOC removal with robust FRP construction. Suited for odor-critical sites.',
    recommendation: 'Monitor pH and chemical dosing; inspect packing and mist eliminator annually.',
    modelPath: undefined,
  }
];
