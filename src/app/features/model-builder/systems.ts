import type { ModelDomain } from '../../gojs/model-builder/model-builder-diagram';

export interface EngineeringSystem {
  id: string;
  description: string;
  createdAt: string;
  creatorId: string;
  domain: ModelDomain;
}

export const SYSTEMS: EngineeringSystem[] = [
  {
    id: 'PTR',
    description: 'Spent Fuel Pool cooling and purification system',
    createdAt: '2026-10-07',
    creatorId: 'AR-001',
    domain: 'hydraulic'
  },
  {
    id: 'RRI',
    description: 'Component cooling water system',
    createdAt: '2026-10-07',
    creatorId: 'AR-001',
    domain: 'hydraulic'
  },
  {
    id: 'SEC',
    description: 'Essential service water / ultimate heat sink system',
    createdAt: '2026-10-07',
    creatorId: 'AR-001',
    domain: 'hydraulic'
  },
  {
    id: 'ELEC-10KV',
    description: 'Main 10 kV generation and distribution architecture',
    createdAt: '2026-10-08',
    creatorId: 'AR-001',
    domain: 'electrical'
  },
  {
    id: 'ELEC-LV',
    description: '690 V / 400 V essential low-voltage distribution',
    createdAt: '2026-10-08',
    creatorId: 'AR-001',
    domain: 'electrical'
  },
  {
    id: 'ELEC-DC',
    description: '220 Vdc / 125 Vdc backed power and conversion system',
    createdAt: '2026-10-08',
    creatorId: 'AR-001',
    domain: 'electrical'
  },
  {
    id: 'IC-PROCESS',
    description: 'Field instruments, remote I/O, PLC, HMI and actuators',
    createdAt: '2026-10-10',
    creatorId: 'AR-001',
    domain: 'ic'
  },
  {
    id: 'IC-SAFETY',
    description: 'Safety I/O, protection logic, relays and final actuation',
    createdAt: '2026-10-10',
    creatorId: 'AR-001',
    domain: 'ic'
  },
  {
    id: 'IC-HMI',
    description: 'Operator stations, historian and communication architecture',
    createdAt: '2026-10-10',
    creatorId: 'AR-001',
    domain: 'ic'
  },
  {
    id: 'HVAC-SUPPLY',
    description: 'Outdoor-air treatment and protected-room supply ventilation',
    createdAt: '2026-10-08',
    creatorId: 'AR-001',
    domain: 'hvac'
  },
  {
    id: 'HVAC-EXTRACT',
    description: 'Room extraction with HEPA and activated-carbon filtration',
    createdAt: '2026-10-08',
    creatorId: 'AR-001',
    domain: 'hvac'
  },
  {
    id: 'HVAC-SAFETY',
    description: 'Safety-related filtered ventilation and air treatment train',
    createdAt: '2026-10-08',
    creatorId: 'AR-001',
    domain: 'hvac'
  }
];
